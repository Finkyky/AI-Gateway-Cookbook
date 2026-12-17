---
title: "Capítulo 20: Guía para leer código fuente"
seoTitle: "Cómo leer el código de un gateway de IA abierto"
description: "Sigue una petición por los módulos de enrutamiento, adaptación y facturación y compara sus funciones entre proyectos."
---

# Capítulo 20: Guía para leer código fuente

La primera vez que abres New API o LiteLLM, miles de archivos te abruman y quieres cerrar.

No leas desde el archivo más antiguo. Ejecuta, envía una petición y mira logs. Sigue desde la ruta HTTP por middleware, controlador y servicio hasta el adaptador upstream. Luego abre las tablas: canales, claves, tokens, logs. Por último fuerza un 429 o saldo insuficiente y observa el estado. Con cuatro pasos, la mitad resulta familiar.

<DemoFrame src="/demos/source-map.html" title="Demo interactiva · Capítulo 20" height="620px" />

## One API: muestra mínima

Go en un binario con frontend embebido; módulos pequeños: `router/`, `controller/`, `middleware/`, `model/`, `relay/`. Canal, token, multiplicadores y retry. Sus releases pararon en v0.6.10; para la evolución mira New API.

## New API: relay y cobro completos

Backend Go + Gin, frontend React 19. Mira `middleware/distributor.go` (despacho, token/modelo/grupo), `service/channel_select.go` y `model/channel_cache.go` / `channel_constraint.go` (selección, prioridad, peso, múltiples claves, afinidad, filtros), `relay/` y `relaykit/` (cuatro protocolos), `service/billing_session.go` / `tiered_settle.go` / `pkg/billingexpr` (reserva, liquidación, escalonado), `plugins/tasks/` (tareas JS), `service/channel_affinity.go`.

La capa de datos usa la tabla Ability para indexar `(group, model)` a canales con caché en memoria. Deploy con SQLite/MySQL/PostgreSQL + Redis + ClickHouse opcional.

## Sub2API: pool de cuentas y concurrencia

Go + Gin + Ent, Vue 3, PostgreSQL 15+, Redis 7+, LGPL-3.0. Mira `backend/internal/{config,model,service,handler,gateway}`. `gateway/` reenvía y elige cuenta; `service/` tiene auth, caché de cobro, scheduling, concurrencia, OAuth y uso. El scheduling usa sesiones pegajosas y carga; `ConcurrencyService` maneja slots por usuario y cuenta. Soporta Claude, OpenAI, Gemini, Antigravity y Grok con cuentas OAuth y API key. También tiene `RunModeStandard` (con cobro) y `RunModeSimple` (interno).

Excelente para estudiar pools, sticky sessions y slots. Su README es para aprendizaje técnico y advierte del riesgo de ToS upstream.

## Rainway AI Gateway: plano de control y datos separados

| Componente | Rol |
|---|---|
| AI Gateway API | Plano de control: políticas/config, almacenamiento, distribución, Dashboard |
| BFE | Plano de datos: reenvío y control de acceso |
| Conf Agent | Obtiene config y dispara hot reload |
| EPP | Scheduler (llm-d-router) para selección multiclúster |
| Log Reader | Lleva logs de BFE a Kafka |
| Observabilidad | Kafka + Doris + Grafana (perfil Compose opcional) |

Flujo: Dashboard → API de control → Conf Agent → hot reload de BFE. Routing ponderado de claves, precio/RMB quota y fallback.

## Otros, deprisa

**LiteLLM**: proxy Python; entrada → router elige deployment del grupo → adaptador. Bueno para cobertura y `config.yaml`; mide tú la concurrencia.

**Bifrost**: Go, baja latencia y MCP; mira adaptadores, fallback, MCP gateway y usage stream.

**APISIX AI**: plugins Lua; mira `ai-proxy`, `ai-proxy-multi` y cómo se cuelgan límites y moderación en rutas. **Higress**: Envoy + Istio, plugins Wasm y routing nativo en K8s.

**VoAPI**: Go + MySQL/Redis; motor JS, RPM/TPM, circuit breaker, proxy, partición de logs y operación.

## Comparación

| Proyecto | Lenguaje | Arquitectura | Scheduling/pool | Cobro | Protocolos/plugins |
|---|---|---|---|---|---|
| One API | Go | Binario único | Grupos, retry | Ratios, canje | Compatible OpenAI |
| New API | Go+React | Gin + RelayKit | Prioridad, peso, afinidad, multi-clave | Planes, escalonado, caché | Cuatro protocolos |
| Sub2API | Go+Vue | Gin + Ent | Pool de cuentas, sticky, slots | Tokens, pagos | Claude/OpenAI/Gemini/Grok |
| Rainway | Go+BFE | Control/datos | EPP multiclúster, pesos | Precio, RMB quota | Multiproveedor |
| LiteLLM | Python | Proxy + SDK | Routing, fallback | Presupuesto, spend | 100+ proveedores |
| VoAPI | Go | Monolito + ops | RPM/TPM, breaker | Multimoneda, escalonado | Motor de reglas |

## Para pensar

1. En New API, tras un 429, ¿qué archivos y estados se tocan?
2. ¿En qué se parecen la sesión pegajosa de Sub2API y la afinidad de New API?
3. ¿Qué problema resuelve la separación de Rainway?
