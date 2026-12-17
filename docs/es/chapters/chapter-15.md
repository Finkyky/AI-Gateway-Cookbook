---
title: "Capítulo 15: Alta disponibilidad, rendimiento y escalado"
seoTitle: "Rendimiento del streaming y tiempo hasta el primer token"
description: "Distingue la espera inicial del tiempo total y observa el efecto de los búferes, las conexiones y la capacidad disponible."
---

# Capítulo 15: Alta disponibilidad, rendimiento y escalado

El tráfico explota. El lado del modelo aún hace cola, pero el gateway cae primero. Los logs están llenos de timeouts o no hay nada y la interfaz gira.

Un gateway de alta concurrencia debe dos cosas: que un tropiezo upstream no tumbe el negocio y no ser el punto único de fallo. Para eso, desglosa la latencia.

| Fase | Coste típico | Optimización |
|---|---|---|
| Conexión/TLS | decenas a cientos ms | pools, keep-alive, HTTP/2 |
| Auth/límites | caché local <1ms; Redis 1-5ms | caché de config y token en proceso |
| Ruta | micros a ms | índice en memoria |
| Reserva/logs | escritura DB 5-50ms | asíncrono, lotes, Redis |
| TTFT upstream | cientos de ms a segundos | canal rápido, caché |
| Streaming | proporcional a salida | reenviar al recibir, sin buffer |

<DemoFrame src="/demos/streaming-lab.html" title="Demo interactiva · Capítulo 15" height="620px" />

## Lo que odia el streaming: «espera un poco»

Cada chunk SSE se reenvía al cliente de inmediato; nunca esperes el final. Clientes lentos necesitan backpressure; desconecta si hace falta. Al desconectar el cliente, cancela upstream y libera el slot de concurrencia.

## No uses un solo timeout

Configura conexión, primer byte, inactividad del stream y duración total por separado. Limita conexiones upstream por canal. Reintentos con número y presupuesto de tiempo; 400/422 no se reintentan. Timeouts y reintentos deben quedar en logs y cobro.

## Consistencia entre nodos

Config y logs en DB compartida; límites, slots, caché y afinidad en Redis; todos con mismo `SESSION_SECRET` y claves de cifrado. Con sharding de Redis, usa el mismo slot o hash tag para las claves Lua. El hot reload lleva versión para evitar mitad config nueva y mitad vieja.

## Canary, hot reload y apagado ordenado

Canary con poco grupo/peso y observa errores y latencia. Si falla la validación, conserva la config vieja y cambia atómicamente tras validar. En K8s, `terminationGracePeriodSeconds` cubre el stream más largo: saca tráfico primero y cierra conexiones después.

## Pruebas de carga sin engañarte con un mock de 10ms

Usa proveedores reales o un mock fiel con latencia de streaming, errores aleatorios y 429. Mira QPS, conexiones activas, p50/p95/p99, TTFT, errores, CPU/memoria, RTT de Redis. Separa peticiones cortas de streams largos; registra streams concurrentes por núcleo; deja ~2x margen.

## Simulacros de fallo

- Upstream principal 5xx/timeout → fallback automático; cliente sin impacto o error claro.
- Una clave 429/401 → enfriar/desactivar y cambiar; no reutilizar la mala.
- Redis caído → límites degradados, fallos de caché, sin avalancha, alerta.
- DB principal caída → streams vivos siguen, config nueva pausa, alerta.
- Instancia del gateway caída → el balanceador la saca y migra tráfico; sesión y límites sobreviven.

## Antes de cambiar de lenguaje

Python tiene buen ecosistema pero paga GIL y dependencias; Go es más cómodo en concurrencia; Rust tiene menor latencia pero desarrollo lento. Decide por p99 y coste de operación. Optimiza caché, pools, logs asíncronos e índices antes de reescribir.

## Para pensar

1. ¿Por qué un único timeout de 60s no sirve para todo?
2. ¿Por qué no usar un mock que siempre responde en 10ms?

::: details Una capa más: definición de métricas

TTFT y duración total se miden aparte; la duración total sirve poco para capacidad en streaming. Sobrecoste del gateway = total − upstream, medido en entrada/salida; no culpes al gateway de un upstream lento. La capacidad se mira por streams activos, no solo QPS. En carga mira latencia de cola y tasa de timeout, no promedios.
:::
