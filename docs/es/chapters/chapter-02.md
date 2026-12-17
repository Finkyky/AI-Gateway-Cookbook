---
title: "Capítulo 2: Bases de la API de modelos"
seoTitle: "API de modelos de lenguaje: mensajes, tokens y streaming"
description: "Lee una petición y su respuesta para entender el contexto, el consumo de tokens y la entrega de texto por partes."
---

# Capítulo 2: Bases de la API de modelos

Olvida el gateway un momento. Abre una terminal y envía la petición más normal del mundo:

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [{"role":"user","content":"Explica en una frase qué es un gateway de IA"}],
    "stream": true
  }'
```

Detrás de esa línea hay una cadena entera: la petición llega al proveedor, que valida la clave, el saldo y los límites, y la encola para inferencia. El modelo emite tokens uno a uno por una conexión larga. Al final recibes cifras: cuántos tokens de entrada y salida se usaron.

Casi todo lo que toca un gateway vive en este camino: **qué peticiones entran, a qué upstream van, cómo se reenvía el stream, cuánto se usó y cuánto costó.**

## Dos formas de respuesta

Sin `stream: true` suele volver un JSON con `choices` y `usage` (`prompt_tokens`, `completion_tokens`, `total_tokens`).

Con streaming llegan eventos SSE:

```text
data: {"choices":[{"delta":{"content":"Un"}}]}
data: {"choices":[{"delta":{"content":" gateway"}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

Detalles que atormentan al implementar: los eventos se separan por líneas en blanco; los paquetes de red no coinciden con los eventos, así que un evento puede partirse en dos; `usage` suele llegar al final; el cierre puede ser `[DONE]` o simplemente cerrar la conexión. Realtime y voz usan WebSocket, con upgrade y duración de sesión.

## Un token no es un carácter

El token es la unidad mínima del modelo y cada tokenizador cambia. En inglés, unos 4 caracteres por token; en chino, un carácter puede ser entre 0,6 y 1,5 tokens; el código y los símbolos raros gastan más.

Además hay varios tipos con precios distintos:

| Tipo | Qué es | Cómo se cobra |
|---|---|---|
| Entrada | Prompt y contexto | Precio de entrada |
| Salida | Contenido generado | Varias veces la entrada |
| Lectura de caché | Parte servida desde la caché del proveedor | Con descuento |
| Escritura de caché | Parte escrita en caché | Algunos proveedores cobran |
| Razonamiento | Pensamiento interno de modelos de razonamiento | Como salida o aparte |
| Imagen/audio | Entrada multimodal | Por resolución, duración o tokens |

La ventana de contexto es el máximo de tokens por llamada. Si la superas, se recorta o da error; el gateway debe saberlo antes de reenviar.

## Cuatro protocolos parecidos pero distintos

| Protocolo | Ruta | Conversación | System prompt | Streaming |
|---|---|---|---|---|
| OpenAI Chat | `/v1/chat/completions` | `messages` | rol `system` en `messages` | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | `system` nivel superior | `stream: true` |
| Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | ruta; SSE con `alt=sse` |

Hasta el límite de salida se llama `max_tokens`, `max_output_tokens` o `maxOutputTokens`. Las herramientas y lo multimodal también cambian. La «traducción de protocolo» es alinear estos campos casi iguales.

La demo deja cambiar el prompt y ver la misma frase en los cuatro protocolos.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: una frase, varios protocolos" height="640px" />

## Las llamadas a herramientas no terminan en una vuelta

El modelo no consulta el clima ni lee una base de datos solo. Es un bucle: das la lista de herramientas; el modelo devuelve una llamada en vez de texto final; tu programa ejecuta y devuelve el resultado; el modelo sigue pensando, quizá llame otra herramienta y al final responde.

```json
{"role":"assistant","content":null,"tool_calls":[{"id":"call_1","type":"function","function":{"name":"get_weather","arguments":"{\"city\":\"Madrid\"}"}}]}
```

Aquí el gateway sufre: en streaming, el nombre y los argumentos llegan en fragmentos que hay que unir entre eventos; y al traducir no se puede perder `tool_calls`. Imagen y audio tienen el mismo problema.

## Errores típicos de principiante

- **Token no es carácter.** No cobres con `len(text)`; usa un tokenizador o el `usage` del upstream.
- **El streaming también falla a mitad.** HTTP 200 no garantiza que el stream termine.
- **`usage` no llega primero.** Suele venir al final, por eso se reserva y se liquida.
- **Mismo nombre de modelo no significa mismo modelo.** Puede variar por proveedor.
- **La llamada a herramientas es multiturno.** Hay que preservar contexto y campos.
- **No todo error se reintenta.** Reintentar puede duplicar cobro o generación.

## Ejercicios

1. Quita `stream` del curl y agrega `max_tokens`.
2. Escribe el cuerpo de «system + una frase de usuario» en los cuatro protocolos.
3. Piensa cómo debe tratar un parser un evento SSE partido en medio de `data:`.

::: details Una capa más: parsing y límites de la traducción

El parser SSE se escribe como máquina de estados: lee chunks, separa eventos por líneas, mantiene buffer entre chunks. `split('\n\n')` no basta. Al terminar, suma `usage` por evento, distingue incrementos de totales y prevé estimación si falta.

La traducción entre protocolos no es sin pérdida. `previous_response_id`, elementos de razonamiento, `cache_control` de Anthropic o `safetySettings` de Gemini no mapean 1:1. Los adaptadores necesitan una matriz: pasar, traducir, degradar o devolver error. Al desconectarse el cliente, cancela el upstream, aunque algunos cobran igual.
:::
