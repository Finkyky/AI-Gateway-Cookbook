---
title: "Capítulo 12: Observabilidad y operaciones"
seoTitle: "Monitorizar un gateway de IA: latencia, errores y trazas"
description: "Cruza percentiles de latencia, tasas de error y registros para localizar si la demora está en el gateway o en el proveedor."
---

# Capítulo 12: Observabilidad y operaciones

«Los usuarios dicen que va lento.»
El de guardia abre los logs y encuentra una línea: `200 OK`, 42 segundos. Las métricas dicen 100% de éxito. ¿Qué upstream? ¿Cuánto tardó el gateway? ¿Se cortó el stream? ¿Qué modelo? ¿Cuánto costó? Nadie sabe.

Eso es falta de observabilidad. Un gateway debe responder: **qué pasa ahora, por qué va lento y adónde va el dinero.** Hacen falta logs, métricas y trazas.

<DemoFrame src="/demos/observability.html" title="Demo interactiva · Capítulo 12" height="620px" />

## Qué registrar como mínimo

Peticiones, éxito, clases de error (cliente, gateway, upstream, límite); tokens por entrada/salida/caché y por modelo/tenant/canal; latencia separada en TTFT, total, upstream y gateway; coste por petición y acumulado; salud del pool (claves enfriando, tasa de fallo).

## Tres tipos de log

| Log | Contenido | Uso |
|---|---|---|
| Acceso | Estado, latencia, ruta, canal, clave, tokens, coste | Depurar y cobrar |
| Uso | Usuario, token, modelo, desglose, importe | Facturas e informes |
| Auditoría | Quién cambió canal, token, precio, permisos | Seguridad y cumplimiento |

Campos consistentes: `request_id`, `tenant_id`, `user_id`, `token_id`, `channel_id`, `key_id`, `model`, `status`, `latency_ms`, `ttft_ms`, `usage`. Un `request_id` debe permitir recorrer toda la cadena.

## Que los logs no maten la base

A escala, los logs superan los datos de negocio por órdenes de magnitud. Configuración y cobro en la base principal; logs en ClickHouse (New API con `LOG_SQL_DSN`), con partición diaria/semanal/mensual y retención (VoAPI soporta partición). Escritura asíncrona en lotes; si falla un log, reintenta, pero no frene el camino caliente.

## Métricas y alertas

`gateway_requests_total{model,channel,status}`, `gateway_tokens_total{model,type}`, `gateway_request_duration_seconds{model,channel}`, `gateway_ttft_seconds{model,channel}`, `gateway_billing_quota_total{tenant,model}`.

Las alertas deben mapear a una acción: tasa de error, p99, TTFT, fallos repetidos de canal, Redis/DB, gasto anormal de presupuesto → cambiar canal, escalar, rollback, contactar proveedor.

## Trazas

Una traza por petición con spans de entrada, auth, límites, ruta, upstream y liquidación. Sigue las convenciones GenAI de OpenTelemetry (cambian; verifica). Pon `trace_id` en logs para saltar entre logs, métricas y trazas.

## Paneles y atribución de costes

Tendencias de peticiones, tokens y gasto; ranking por tenant, usuario, token, modelo y canal; caché, TTFT medio y éxito por canal. Exporta CSV/API a finanzas y BI; no encierres los datos en la UI del gateway.

## Privacidad en logs

No registres prompts y respuestas completas por defecto. El modo depuración necesita interruptor explícito, retención y permisos. Enmascara PII y claves; audita el acceso a logs. Permite configurar «no guardar cuerpo» por tenant.

## Ejemplos reales

New API: paneles de uso/coste, logs de llamada y auditoría, ClickHouse opcional. Rainway: Log Reader envía logs de BFE a Kafka, Doris y Grafana con dashboards. VoAPI: partición de logs e informes multimoneda.

## Para pensar

1. Para responder «¿por qué fue lento ayer a las 3?», ¿qué métricas y logs necesitas?
2. ¿Qué tres campos no deben aparecer nunca en los logs?

::: details Una capa más: muestreo y cardinalidad

La traza total es cara. Con mucho tráfico muestrea por ratio, pero captura todos los errores y peticiones lentas. Controla la cardinalidad de Prometheus; `request_id` o ID de usuario van en logs/traces, no en labels. Los dashboards multiinquilino filtran por permisos; A no debe ver el uso de B. Las alertas de presupuesto separan aviso suave y bloqueo duro.
:::
