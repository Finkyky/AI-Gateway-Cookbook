---
title: "Capítulo 25: Manual de solución de problemas"
seoTitle: "Diagnóstico de errores 429, esperas y cortes de streaming"
description: "Parte del síntoma y acota el problema con los registros de peticiones, el estado del proveedor y los ajustes del proxy."
---

# Capítulo 25: Manual de solución de problemas

A las tres de la madrugada suena la alerta. Muchos reinician primero, pero reiniciar borra la escena y el mismo fallo vuelve en media hora.

Hay un orden aburrido y fiable: toma el `request_id` y mira el log (quién, modelo, canal, estado). Mira en qué etapa se paró. Decide si es cliente, gateway, upstream o configuración. Reproduce con un curl mínimo y compara con un token o canal sano.

<DemoFrame src="/demos/troubleshooter.html" title="Demo interactiva · Capítulo 25" height="620px" />

## 401 y 403: ¿de quién es la culpa?

| Síntoma | Causa probable | Acción |
|---|---|---|
| 401 token cliente inválido | Error de tipeo, revocado, vencido | Revisa prefijo, hash, estado, expiración |
| 403 modelo no permitido | Lista o permiso del grupo | Revisa `allowed_models` y abilities |
| 403 IP no permite | Allowlist o proxy perdió la IP real | Revisa trusted proxies y `X-Forwarded-For` |
| Upstream 401 y cliente recibe 401 | Se pasó el estado upstream | Credencial upstream inválida → 502 y desactivar clave |

## 429: identifica qué límite

¿RPM/TPM del token, cuota del usuario, límite global o 429 upstream? Lee cabeceras y `Retry-After`. Si los contadores difieren entre nodos, revisa alcance de claves Redis, contadores locales y reloj. En 429 upstream mira si la clave se enfrió y si hay tráfico fugado.

## Timeouts, cortes y SSE incompleto

Suele ser proxy y timeout: ¿`proxy_buffering` apagado?, ¿timeout corto?, ¿el gateway espera todo el stream? Mira si el upstream corta a mitad: un HTTP 200 puede traer error en el stream. ¿Se cancela upstream al desconectar y se libera el slot? Cruza Nginx, log de stream y request id upstream.

## 5xx y caída del proveedor

Distingue reintentos agotados de Base URL mal configurada. Mira si el canal degradó o se desactivó una clave sana. Mitiga cambiando a respaldo, bajando peso o desactivando el canal. Después revisa presupuesto de retry y salud.

## Cobro que no cuadra

Revisa el desglose de tokens (entrada, salida, caché, razonamiento, marca de estimado). Mira actualización de precios y hora de vigencia. Busca reservas/reembolsos duplicados y colisión de idempotencia. Alinea con el proveedor: ventana, impuestos, peticiones que el proveedor no cobra y el gateway sí.

## Rarezas del pool

Pool entero caído: ¿todas las claves enfriando/desactivadas o sin cupo? Clave bloqueada: mira 401/403 y si una IP de salida compartida arrastró a todas. Sesión pegajosa atada a clave rota: borra afinidad y reintenta. Probe OK pero petición falla: mira si el upstream devuelve un 200 falso al probe.

## Logs y monitoreo no coinciden

Redis y DB con cuotas distintas suele ser conteo local no compartido. Logs faltantes: cola asíncrona bloqueada, disco lleno, fallo de ClickHouse. Prometheus lento: cardinalidad de labels. Config distinta entre nodos: versión de hot reload y `SESSION_SECRET`.

## Plantilla de ticket

```text
[Síntoma] usuario/hora/endpoint/modelo/request_id
[Impacto] usuario/tenant/global; ¿reproducible?
[Revisado] logs de petición, métricas, estado upstream, redis/db
[Diagnóstico inicial] cliente / auth / límite / ruta / pool / upstream / cobro
[Mitigación] cambiar canal, desactivar clave, rollback, subir límite temporal
[Seguimiento] causa raíz, fix, pruebas de regresión
```

## Para pensar

1. Si dicen «va lento», ¿qué cinco sitios miras en orden?
2. Si el upstream devuelve 401, ¿qué estado debe devolver el gateway al cliente?

::: details Una capa más: que la próxima investigación sea rápida

Pon un `request_id` que viaje del log de entrada a ruta, cabeceras upstream y liquidación. Clasifica errores; no llames a todo internal error. Registra cambios de estado (clave en enfriamiento, canal degradado, cuota congelada) como eventos. Convierte la plantilla en entrada de búsqueda de logs. Herramientas cómodas = menos madrugadas.
:::
