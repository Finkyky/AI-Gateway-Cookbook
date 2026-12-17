---
title: "Capítulo 4: Glosario y mapa del ecosistema"
seoTitle: "Glosario de gateways de IA y mapa de proyectos"
description: "Distingue modelo, canal y proveedor. Compara lo que asumes al operar un proxy con lo que ofrece un servicio gestionado."
---

# Capítulo 4: Glosario y mapa del ecosistema

Al abrir el README de un gateway aparecen de golpe channel, key, ability, token, quota, fallback, affinity. Conoces cada palabra, pero juntas no significan nada.

| Término | Explicación |
|---|---|
| Provider | Empresa que ofrece API de modelos: OpenAI, Anthropic, Gemini, DeepSeek… |
| Channel | Una configuración upstream dentro del gateway: URL, auth, modelos, grupo, peso |
| Upstream Key | Credencial del proveedor: API key u cuenta OAuth |
| Key Pool | Conjunto de claves/cuentas con estado, límites, baja y recuperación |
| Model Alias | Nombre público mapeado a modelos reales de distintos proveedores |
| Ability | Mapeo `(grupo, modelo)` → canal |
| Client Token | Clave virtual que emite el gateway a quien llama (`sk-…`) |
| Quota | Cupo en dinero, tokens o número de peticiones |
| RPM / TPM | Peticiones por minuto / tokens por minuto |
| Fallback | Cambio automático a un canal o modelo de respaldo |
| Affinity | Fijar un usuario o sesión al mismo canal/clave (sesión pegajosa) |
| MCP | Protocolo para que el modelo use herramientas y datos externos |

<DemoFrame src="/demos/ecosystem-map.html" title="Demo interactiva · Capítulo 4" height="620px" />

## Los proyectos se dividen en varias familias

**1. Proxies multiproveedor.** Un API para muchos modelos: LiteLLM (Python, claves virtuales, presupuesto, costes), Bifrost (Go, baja latencia, MCP), Portkey Gateway (TypeScript). Para equipos que quieren recuperar el control.

**2. Nacidos de gateways API.** Apache APISIX, Kong, Higress y Agent Router (antes Envoy AI Gateway). Ya tenían gobierno de tráfico; la IA llegó como plugins. Ideales si ya los usas.

**3. Gateways de tráfico empresarial.** AISIX (Rust, routing/caché semántica, guardrails, MCP) y Rainway AI Gateway (sobre BFE, plano de control/datos separados, EPP para multiclúster, Log Reader a Kafka). Piensan en operación a gran escala, no solo reenvío.

**4. Plataformas chinas de relay y pool de claves.**

- **One API**: relay clásico en Go, MIT; canales, tokens, códigos de canje, multiplicadores por grupo. Versión detenida en v0.6.10; útil como línea base.
- **New API**: evolución de One API con Go + Gin + React 19; RelayKit para cuatro protocolos, prioridad/peso de canales, pools de claves, afinidad, tarifas y facturación, ClickHouse. Licencia AGPLv3 con atribución.
- **Sub2API**: Go + Gin + Ent, Vue 3, PostgreSQL, Redis; convierte cuentas de suscripción de Claude/OpenAI/Gemini/Grok en API. Pools de cuentas, sesiones pegajosas y concurrencia por usuario/cuenta. Su README advierte del riesgo de violar términos del proveedor.
- **VoAPI**: Go + MySQL/Redis; motor de reglas JS, multimoneda, RPM/TPM por canal/clave, circuit breaker, partición de logs.
- **Rainway**: Rainway AI Gateway; Go + BFE, control/datos separados, precio/RMB quota, routing ponderado de claves y fallback.

Estos cinco son el eje del libro: One API el mínimo, New API el relay completo, Sub2API el pool de cuentas, Rainway la arquitectura y VoAPI la operación.

**5. SaaS y routers.** Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Requesty, TrueFoundry. Cómodos, pero el tráfico pasa por otra red.

## Notas de 2026

Portkey fue adquirido por Palo Alto Networks; Helicone entró en modo mantenimiento tras Mintlify; TensorZero cesó; archgw pasó a llamarse Plano tras DigitalOcean; se reportó la compra de OpenRouter por Stripe. No elijas solo por estrellas: revisa licencia, mantenimiento y financiación.

## Cómo leer un repositorio

No leas desde el archivo más antiguo. Ejecuta Docker Compose, envía una petición y mira los logs. Sigue la cadena desde la ruta HTTP por middleware, controlador, servicio y adaptador upstream. Mira las tablas: canales, claves, tokens, logs. Por último fuerza un 429 o saldo insuficiente y observa los cambios de estado.

## Para pensar

1. ¿Puedes explicar channel, key y ability a alguien nuevo sin trabarte?
2. ¿Cuál es la mayor diferencia entre New API, Sub2API y Rainway?
3. Si solo pudieras leer el código de uno, ¿cuál elegirías y qué aprenderías?
