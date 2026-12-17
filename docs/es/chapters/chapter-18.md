---
title: "Capítulo 18: Despliegue, operación y actualizaciones"
seoTitle: "Desplegar, actualizar y revertir un gateway de IA"
description: "Comprueba si el proxy inverso retrasa el streaming y prepara la vuelta a la versión anterior si falla un cambio."
---

# Capítulo 18: Despliegue, operación y actualizaciones

En local va bien. En staging el texto no sale carácter a carácter: gira diez segundos y aparece todo. Revisas el código y está bien. Nginx estaba haciendo buffering.

Desplegar un gateway de IA suele fallar más en proxies, timeouts y actualizaciones que en el código de negocio.

<DemoFrame src="/demos/streaming-lab.html" title="Demo interactiva · Capítulo 18" height="620px" />

## Docker Compose mínimo

Tres servicios: gateway, postgres y redis. Gateway con imagen de tag fijo, `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `depends_on` y `restart: unless-stopped`. Postgres monta `./data/pg`, redis `./data/redis`. En producción evita `latest`, persiste volúmenes y guarda secretos en `.env` o gestor de secretos.

## Proxy inverso y streaming

Claves de Nginx:

```nginx
location / {
  proxy_pass http://gateway:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_buffering off;        # esencial para SSE
  proxy_cache off;
  proxy_read_timeout 3600s;
  proxy_send_timeout 3600s;
  client_max_body_size 50m;
}
```

Añade `underscores_in_headers on;` para conservar `session_id`. TLS puede terminar en proxy o gateway; en ambos casos configura CIDRs de confianza y no confíes ciegamente en `X-Forwarded-For`.

## Kubernetes

Al menos 2 réplicas con readiness/liveness; `terminationGracePeriodSeconds` cubre el stream más largo y primero se saca tráfico. PodDisruptionBudget evita vaciar todo en un upgrade. Config en ConfigMap/Secret, pero actualiza con versión desde plano de control. Autoescala por conexiones activas o CPU/memoria.

## DB y almacén de logs

SQLite sirve para poco; producción y varios nodos usan PostgreSQL o MySQL. Backup antes de migrar; scripts idempotentes y versionados. Si crecen los logs, sepáralos en ClickHouse para no estrangular la base principal.

## Backups, recuperación y secretos

Backup diario y simulacros de restauración. Si Redis guarda límites/sesiones, define persistencia y fallback. No guardes claves y backups en el mismo lugar. `.env` no va a Git; deja `.env.example`. En consola HTTPS activa cookies seguras y orígenes de confianza.

## Orden de actualización

Fija tags y lee release notes. Backup → staging → canary → total. Migraciones compatibles con la versión anterior antes de limpiar. Mantén interruptores de compatibilidad para cambios grandes de protocolo o cobro.

## Escribe el runbook antes del incidente

Comandos de inicio/parada/reinicio/logs; cómo añadir y probar canales; qué hacer si cae Redis o se agotan conexiones DB; cómo hacer rollback de config o imagen; cómo revocar una clave filtrada.

## Para pensar

1. ¿Por qué `proxy_buffering off` es crítico para streaming?
2. ¿Cómo migras schema sin romper la versión antigua?

::: details Una capa más: patrones de compatibilidad

Expand–Migrate–Contract: añade campos nuevos compatibles, migra datos y luego borra los viejos. Usa feature flags para cambios de config/protocolo. Las migraciones deben poder reejecutarse desde cualquier estado intermedio. Fija imágenes por digest en vez de tag.
:::
