---
title: "Capítulo 8: Enrutamiento y balanceo de carga"
seoTitle: "Enrutamiento y balanceo de carga de LLM con HiRoute"
description: "Reparte tráfico entre proveedores y decide cuándo cambiar de modelo. Investiga un cobro duplicado con el ejemplo de HiRoute."
---

# Capítulo 8: Enrutamiento y balanceo de carga

Supón que un modelo lo sirven tres proveedores: A es el más barato pero a veces hace cola, B es estable pero caro, C es el respaldo. Llega una petición y el gateway tiene milisegundos para decidir: qué modelo, qué canal y qué clave.

El enrutamiento no es magia: buscar un destino barato, rápido y difícil de fallar para cada petición.

<DemoFrame src="/demos/routing.html" title="Demo interactiva · Capítulo 8" height="620px" />

## Alinea los nombres

El cliente dice `my-chat`, pero detrás puede ser un modelo de OpenAI o otro de Anthropic. Expón un alias estable y guarda el mapa por dentro. La ganancia es concreta: cambiar de proveedor, el modelo por defecto, hacer canary o fallback es editar una tabla.

## Primero la prioridad, luego el sorteo

El modelo Ability de New API es clásico: cada `(grupo, modelo)` apunta a varios canales con `priority` y `weight`. Se elige primero en la capa de mayor prioridad; solo si toda esa capa falla o se desactiva se baja a la siguiente. Dentro de la capa, aleatorio ponderado.

```go
func pickWeighted(channels []Channel) Channel {
  total := 0
  for _, c := range channels { total += c.Weight }
  roll := rand.Intn(total)
  for _, c := range channels {
    roll -= c.Weight
    if roll < 0 { return c }
  }
  return channels[len(channels)-1]
}
```

La prioridad expresa principal/respaldo; el peso expresa el reparto dentro de una capa.

## Peticiones que no conviene mover de sitio

Conversación multiturno, llamadas a herramientas y prompt caching deberían quedarse en el mismo canal/clave. Cambiar de clave pierde la caché upstream y puede perder contexto.

Extrae un `session_id` o ID de usuario como clave de afinidad, guarda «sesión → canal» en Redis con TTL y refresca al tener éxito. New API tiene afinidad de canal; Sub2API sesiones pegajosas y recuerda que Nginx tira cabeceras con guion bajo (`session_id`) salvo `underscores_in_headers on`.

Si la clave o canal fijado muere, borra la afinidad y vuelve a elegir de inmediato. No sigas mandando tráfico por un camino roto.

## Grupos automáticos y fallback entre grupos

Un token del grupo `auto` prueba grupos autorizados en orden: agota todas las prioridades del primero antes de pasar al siguiente. Útil para degradar planes, compartir capacidad y reservas.

## Coste, latencia, capacidad y semántica

- Coste: modelos baratos para lo simple; escalar si falla o se complica.
- Latencia: dar más peso a los canales con mejor p95 y TTFT reciente.
- Capacidad: imagen solo a modelos con visión; herramientas y contexto largo igual.
- Enrutamiento semántico: clasificar o usar embeddings para elegir modelo. Hay errores; evalúa offline y usa canary.

## Cómo retirarse ante fallos

Clasifica errores: 401/403 desactiva clave, 429 enfría, 5xx/timeout degrada canal, 400/422 vuelve al cliente sin retry. Los reintentos necesitan número y presupuesto de tiempo para no crear una tormenta. Los canales que fallan seguido se retiran solos y vuelven con una prueba pequeña.

## Tres implementaciones

New API usa tabla de abilities, prioridades, aleatorio ponderado, múltiples claves, afinidad, retry y desactivación automática. Sub2API es más un scheduler de cuentas: sesiones pegajosas, concurrencia por usuario/cuenta, 401 fuera temporalmente, 403 fallo de permiso, 429 enfriamiento. Rainway AI Gateway lleva el scheduling a EPP y configuración del plano de control, con multiclúster, routing ponderado de claves, precio/RMB quota y fallback.

## HiRoute: ¿cuándo compensa usar un modelo más potente?

Un cliente dice que le has cobrado dos veces el mismo pedido. Le pides ayuda a la IA en dos pasos:

1. «Pon los cobros de este pedido en una tabla por orden cronológico».
2. «En el registro hay dos entradas. ¿Anotamos dos veces el mismo cobro o cobramos dos veces al cliente?»

Para preparar la tabla suele bastar el modelo de siempre. Para saber cuántas veces se cobró el pedido hay que cotejar los movimientos de pago con el historial de reintentos. Ahí puede compensar pagar más por un modelo que razone mejor.

El enrutamiento por canales elige un proveedor para un modelo concreto. [HiRoute](https://github.com/higress-group/HiRoute) también permite elegir qué modelo usar en cada paso.

Por ejemplo, coloca los modelos de uso diario en el **grupo normal** y los que destacan en razonamiento complejo en el **grupo principal**. Con cada mensaje nuevo, HiRoute elige un grupo según la dificultad de la tarea. Si el agente consulta los registros y los pagos en ese mismo turno, suele mantener la elección.

### Falta una fila en la tabla

Imagina que el modelo se ha dejado un cobro fuera de la tabla. Ahora le dices: «Convierte esa tabla a CSV». Por perfecta que sea la conversión, seguirá faltando un cobro.

En cambio, si le dices «He cotejado otra tabla con los movimientos de pago. Convierte esta a CSV», la omisión anterior ya no afecta al resultado.

La tarea es igual de sencilla. Lo que cambia es **si dependes de la respuesta anterior**. En una sola llamada, HiRoute le hace tres preguntas al modelo encargado de evaluar la tarea:

| Pregunta | En este caso | Nombre en la demo |
|---|---|---|
| ¿Es fácil este paso? | Convertir a CSV es sencillo. | Probabilidad de tarea sencilla |
| ¿Qué tal salió el paso anterior? | Faltaba un cobro, así que la puntuación es baja. | Competencia anterior |
| ¿Sigue afectando el error? | Con la tabla original sí, con la revisada no. | Relevancia |

El modelo da las puntuaciones y HiRoute aplica las reglas. En el primer turno solo cuenta la dificultad. A partir del segundo, si la respuesta anterior obtuvo una puntuación baja y el error aún afecta a la tarea, HiRoute elige el grupo principal aunque el paso sea fácil. Es la **protección por puntuación baja**.

Cambiar de modelo no recupera la fila que falta. Para detectar la omisión, el nuevo modelo necesita consultar los movimientos originales.

### Prueba la protección en la demo

Al principio del capítulo, elige «HiRoute · Tres preguntas». Deja «Probabilidad de tarea sencilla» y «Umbral» en `0.8` y prueba los tres ajustes. Una puntuación es baja si es **inferior a** `0.5`. Para que el error sea relevante **basta con llegar a** `0.5`.

| Ajuste | Competencia anterior | Relevancia | Elección | Motivo |
|---|---:|---:|---|---|
| En el límite | 0.500 | 0.500 | Grupo normal | La puntuación alcanza el mínimo. |
| Activar protección | 0.499 | 0.500 | Grupo principal | La puntuación es baja y el error sigue afectando. |
| Quitar protección | 0.499 | 0.499 | Grupo normal | El error ya no afecta y la tarea es sencilla. |

Con el último ajuste, baja la probabilidad de `0.800` a `0.799`. Vuelve a salir el grupo principal. Esta vez la respuesta anterior no tiene nada que ver: la probabilidad ya no alcanza el umbral del grupo normal.

El `0.8` indica **la probabilidad de que la tarea sea sencilla** según el evaluador, no la de que el modelo del grupo normal acierte.

::: details ¿Qué pasa si falta algún dato?

- No tener puntuación no equivale a tener un cero. Tampoco cuentan las evaluaciones incompletas o caducadas, ni las que corresponden a otra categoría de tarea, versión del plan o criterio de evaluación.
- Si la puntuación baja es válida pero se desconoce la relevancia, se mantiene la protección. En «Quitar protección», marca «Relevancia desconocida» para comprobarlo.
- Si falta la probabilidad de que la tarea sea sencilla o el valor no es válido, entre dos grupos se elige el principal. Con uno solo no hay que elegir.
- El nivel de confianza (Trust) solo ajusta el umbral del grupo normal: `Trial` 0.9, `Familiar` 0.8, `Trusted` 0.65 y `Hands-off` 0.5. Ni siquiera un umbral manual de `0` anula la protección. Los permisos de las herramientas y las aprobaciones no cambian.

El evaluador ve el mensaje actual y la parte del historial que se permite compartir, incluidas las respuestas aceptadas, los nombres de las herramientas y los resúmenes de los resultados. No ve los argumentos ni el resultado íntegro de cada herramienta. Si los cobros solo figuran en ese resultado, puede que no detecte la omisión.
:::

### Elegir el grupo sin llamar a otro modelo

También puedes puntuar el texto con reglas locales. El laboratorio reconoce palabras clave en inglés y chino simplificado. Para reproducir las puntuaciones, usa las frases en inglés:

- `Organize this log.` («Organiza este registro»). No hay indicios de complejidad: `0` puntos, grupo normal.
- `Fix the concurrency issue in payment processing.` («Corrige el problema de concurrencia en el procesamiento de pagos»). `concurrency` suma 2 puntos y `Fix` suma 1. Con `3` se alcanza el umbral del grupo principal.

Te ahorras una llamada de red, pero las reglas solo ven el texto. «¿Qué es la concurrencia?» y «Averigua por qué la concurrencia provoca cobros duplicados» comparten una palabra clave, aunque el trabajo sea muy distinto. Como las reglas no evalúan la respuesta anterior, tampoco hay protección por puntuación baja.

::: details ¿Cómo se suman los puntos?

| Indicio en la petición | Puntos |
|---|---:|
| Análisis de la causa raíz, concurrencia, diseño de arquitectura o similar | +2 |
| Varios archivos, varios módulos o todo el repositorio | +2 |
| Al menos dos requisitos en una lista numerada o con viñetas | +1 |
| Petición de implementar, corregir, depurar o refactorizar | +1 |
| Diferencias de código o traza de pila | +1 |
| De 500 a 1499 caracteres sin contar espacios en blanco | +1 |
| 1500 caracteres o más sin contar espacios en blanco | +2 |

Si el texto contiene una expresión que has definido como señal de complejidad, la tarea se clasifica directamente como compleja. `continue` («continúa») no da suficientes pistas y el laboratorio elige el grupo principal. En una sesión real, si se sabe que la llamada a una herramienta continúa el mismo turno, se puede mantener la elección anterior.

Los `3` puntos describen la petición actual. No miden la calidad de la respuesta anterior.
:::

### Antes de comparar precios, comprueba qué puede hacer cada modelo

El grupo normal tiene dos modelos. El barato solo lee texto y el otro también admite imágenes. Si el cliente envía una captura del pago, descarta el primero antes de comparar precios. Haz lo mismo con las llamadas a herramientas, la longitud del contexto y la transmisión en tiempo real.

Puedes probar los candidatos que quedan en el orden configurado, dar prioridad a los mejor valorados o elegir el más barato entre los que alcancen una valoración mínima. HiRoute fija el orden de antemano para cada petición. Por ejemplo:

```text
Grupo normal A → Grupo normal B → Grupo principal C
```

Si A agota el tiempo de espera antes de enviar parte de la respuesta, se puede probar B. Solo cuando se agotan las opciones del grupo normal se pasa al principal de la misma rama. Si la tarea requería el grupo principal desde el principio, un fallo no la devuelve al normal.

**Una vez que el usuario empieza a recibir la respuesta, no cambies de modelo a mitad de frase.** Si A empieza con «Solo se le ha cobrado» y B arranca de cero con «Hemos confirmado dos cobros», el cliente recibe los dos fragmentos seguidos.

Registra por separado los fallos de las llamadas y la calidad de las respuestas. Si se agota el tiempo de espera, no hay respuesta que puntuar. No es un cero.

::: details ¿En qué se distinguen el modo de enrutamiento y el orden de los candidatos?

El modo determina dónde buscar modelos:

| Modo | Cómo elige |
|---|---|
| Fixed / Custom | Sigue el orden configurado sin evaluar la dificultad. |
| SmartSaving | Elige el grupo normal o el principal con un modelo evaluador o con reglas locales. |
| Custom branches | Elige una rama según la tarea, como redacción o revisión, y luego un grupo dentro de ella. |
| FreeFirst | Prueba primero los modelos gratuitos. Al agotarlos, se detiene o pasa al grupo principal según la configuración. |

Dentro del grupo, el orden depende de otra opción:

- `Manual`: sigue el orden configurado.
- `QualityFirst`: ordena de mayor a menor solo los modelos con valoración global. En caso de empate, compara el coste, la afinidad y otros factores.
- `CheapestWithRatingGuard`: fija una valoración de referencia y un margen. Con una referencia de 90 y un margen de 5, un modelo con 85 entra en la comparación de precios. Uno con 84 o sin valoración queda fuera.

Aquí cuenta la valoración global del modelo, no la nota de la última respuesta. Si el último modelo que respondió con éxito sigue en el grupo preferido y cumple los requisitos de configuración, razonamiento y capacidades, `ContextHold` puede darle prioridad para reutilizar el contexto.
:::

### ¿Ha compensado el cambio?

Compara el **coste total de terminar el mismo trabajo**. El precio por millón de tokens no te dice cuánto cuesta evaluar la dificultad, volver a procesar el historial al cambiar de modelo o corregir errores.

En la conciliación de pagos, ¿detectaste todos los cobros duplicados? ¿Marcaste alguno legítimo por error? ¿Cuánto costó y cuánto tardó? Si falta un cobro, el trabajo sigue pendiente por muy barata que haya sido cada llamada.

Si la tarea suele resolverse en una o dos llamadas, toma como referencia un único modelo fijo. Si solo necesitas otro proveedor en caso de caída, basta con configurar la prioridad de los canales y una ruta alternativa.

::: details ¿Qué miden los experimentos publicados por HiRoute?

- **Coste**: en una tarea con los mismos criterios de aceptación, combinar Astra y Qwen redujo el coste estimado equivalente en API de 1,95–1,99 a 0,15–0,16 dólares estadounidenses. Un caso aislado no permite predecir tu factura.
- **Reutilización del modelo**: en otra tarea de programación se mantuvo la elección anterior en 35 de 40 peticiones. Eso facilita reutilizar la caché, pero no significa que hubiera 35 aciertos de caché.
- **Selección del grupo**: en una revisión posterior de casos de ingeniería, Jev 1.14 coincidió con la política prevista el 67,31 % de las veces con una pregunta y el 96,15 % con tres. No es el porcentaje de código que superó las pruebas.

Anota la categoría de la tarea, la probabilidad estimada, el umbral, el motivo de la elección, el modelo que respondió y el coste final. Conserva también las versiones anteriores de los modelos y las reglas para poder explicar por qué una misma petición siguió rutas distintas.
:::

### Práctica local: cambia la tabla original por la revisada

Ejecuta `node` en la raíz del repositorio y pega este código. En ambos casos se trata de convertir el formato y la nota anterior es la misma. Solo cambia la relevancia del error.

```js
const { decideGroup } = await import('./labs/model-routing/policy.mjs')
const previous = { complete: true, sameScope: true, sameRevision: true, score: 0.2 }
for (const [table, relevance] of [['Tabla original', 0.9], ['Tabla revisada', 0.1]]) {
  const result = decideGroup({ simpleProbability: 0.8, previous: { ...previous, relevance } })
  console.log(table, result.group, result.reason)
}
```

```text
Tabla original primary low_competence
Tabla revisada regular simple_task
```

El [código de la práctica](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/policy.mjs) elige el grupo con las puntuaciones que le das. No lee las tablas ni llama a ningún modelo. Escribe `.exit` y ejecuta `node labs/model-routing/test.mjs` para comprobar [otros casos límite](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/test.mjs).

::: details Dónde buscar en el código fuente

| Pregunta | Referencia |
|---|---|
| ¿Qué modos de enrutamiento hay? | [Guía de enrutamiento](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) · [types.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs) |
| ¿Cuándo se activa la protección? | [group_policy.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) · [Pruebas de límites](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) · [Niveles de confianza](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) |
| ¿Cómo puntúan las reglas locales? | [complexity.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) |
| ¿Cómo se decide el orden y cuándo se reutiliza un modelo? | [planner.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) · [ranking.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) |
| ¿Qué fallos permiten cambiar de modelo? | [selection.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) · [attempt_outcome](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) |
| ¿De dónde salen los datos de coste y caché? | [Caso práctico](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) · [Análisis de caché](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) |
:::

## Para pensar

1. Dos proveedores del mismo modelo, igual prioridad y peso 3:1, ¿qué significa?
2. ¿Por qué conviene sesión pegajosa en multiturno? Si la clave fijada muere, ¿qué debe recibir el cliente?

::: details Una capa más: la frontera entre enrutamiento y pool

El enrutamiento elige canal; el pool elige la clave y gestiona su estado. Separarlos ordena el código. La afinidad necesita expiración: TTL, borrar en fallo y al cambiar de modelo. La salud no puede ser solo TCP; envía una petición real mínima, recordando que los probes también cuestan. Guarda la decisión de ruta en el log o investigar después será doloroso.
:::
