---
title: "Capítulo 8: Enrutamiento y balanceo de carga"
description: "Un modelo con tres proveedores. ¿A quién le damos primero el tráfico? Manual de tráfico."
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

## A fondo: HiRoute, del enrutamiento de canales al enrutamiento de modelos por etapa

Las secciones anteriores responden una pregunta: para un mismo modelo, ¿qué canal y qué clave deben atender la petición y cómo retirarse si algo falla? HiRoute sube un nivel: **dentro de una tarea larga, ¿merece esta etapa el modelo principal caro?**

HiRoute es un motor local de enrutamiento inteligente publicado bajo Apache-2.0 por [higress-group/HiRoute](https://github.com/higress-group/HiRoute) (implementado en Rust). Se coloca entre tu agente (Codex, Claude Code, Qoder, Pi, OpenCode, etc.) y los servicios de modelos, sin cambiar tu flujo de trabajo. Decide si esta etapa va al grupo regular/económico o al grupo principal. Lo siguiente conecta sus guías oficiales con los archivos fuente reales: mecanismo, límites y detalles que merecen copiarse.

### 1. Otra pregunta: enrutamiento clásico vs selección de modelo por etapa

El enrutamiento clásico toma salud del canal, prioridad, peso, precio y latencia, y devuelve un canal/clave. HiRoute toma la línea temporal de la tarea y devuelve un grupo de modelos para esta etapa.

Su reparto canónico: **la investigación y organización masiva va a un modelo económico; unas pocas decisiones críticas van al modelo principal.** En el caso público Astra × Qwen, con el mismo estándar de aceptación, el coste equivalente de API de toda la tarea bajó de unos $1.95–$1.99 a $0.15–$0.16 (≈90% menos; estimación de un solo caso, no promesa universal). En otra tarea larga, Qwen fue evaluado como no competente a mitad, el sistema pasó automáticamente el contexto y la implementación a Astra, y terminó aprobando 343 comprobaciones.

Lección para diseño de gateways: **el enrutamiento no solo reparte un modelo entre proveedores; también puede asignar etapas de una tarea a modelos de distinta capacidad.** No son alternativas: HiRoute elige el grupo; dentro del grupo, un gateway clásico puede seguir gestionando canales, claves, límites, cobro y failover.

### 2. Cuatro modos de enrutamiento

El código lo modela con `MaterializedRouteV1` ([`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)):

| Modo | Cómo elige | Cuándo sirve |
|---|---|---|
| Modelo fijo (`Fixed` / `Custom`) | Prueba candidatos en el orden configurado, saltando los que no tienen capacidad o están temporalmente fuera | Orden predecible, o mismo modelo vía distintas suscripciones/API |
| Enrutamiento por dificultad (`SmartSaving`) | Un modelo de decisión o reglas heurísticas locales juzgan la dificultad y eligen Regular o Primary | Mucho trabajo rutinario y pocas decisiones complejas |
| Ramas personalizadas (`Branches`) | Primero clasifica la categoría de tarea (escritura/revisión…), luego elige Regular/Primary dentro de la rama | Distintos tipos de tarea necesitan distintos grupos |
| Primero gratis (`FreeFirst`) | Prueba candidatos gratuitos en orden fijo; al agotarse, para o cae a un grupo principal | Aprovechar cuota gratuita sin perder del todo el respaldo |

Estos modos solo deciden la selección de grupo. El orden dentro del grupo lo calcula un Planner determinista, como se explica abajo.

### 3. Tres preguntas: dividir la dificultad en la línea temporal

El enrutamiento por dificultad (y las ramas personalizadas) puede usar un modelo de decisión. En cada nuevo mensaje del usuario, el modelo de decisión responde **tres preguntas independientes en una sola llamada**:

1. **¿Cómo fue el paso anterior? (competence score)** Puntúa la etapa real de ejecución anterior, con anclas 0 / 0.5 / 1 por defecto; también alimenta informes de rendimiento y sugerencias de confianza.
2. **¿Qué tan difícil es este paso? (simple probability)** Probabilidad de que la tarea actual sea sencilla; no es la probabilidad de que el modelo acierte.
3. **¿El problema anterior pasará al siguiente paso? (earlier problem relevance)** Si la etapa previa quedó bajo el suelo de competencia y el problema sigue aplicando al trabajo que viene, la protección por baja puntuación pasa el turno al modelo principal; si el problema ya no aplica, se libera la protección.

En el primer turno no hay paso previo: solo aplica la dificultad. El modelo de decisión **solo responde**; umbrales, elección de grupo y ejecución son de HiRoute, así que puedes reajustar la ruta sin reescribir prompts.

La petición de decisión recibe contexto acotado: contenido actual completo del usuario e historial permitido (contenido de usuario, texto aceptado del asistente, nombres ordenados de herramientas y resultados gruesos). Excluye prompts system/developer, argumentos de herramientas, cuerpos de resultados y credenciales del modelo ejecutor. Probar la conexión con entrada sintética comprueba transporte y campos, no la precisión de juicio en tus tareas.

### 4. Fórmula de selección de grupo: los bordes importan

La política real está en [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs). En pseudocódigo:

```text
Si la rama tiene un solo grupo:
    elegir Regular (SingleGroup)
Si falta o es inválida la probabilidad simple:
    elegir Primary (DegreeUnavailable)
base = probabilidad simple >= umbral ? Regular(SimpleTask) : Primary(ComplexTask)

Si la puntuación previa es fresca, completa, atribuible y de misma
categoría/revisión/rúbrica, y score < competence floor:
    Si la relevancia del problema anterior < 0.5:
        liberar solo la restricción histórica; devolver base
    Si la relevancia no está disponible:
        conservar la protección; devolver Primary
    devolver Primary (LowCompetence)
devolver base
```

La comparación real en Rust es sencilla:

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

Después entra la protección por baja puntuación. Exige una evaluación fresca, completa, válida, ligada a la etapa real previa y con misma categoría, revisión publicada y rúbrica. [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) fija los bordes:

- Probabilidad `0.8` y competencia `0.5` → Regular; `0.799` → Primary; `0.8` con `0.499` → Primary por baja competencia; probabilidad ausente → Primary.
- Con umbral `0`, la probabilidad `0` sigue eligiendo Regular, pero la protección actúa por separado.
- Evaluaciones parciales, de otra categoría, revisión vieja o rúbrica distinta no disparan protección.
- Cada nuevo mensaje vuelve a decidir; no hay un cursor de "si subí a Primary, me quedo ahí". Una rama de un solo grupo elige siempre Regular.
- Relevancia `< 0.5` solo libera la restricción histórica y el trabajo complejo sigue en Primary. Si la relevancia no está disponible, se conserva la protección.

"Sin puntuar no es cero; una puntuación baja antigua no se repite; una etapa Primary previa puede disparar protección pero no crea un tercer grupo."

### 5. La ruta de algoritmo puro: enrutar sin modelo de decisión

HiRoute no deja de funcionar sin modelo de decisión. El enrutamiento por dificultad puede usar **reglas heurísticas locales**: sin llamada a modelo, sin latencia extra de red y sin competence score.

La implementación es `ComplexityV1::decide` en [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs). Proyecta el texto humano y extrae señales estructurales, y luego puntúa:

| Señal | Puntos | Código de razón |
|---|---:|---|
| Coincide con frase compleja configurada por el usuario | complejo inmediato | `UserComplexPhrase` |
| Términos de razonamiento profundo (diseño de arquitectura, concurrencia, interbloqueo, optimización de rendimiento, auditoría de seguridad, análisis de causa raíz, trade-offs…) | +2 | `DeepReasoning` |
| Varias referencias a archivos/módulos, o "todo el repositorio/proyecto/cross-module" | +2 | `MultiFileScope` |
| Al menos 2 requisitos numerados o en lista | +1 | `MultiConstraint` |
| Verbos de implementación (implementar, arreglar, depurar, refactorizar, probar, revisar, parche…) | +1 | `ImplementationAction` |
| Diff o traza de pila/diagnóstico | +1 | `FailureOrDiffStructure` |
| Longitud de texto 500–1499 sin espacios | +1 | `HumanLengthMedium` |
| Longitud ≥ 1500 | +2 | `HumanLengthLarge` |

El umbral es fijo en `3` (`COMPLEXITY_THRESHOLD`): total `>= 3` elige Primary; si no, Regular. El resultado guarda `complexity_score`, `threshold` y `reason_codes`, así que puedes explicar la elección sin modelo de decisión.

Detalles:

- Una continuación pura ("continuar", "go on", etc.) se marca `Unresolved` y se trata de forma conservadora; si evidencia nativa demuestra que es la continuación de herramientas de la misma tarea, hereda la decisión congelada.
- Es local, determinista y sin coste externo: útil para arrancar o como fallback si el modelo de decisión falla. Pero es tosco: cambios de idioma o redacción afectan las coincidencias y **no produce competence score, protección por baja puntuación ni informe de confianza**.
- El digest de la estrategia congela versión de reglas, palabras clave y frases en la configuración publicada; cambiar reglas después no reinterpreta decisiones pasadas.

### 6. El orden de candidatos es un Planner determinista, no un sorteo

Tras elegir el grupo, HiRoute no llama a `rand()` sobre una lista. Un Planner determinista produce un **Frozen Candidate Ledger**. El comentario del módulo lo dice: no tiene puertos; no lee credenciales, estado de ejecución, red, reloj, enfriamientos, observación ni replay. El runtime solo consume el orden congelado ([`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)).

Hay tres políticas dentro del grupo (`GroupPolicyV1`, [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)):

| Política | Orden y exclusiones |
|---|---|
| `Manual` | Orden declarado exacto; sin reordenar por calidad o coste |
| `QualityFirst` | Exige puntuación global; mayor puntuación primero, luego coste, afinidad, clase de coste (Free < Subscription < Paid < Unknown), alcance, orden declarado, binding estable |
| `CheapestWithRatingGuard` | Exige un ancla de calidad con puntuación; excluye sin puntuar y por debajo de "ancla - margen permitido"; ordena los que pasan por coste efectivo, luego puntuación, afinidad y tie-breaks deterministas |

Antes del orden hay un filtro de elegibilidad: visión/imagen, herramientas, tool choice, ventana de contexto, salida máxima, streaming, reasoning profile, protocolo/ruta, portabilidad de estado opaco, presupuesto de pago… (`ExclusionReasonCodeV1`). Enrutamiento y filtrado de capacidad ocurren en el mismo libro congelado.

**ContextHold** es la versión de enrutamiento de la sesión pegajosa. Si el candidato exitoso anterior sigue en el primer grupo actual y coinciden profile digest, reasoning profile y elegibilidad, el Planner lo inserta al frente con `ContextModelHold`; los candidatos con caché confirmada o afinidad reciben `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak`. El objetivo es preservar contexto y prompt cache.

### 7. Relay de fallos: recorrer el orden congelado y retirarse por clasificación

Tras congelar, el ejecutor recorre un cursor acotado. De [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) y [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs):

1. **Probar en orden dentro del grupo**: si falla un candidato, primero se prueba la siguiente clave exacta del mismo candidato si se permite; luego se avanza al siguiente candidato congelado.
2. **Regular → Primary**: al agotarse Regular se puede pasar al Primary de la misma rama. Un Primary elegido directamente solo prueba Primary y **nunca baja a Regular**; una rama de un solo grupo falla al agotarse.
3. **Un fallo de intento no es juicio de competencia**: no crea puntuación 0 ni protección.
4. **Sin cambio tras commit del cuerpo**: una vez empieza la entrega al cliente, no se cambia de modelo a mitad de respuesta. Solo pre-commit puede hacer relay.

Las clases de fallo son granulares: credencial/cuota puede reintentar con otra clave en el mismo binding; sobrecarga, error transitorio y timeout avanzan al siguiente candidato; errores de protocolo, cliente permanente y post-commit no hacen relay aleatorio. Es la misma taxonomía 401/429/5xx/400 aplicada a candidatos congelados y credenciales.

### 8. Límites de cambio: no gastar el ahorro en perder caché

HiRoute solo cambia de modelo en límites claros:

- Las llamadas continuas a herramientas dentro de un turno reutilizan la decisión congelada;
- Un nuevo mensaje del usuario vuelve a decidir;
- La compactación/reconstrucción de contexto puede volver a decidir según la continuidad del historial;
- Si el modelo anterior sigue disponible en el grupo recién elegido, se prefiere para reutilizar contexto y Prompt Cache.

El análisis oficial de caché lo concreta: el cambio falla la caché una vez y luego vuelve a acertar. En una tarea de código de 40 peticiones, 35 reutilizaron la decisión existente. Cambiar hacia un modelo más barato suele compensar aunque reprocese una vez el prefijo; cambiar hacia arriba es pagar por capacidad. No persigas la optimalidad por paso cambiando entre llamadas de herramientas.

### 9. Confianza, observación y experimentos públicos

**Trust** solo cambia el enrutamiento, nunca permisos del agente, aprobación de herramientas ni sandbox. Los presets en [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json):

| Preset | umbral de simple probability |
|---|---:|
| Trial | 0.9 |
| Familiar (por defecto) | 0.8 |
| Trusted | 0.65 |
| Hands-off | 0.5 |

La documentación también lista `Entrusted = 0` y acepta valores exactos; la protección por baja puntuación aplica igual. El suelo de competencia por defecto es 0.5 y los umbrales se guardan en milésimas enteras (0–1000) para evitar deriva de coma flotante.

La observación separa "por qué se eligió este grupo" en hechos verificables: categoría, probabilidad simple, umbral de ese momento, grupo elegido, razón, modelo/candidato real y posición, y evaluación posterior con cobertura/completitud. Los informes de rendimiento agregan puntuaciones, proporción de Regular y coste estimado; con evidencia suficiente sugieren subir o bajar confianza y permiten replay sobre los últimos 7 días de la versión activa. **Los planes publicados, revisiones de conexión y rúbricas están congelados; borradores o puntuaciones posteriores no reescriben explicaciones pasadas.**

El experimento público comparó tres preguntas contra selección directa de política completa: ingeniería Jev 1.14 de 67.31% a 96.15%, OpenAI Decisions de 50.00% a 91.35%; matemáticas Jev de 54.86% a 100%, OpenAI Decisions de 65.97% a 88.89%. Ojo con el alcance: es un **subconjunto revisado a posteriori** que mide adherencia a la política declarada, no finalización de tareas ni ahorro real; las llamadas Jev/OpenAI no fueron el mismo día y OpenAI usó un adaptador de investigación, no la conexión integrada.

### 10. Mapa de lectura de fuentes

| Archivo | Qué leer |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | Mapa oficial de decisiones, routing y observación |
| [`apps/website/content/guides/model-routing.en.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) | Comportamiento, límites de clientes, protección y relay |
| [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) / [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | Selección, bordes, protección y tests |
| [`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) / [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | Plan determinista, orden interno, ContextHold |
| [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | Heurístico local puro y umbral 3 |
| [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) / [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | Cursor de candidatos, clasificación, relay pre-commit |
| [`trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | Presets de confianza |
| [`news/2026-10-04-astra-qwen.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) / [`2026-10-14-routing-cache-cost.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) | Caso de coste y análisis de caché |

### 11. Cuándo no usarlo

- **Tareas muy cortas con 1–2 llamadas por turno**: poco beneficio y la pérdida de caché no se amortiza; un modelo fijo es más simple.
- **El modelo de decisión no es fiable**: juzgar mal simple/complejo puede ahorrar donde no se debe o escalar sin necesidad; evalúa offline con tus tareas.
- **Confundir heurística con evaluación de calidad**: las reglas solo miran si el texto *parece* complejo; no producen protección ni informe de confianza.
- **Un solo proveedor con failover de canales**: basta prioridad, peso y pool de claves del gateway clásico.
- **Permisos/auditoría estrictos**: Trust no cambia permisos, aprobaciones ni sandbox; eso sigue en agente y herramientas.

### 12. Laboratorio: reproducir la política de grupos y el algoritmo puro

[`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) no necesita API de modelos:

```bash
node labs/model-routing/test.mjs
```

Implementa `decideGroup` (umbrales, protección, relevancia, no disponible), `heuristicDecision` (términos locales + features estructurales + umbral 3 + fallback de continuación), `groupOrder` (relay Regular→Primary, sin degradar Primary) y `nextRelayStep` (solo pre-commit; credencial/cuota primero otra clave). Los tests replican los bordes de `group_policy_tests.rs`: 0.8/0.5, 0.799/0.499, umbral 0, partial/otra categoría/revisión vieja, relevancia `< 0.5` y no disponible, grupo único y heurística pura.

1. Ejecuta los tests y compara `policy.mjs` con `group_policy.rs` y `complexity.rs`.
2. Añade presets `Trial / Familiar / Trusted / Hands-off` a `decideGroup` con tests de borde.
3. Haz configurable `heuristicDecision` y prueba que cambiar reglas cambia puntuaciones sin reescribir historial.
4. Extiende `nextRelayStep` a un bucle de candidatos con reason ledger y simula Regular agotado → Primary.

## Para pensar

1. Dos proveedores del mismo modelo, igual prioridad y peso 3:1, ¿qué significa?
2. ¿Por qué conviene sesión pegajosa en multiturno? Si la clave fijada muere, ¿qué debe recibir el cliente?

::: details Una capa más: la frontera entre enrutamiento y pool

El enrutamiento elige canal; el pool elige la clave y gestiona su estado. Separarlos ordena el código. La afinidad necesita expiración: TTL, borrar en fallo y al cambiar de modelo. La salud no puede ser solo TCP; envía una petición real mínima, recordando que los probes también cuestan. Guarda la decisión de ruta en el log o investigar después será doloroso.
:::
