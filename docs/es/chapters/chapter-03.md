---
title: "Capítulo 3: Dentro de un gateway de IA — Arquitectura"
seoTitle: "Arquitectura de un gateway: plano de control y de datos"
description: "Sigue un cambio de configuración y una petición real para distinguir las funciones del gateway, la base de datos y Redis."
---

# Capítulo 3: Dentro de un gateway de IA — Arquitectura

Imagina un gateway de IA como un centro de clasificación de paquetes.

Cada día llegan muchísimos paquetes (peticiones). Se revisa la etiqueta, se pesa, se comprueba el tamaño, se decide por qué puerta sale, se cambia el número de guía y se envía a la ciudad destino. Cuando crece el volumen se abren más ventanillas, pero cada ventanilla no puede tener su propia agenda: sería un caos.

El gateway funciona igual. Tiene dos capas: el **plano de control** decide cómo cambian reglas y configuración; el **plano de datos** maneja el torrente de peticiones a velocidad.

El plano de control es la consola, la base de datos y la gestión de configuración: canales, claves, mapeo de modelos, usuarios, precios y reglas. El plano de datos es lo que realmente carga tráfico: autenticación, límites, enrutamiento, reenvío, streaming, reserva y logs. Separarlos permite que configurar sea lento y que el plano de datos escale horizontalmente casi sin estado. El estado va a la base de datos y Redis, no a la memoria del proceso.

<DemoFrame src="/demos/architecture-map.html" title="Demo interactiva · Capítulo 3" height="620px" />

## El camino de una petición

```text
POST /v1/chat/completions
  → parsear petición
  → verificar token del cliente (quién, qué modelos)
  → límites (RPM / TPM / concurrencia / cuota)
  → mapeo de modelo y enrutamiento (grupo → prioridad → peso)
  → elegir clave del pool
  → adaptación de protocolo
  → reserva de cuota
  → llamar al upstream y reenviar el stream
  → liquidar / reembolsar
  → logs, métricas y auditoría
```

En un prototipo cabe en una función. En producción, cada paso necesita plan para «¿y si vence, falla o el cliente se desconecta?».

## Ocho piezas, cada una con su trabajo

| Pieza | Pregunta que responde | Salida |
|---|---|---|
| Acceso y traducción | Cómo habla el cliente vs el upstream | Petición/respuesta unificada |
| Auth y permisos | Quién llama y qué puede usar | Usuario/token/grupo |
| Límites y cuota | Cuántas peticiones, tokens, concurrencia | Pasar o 429 |
| Enrutamiento | Qué modelo y canal | Canal objetivo |
| Pool de claves | Qué clave usar | Credencial usable y reintento |
| Cobro | Cuánto se usó y se cobra | Reserva, liquidación, reembolso |
| Observabilidad | Qué pasó y cuánto costó | Logs, métricas, trazas |
| Guardrails | Hay abuso o fuga | Bloquear, ocultar, auditar |

Los proyectos las nombran distinto: New API habla de canales/tokens/cobro; Sub2API de cuentas/grupos/slots de concurrencia; Rainway separa API de control, BFE de datos y EPP de scheduling. Distintos nombres, mismo trabajo.

## Dónde se coloca

Lo común es un proxy inverso independiente: un proceso o contenedor y las apps solo cambian la base URL. Variantes: sidecar junto a la app, entrada Kubernetes Gateway/Ingress, nodo de borde en CDN, o plugin en Kong/APISIX/Higress.

Si la empresa ya usa un gateway API unificado, los plugins suelen ser el camino corto; pero pueden quedarse atrás en cobro por tokens, pools complejos y streaming.

## Modelo de datos

Seis piezas: Provider, Channel, Key, Ability/Model Mapping (`(grupo, modelo)` → canales), Client Token y Usage Log. Al leer un proyecto verás que las tablas giran alrededor de estas seis.

## Si el gateway cae

Mínimo dos instancias de datos detrás de un balanceador. Límites, slots de concurrencia, caché y afinidad en Redis; configuración y logs en la base de datos. Todos los nodos comparten `SESSION_SECRET` y claves de cifrado, o las sesiones y datos cifrados fallan al cambiar de nodo. Los cambios de configuración llevan versión y recarga activa (hot reload). Ten un plan de degradación y rollback.

## ¿Qué lenguaje?

- **Go**: mucha concurrencia, un binario, despliegue simple. New API, Sub2API, VoAPI, Bifrost.
- **Python**: ecosistema enorme y rápido de escribir; LiteLLM, MLflow Gateway; cuidado con concurrencia.
- **Rust**: rendimiento y seguridad de memoria, mayor coste de desarrollo. AISIX.
- **Lua/plugins**: reutiliza APISIX o Kong; lógica compleja limitada por el host.
- **C++/Envoy**: rendimiento y nube nativa con una curva alta. Rainway sobre BFE, Agent Router sobre Envoy.

## Resumen

El plano de control cambia la configuración; el plano de datos ejecuta la tubería. La petición pasa por auth, límites, ruta, pool, traducción, cobro y logs. Despliegue y lenguaje tienen sus compromisos.

## Para pensar

1. Dibuja tu ruta actual y marca qué lógica debería vivir en el gateway.
2. Si Redis falla, ¿qué se rompe? Diseña una degradación mínima.
3. ¿Qué priorizas al elegir lenguaje: rendimiento, ecosistema o lo que ya usa el equipo?

::: details Una capa más: presupuesto de latencia del plano de datos

La latencia extra viene de TLS (reutiliza conexiones), caché de auth, RTT de Redis para límites, cálculo de ruta, reserva y escritura de logs. Mantén la configuración estática en memoria y actualízala por versión; no consultes la base en el camino caliente. Reserva y logs pueden ser asíncronos o en lote, pero el descuento de saldo debe ser consistente (Redis Lua o transacción DB). Mide p99 y tiempo total, no solo reenvío; en streaming separa TTFT del tiempo antes del primer byte.
:::
