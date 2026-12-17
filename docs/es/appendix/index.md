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

- **Cap. 3**: Separa configuración y tráfico. Reutiliza una copia válida, pero pausa el tráfico de pago si no puedes validar el presupuesto.
- **Cap. 4**: El canal identifica el destino, la clave autoriza y las capacidades describen las tareas admitidas.
- **Cap. 7**: Solo con entrada, 100 000 ÷ 20 000 = 5. La sexta petición supera TPM antes de 60 RPM.
- **Cap. 8**: Los pesos 3:1 dan probabilidades del 75 % y 25 %, no cuotas por cada cuatro llamadas.
- **Cap. 10**: La temperatura altera el muestreo. Compara inquilino, versión y parámetros antes de evaluar similitud.
- **Cap. 12**: Compara P99, primer token y espera por canal en el mismo intervalo. Rastrea una petición lenta por ID.
- **Cap. 14**: Autoriza herramientas por separado. Registra solicitante, herramienta, resumen de argumentos, revisor, hora y resultado.
- **Cap. 15**: Separa los límites de conexión, primer token, inactividad y total. Simula inicio lento y bloques irregulares.
- **Cap. 16**: También se puede reenviar JSON por bytes. Detén la lectura con 413 al superar 1 MiB.
- **Cap. 17**: Comprueba la versión y el resumen cargados en cada nodo. Recibir un aviso no garantiza la activación.
- **Cap. 18**: El búfer retrasa el primer bloque. Añade columnas, migra y cambia lecturas y escrituras antes de retirar las antiguas.
- **Cap. 19**: Prueba caracteres y líneas partidos, datos multilínea, latidos y ausencia de evento final. Un corte no es éxito.
- **Cap. 20**: Sigue entrada, controlador, adaptador y medición. Separa la publicación de configuración del tráfico.
- **Cap. 21**: Filtra requisitos obligatorios antes de ponderar coste, operación y control. Varía los pesos y compara posiciones.
- **Cap. 22**: Cruza tamaño de entrada, modo de respuesta y concurrencia. Registra rendimiento, P99 y errores por celda.
- **Cap. 23**: Deduplica pedidos y eventos de pago por separado. Vincula reembolsos al pedido y evita abonos dobles.
- **Cap. 24**: Coste mensual inicial: 100 000 × (0,003 × 0,85 + 0,0032) = 575 USD. Alinea zona horaria, precios y categorías de consumo.
- **Cap. 27**: Convierte una previsión en hipótesis. Anota versión, muestra, coste y latencia; repite el próximo trimestre.

## Apéndice H Entorno

Ejecuta los seis laboratorios desde la raíz del repositorio con Node.js 22. No requieren clave de modelo. El capítulo 16 usa un servidor simulado.

```bash
npm run test:labs
```

- [Cap. 5 · protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter) · `node labs/protocol-adapter/test.mjs`
- [Cap. 7 · rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit) · `node labs/rate-limit/test.mjs`
- [Cap. 8 · model-routing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) · `node labs/model-routing/test.mjs`
- [Cap. 9 · key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool) · `node labs/key-pool/test.mjs`
- [Cap. 11 · billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing) · `node labs/billing/test.mjs`
- [Cap. 16 · minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway) · `node labs/minimal-gateway/test.mjs`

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
