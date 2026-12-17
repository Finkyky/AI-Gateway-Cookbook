---
title: "Capítulo 7: Límites de velocidad, cuotas y presupuestos"
seoTitle: "Límites de API: RPM, TPM y presupuesto"
description: "¿Por qué llega un 429 si quedan peticiones? Compara los límites de peticiones y tokens por minuto con el tope de gasto."
---

# Capítulo 7: Límites de velocidad, cuotas y presupuestos

Dos de la mañana, la alerta te despierta. Alguien mandó en pruebas una petición con 100 mil tokens de contexto y salida máxima. En menos de un minuto, la cuota de una clave se fue casi toda.

Si tu único límite es «60 peticiones por minuto», esa petición pasó sin problema: contó como una. El problema es que el coste del modelo se mide en tokens, y contar peticiones no lo detiene.

Por eso un gateway debe mirar varios ejes a la vez: RPM, RPS, TPM, concurrencia, cupo diario/mensual y tope de dinero (presupuesto). También límites por canal y por clave para no tumbar una cuenta upstream.

<DemoFrame src="/demos/rate-limit.html" title="Demo interactiva · Capítulo 7" height="620px" />

## Algoritmos: elige lo que encaja

La ventana fija es lo más simple, pero en el borde puede dejar pasar el doble. La ventana deslizante es más exacta y usa más memoria. El token bucket permite ráfagas con tasa media controlada. El leaky bucket protege downstreams lentos. El semáforo de concurrencia limita llamadas en vuelo, clave para streaming largo. La cuenta de cuota descuenta tokens o dinero acumulados.

No busques el algoritmo más fino de entrada. Con poco tráfico y un nodo basta ventana fija o deslizante. Lo importante de verdad es compartir contadores entre nodos.

## Varios nodos deben ser atómicos

Si cada instancia cuenta en memoria, el límite real se multiplica por N. Normalmente se usa Redis con Lua:

```lua
local current = redis.call('INCR', KEYS[1])
if current == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
if current > tonumber(ARGV[1]) then return 0 end
return 1
```

Claves con alcance de tenant, token, canal y modelo. Decide de antemano si un fallo de Redis permite pasar (fail-open) o rechaza (fail-closed). TPM suele estimarse antes y liquidar con uso real al final.

## Cuota y presupuesto son libros distintos

La cuota cuenta tokens o peticiones; el presupuesto cuenta dinero. Mezclarlos confunde. Hay niveles de saldo por usuario, tope por token, plan por grupo, límites por modelo y tope diario/mensual del administrador.

El descuento ideal es en dos pasos: comprobar y reservar antes, liquidar con uso real al terminar y reembolsar en fallo. Con peticiones concurrentes, la reserva debe ser atómica o el saldo queda negativo.

## Devuelve un error claro al pasarse

Devuelve `429 Too Many Requests` con `Retry-After` o `X-RateLimit-*`. No mezcles «demasiado rápido», «cuota agotada», «concurrencia llena» y «saldo insuficiente» en un solo error; el cliente necesita saber si esperar, recargar o rendirse.

## Para pensar

1. Si el promedio es 20 mil tokens de entrada con RPM=60 y TPM=100k, ¿qué salta primero?
2. Si Redis falla, ¿fail-open o fail-closed? Justifica con un negocio concreto.

::: details Una capa más: slots de concurrencia y streaming

El slot se toma al empezar y se libera al cerrar o cancelar el stream; añade recolección por timeout para no fugar slots si el proceso muere. WebSocket cuenta por sesión y se limpia al desconectar o vencer heartbeat. La reserva se calcula usando «máx. tokens de salida × precio + entrada» y se ajusta al liquidar. Otro error común: juntar límite de velocidad (429) con saldo insuficiente (402/403); depurar eso es horrible.
:::

## Laboratorio: haz que el limitador rechace de verdad

El código está en labs/rate-limit. Ejecuta la versión Node y luego la de Redis Lua; haz que la ventana deslizante devuelva el cupo restante o añade Retry-After al token bucket.

~~~bash
node labs/rate-limit/test.mjs
~~~

Consejo: prueba el aislamiento con dos claves y decide si un fallo de Redis debe fail-open o fail-closed.

Código:[labs/rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit)
