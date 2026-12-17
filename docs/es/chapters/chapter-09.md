---
title: "Capítulo 9: Dentro del pool de claves"
seoTitle: "Grupos de claves de API: reparto y disponibilidad"
description: "Compara el reparto por turnos con la selección ponderada y observa cómo influye la disponibilidad de las claves del canal."
---

# Capítulo 9: Dentro del pool de claves

«Pool de claves» suena a jerga. Desglosado es simple: tienes varias claves o cuentas upstream y no gana quien llegue primero; hay que asignarlas por reglas y cambiar a la siguiente cuando algo falla.

Imagina una mañana normal. Tienes tres claves: la primera llegó al límite anoche, la segunda aún tiene cupo y la tercera se recargó y hay que verificar. Diez personas llaman al modelo a la vez. El gateway elige una usable en milisegundos y no debe entregar la que está en enfriamiento.

La demo es una versión miniatura: cambia entre round robin, ponderado y menos usada, y activa «la primera clave devuelve 429».

<DemoFrame src="/demos/key-pool.html" title="Demo: programador de pool de claves" height="680px" />

## Conceptos

| Concepto | Qué es |
|---|---|
| Channel | Una configuración upstream: tipo de proveedor, URL, modelos, grupo, prioridad |
| Key | Credencial: API key, cuenta OAuth o suscripción |
| Key Pool | Varias API keys bajo un canal |
| Account Pool | Más amplio: cuentas, cupo, sesiones, cookies/OAuth tokens |
| Ability | Mapeo `(grupo, modelo)` → canal |

## Por qué se agrupan

Una sola clave tiene límites de RPM, TPM y concurrencia y no aguanta un equipo. Las claves caducan, se bloquean o se quedan sin cupo. Cada cuenta tiene precios, región y permisos distintos. Sin gestionar estado, toca reemplazar a mano tras el incidente.

## Tablas

Tres tablas centrales: `channels` (configuración, prioridad, peso), `channel_keys` (clave cifrada, huella, estado active/cooling/disabled, `cooldown_until`, fallos) y `abilities` (`(grupo, modelo, canal)` con habilitado, prioridad y peso). El canal se busca en abilities; la clave en channel_keys. La clave cifrada va en `key_cipher`; la UI solo ve la huella.

## Cómo elegir clave

Round robin es justo: un índice da la vuelta. Aleatorio sirve para claves homogéneas. Ponderado encaja si la capacidad varía. Menos usada elige la de menor consumo. En producción se suele usar una puntuación de salud con tasa de fallo, latencia y cupo restante, más capas de prioridad principal/reserva.

Más importante que el algoritmo es el **filtro**: fuera claves no activas, en enfriamiento, sin cupo o con concurrencia llena.

## Límites de cada clave

RPM/TPM, concurrencia y peticiones en vuelo. Los slots de concurrencia van en Redis con vencimiento para que un proceso caído libere solo:

```lua
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
if n > tonumber(ARGV[1]) then redis.call('DECR', KEYS[1]); return 0 end
return 1
```

Al terminar se libera; la liberación debe ser idempotente.

## La vida de una clave

Importar → cifrar → probar conexión → active. 429/timeout → cooling; 401/403 o fallos repetidos → disabled; probe exitoso → active. Enfriamiento según `Retry-After` del upstream o backoff exponencial. 400/422 son problemas de petición, no cambian el estado. La vuelta es en semiapertura con poco tráfico.

## Sesiones pegajosas

Conversación multiturno, herramientas y prompt caching pierden caché y contexto si cambian de clave. Usa `session_id` o ID de usuario como afinidad en Redis con TTL. Si la clave fijada falla, borra la afinidad, elige otra y pide reintentar al cliente. Nunca fijes la sesión del tenant A a la clave del B.

## Tres implementaciones

New API: índice Ability, prioridad/peso, round robin/aleatorio de claves, afinidad, retry y desactivación automática. Sub2API: pool de cuentas OAuth/API key, sesión pegajosa, slots por usuario/cuenta, clasificación 401/403/429 y pruebas de cuenta. Rainway AI Gateway: configuración del plano de control a BFE/EPP, routing ponderado multiclúster, precio/RMB quota y fallback.

## Límite legal

Rotar claves propias o distribuir por canales autorizados puede ser legítimo. Pools con cuentas de suscripción compartidas/revendidas, credenciales robadas o para burlar controles del proveedor pueden violar términos o leyes. El README de Sub2API lo advierte. Un libro técnico debe marcar esta línea.

## Para pensar

1. Dibuja el autómata de `channel_keys` y añade un estado de prueba semiaabierto.
2. Si la clave fijada devuelve 429, ¿qué recibe el cliente y qué borra el servidor?
3. ¿Basta round robin con tres claves? ¿Cuándo necesitas pesos o salud?

::: details Una capa más: pseudocódigo del scheduler

`pick(channel, request)` filtra claves `active` con RPM/TPM/concurrencia OK; si está vacío devuelve None. Si hay afinidad válida la usa; si no, aplica estrategia (RR/ponderado/menos en vuelo/salud), toma el slot y la devuelve. Cada fallo escribe la clasificación de error en el estado de clave/canal. No dejes el saneamiento a la capa de negocio.
:::

## Laboratorio: un pool con enfriamiento y desactivación

El código está en labs/key-pool. Ejecuta las pruebas, añade prioridad (primero la capa alta, luego peso dentro de ella) y sondeo semiabierto; termina con un caso donde las tres claves dan 429.

~~~bash
node labs/key-pool/test.mjs
~~~

Consejo: el valor del scheduler está en clasificar errores; un 400/422 no debe enfriar una clave.

Código:[labs/key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool)
