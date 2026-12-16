---
title: Apéndices
description: Glosario, chuletas de protocolo/errores, plantillas, lista de proyectos y guía de estudio.
---

# Apéndices

## Apéndice A Glosario

| Término | Explicación |
|---|---|
| Channel | Una configuración upstream: URL, auth, modelos, grupo, prioridad |
| Upstream key | Credencial del proveedor |
| Key pool | Conjunto con estado de claves/cuentas |
| Ability | Mapeo `(grupo, modelo)` → canal |
| Client token | Clave virtual del gateway para quien llama |
| Quota | Cupo en tokens, dinero o peticiones |
| Ratio | Multiplicador de cobro |
| Pre-consume | Reservar/descontar antes de ejecutar |
| Settle | Ajustar por uso real |
| Fallback | Cambiar al respaldo si falla |
| Affinity | Ruta pegajosa al mismo canal/clave |
| RPM / TPM | Peticiones/tokens por minuto |
| TTFT | Tiempo hasta el primer token |
| MCP | Protocolo para herramientas y datos externos |

## Apéndice B Protocolos

| Concepto | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| Ruta | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| System | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversación | `messages` | `input` | `messages` | `contents[].parts` |
| Salida máx. | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| Herramientas | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

## Apéndice C Errores

| Estado | Significado | Manejo |
|---|---|---|
| 400 / 422 | Petición inválida | Devolver sin retry |
| 401 | Token/credencial inválida | Cliente 401; upstream 502 y desactivar clave |
| 402 | Saldo insuficiente | Recargar o rechazar |
| 403 | Permiso insuficiente | Revisar allowlist, grupo, permisos upstream |
| 404 | Modelo/ruta no existe | Revisar mapeo o canal |
| 408 / 504 | Timeout | Reintentar otro canal (cuidado si ya salió) |
| 429 | Límite | 429 + `Retry-After`; upstream enfriar clave |
| 5xx | Error upstream | Degradar y reintentar |

## Apéndice D Plantillas

```yaml
channels:
  - name: openai-primary
    provider: openai
    base_url: https://api.example.com
    group: default
    priority: 10
    weight: 3
    keys: [${OPENAI_KEY_1}, ${OPENAI_KEY_2}]
    models: [gpt-4.1-mini, gpt-4.1]
```

```json
{
  "name": "team-chat",
  "group": "default",
  "quota_limit": 500000,
  "allowed_models": ["gpt-4.1-mini"],
  "rpm_limit": 60,
  "tpm_limit": 100000
}
```

Docker Compose y Nginx: ver capítulo 18.

## Apéndice E Proyectos

LiteLLM, Bifrost, Portkey Gateway, Agent Router (antes Envoy AI Gateway), Apache APISIX AI Gateway, Kong AI Gateway, Higress, AISIX, One API, New API, Sub2API, Rainway AI Gateway, VoAPI, Cloudflare AI Gateway, Vercel AI Gateway. Verifica licencia y funciones en el repo oficial.

## Apéndice F Lecturas

Docs y Releases de cada proyecto, convenciones GenAI de OpenTelemetry, MCP, DeepWiki de New API/Sub2API/Rainway, informes y noticias de adquisiciones.

## Apéndice G Pistas de ejercicios

Cap. 1: entrada única, cobro por token, gobierno central. Cap. 2: token no es carácter y el stream puede fallar a mitad. Cap. 5: declara lo no convertible y une argumentos de herramientas entre eventos. Cap. 6: token cliente y clave upstream separados; tenant en caché/límites/logs/afinidad. Cap. 9: saltar claves en enfriamiento/desactivadas; borrar afinidad en fallo. Cap. 11: reservar por salida máxima, liquidar uso real, idempotencia. Cap. 13: SSRF y secretos en logs. Cap. 25: 401 upstream → 502 y desactivar. Cap. 26: rotación legítima ≠ compartir/robar.

## Apéndice H Entorno

Node.js 20+, Docker + Compose, curl. `npm install`, `npm run dev`. Gateway mínimo: capítulo 16. Proyecto real: Compose oficial y prueba con curl/SDK.

## Apéndice I Guía docente

| Sesión | Contenido | Tarea |
|---|---|---|
| 1-2 | Cap. 1-2 + demos | Explicar valor; observar SSE y protocolos |
| 3-4 | Cap. 3-4 | Diagrama y mapa del ecosistema |
| 5-8 | Cap. 5-6 | Adaptador y tabla de tokens |
| 9-12 | Cap. 7-9 | Limitador Redis y scheduler de pool |
| 13-15 | Cap. 10-12 | Caché, cobro y dashboard |
| 16-18 | Cap. 13-15 | Seguridad, carga, simulacros |
| 19-20 | Cap. 16-17 | Gateway mínimo y producción |
| 21-24 | Cap. 18-21 | Deploy, pruebas, informe de selección |
| 25-26 | Cap. 22-27 + apéndices | Casos y plan de cumplimiento |
