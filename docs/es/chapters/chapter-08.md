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

## Para pensar

1. Dos proveedores del mismo modelo, igual prioridad y peso 3:1, ¿qué significa?
2. ¿Por qué conviene sesión pegajosa en multiturno? Si la clave fijada muere, ¿qué debe recibir el cliente?

::: details Una capa más: la frontera entre enrutamiento y pool

El enrutamiento elige canal; el pool elige la clave y gestiona su estado. Separarlos ordena el código. La afinidad necesita expiración: TTL, borrar en fallo y al cambiar de modelo. La salud no puede ser solo TCP; envía una petición real mínima, recordando que los probes también cuestan. Guarda la decisión de ruta en el log o investigar después será doloroso.
:::
