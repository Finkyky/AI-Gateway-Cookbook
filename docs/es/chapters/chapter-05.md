---
title: "Capítulo 5: Acceso unificado y traducción de protocolos"
seoTitle: "Cómo adaptar las API de OpenAI, Anthropic y Gemini"
description: "Compara la representación de mensajes, llamadas a herramientas y eventos de streaming para ver qué se puede perder al convertirlos."
---

# Capítulo 5: Acceso unificado y traducción de protocolos

Seguro ya tuviste esta conversación:

«Cambiemos el modelo de A a B, cuesta la mitad.»
«Vale, lo cambio… espera: los nombres de campo cambian, el system prompt va en otro sitio, los eventos de streaming son distintos y las herramientas tienen otra estructura. Dame dos días.»

Ese es el coste real de las diferencias de protocolo. El gateway las encierra en un solo lugar para que el código de negocio no cambie con cada proveedor.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo interactiva · Capítulo 5" height="620px" />

## Un traductor por proveedor

El gateway define un formato unificado y escribe un adaptador por proveedor:

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

La app entrega el formato unificado; en ejecución se elige el adaptador según el provider del canal y se traduce al formato del upstream. Añadir un proveedor es escribir un adaptador, no buscar entre decenas de `if`.

## Qué se traduce

| Concepto | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| System | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversación | `messages` | `input` | `messages` | `contents[].parts` |
| Salida máx. | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| Herramientas | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

La regla: mapea lo que se puede, degrada y registra lo que no, y devuelve error claro cuando es imposible. Lo peor es borrar en silencio un campo de imagen no soportado y mandar la petición igual.

## El streaming es el trabajo de verdad

Convertir un JSON es fácil; el streaming es difícil. Lees SSE del upstream, separas por líneas y líneas en blanco, manejas un evento partido en dos paquetes, normalizas `text_delta`, `reasoning_delta`, `tool_call_delta`, `usage` y `finish`, y reescribes SSE en el protocolo del cliente.

Dos detalles: los argumentos de herramientas son fragmentos de un string JSON que puede cruzar tres o cuatro eventos y hay que unir antes de parsear. Si el cliente se desconecta, cancela la llamada upstream para no seguir gastando (aunque algunos cobran igual).

## Por qué normalizar errores

Formas de error distintas se unifican a `{ error: { type, code, message, upstream_status } }` y se decide si reintentar:

| Estado | Clase | ¿Reintentar? |
|---|---|---|
| 401 / 403 | Credencial/permiso | Cambiar canal o clave; marcar clave |
| 429 | Límite | Enfriar clave y probar otra |
| 400 / 422 | Petición inválida | Nunca reintentar |
| 404 | Modelo/ruta no existe | Cambiar si al canal le falta el modelo; si no existe, parar |
| 408 / 504 / 5xx | Fallo upstream | Fallback a otro canal |
| Stream cortado | Error de streaming | Cuidado si ya se enviaron bytes |

## Lista para integrar un modelo

¿Soporta streaming? ¿Longitud de contexto y salida máxima? ¿Herramientas, imagen/audio, razonamiento? ¿Devuelve `usage` y tokens de caché? ¿Qué códigos y cabeceras de límite usa? ¿Qué campos traducir, descartar o degradar? ¿Qué pasa con concurrencia y reintentos?

## Para pensar

1. Diseña un `UnifiedRequest` que exprese texto, imagen y llamadas a herramientas.
2. El cliente manda `temperature` y el upstream no lo soporta: ¿error o ignorar? ¿Cuándo cada uno?

::: details Una capa más: la traducción no es magia

Las capacidades no son simétricas: `previous_response_id` o ítems de razonamiento de Responses, `cache_control` de Anthropic, `safetySettings` de Gemini no se mapean 1:1. Mejor una matriz explícita de «pasar, traducir, degradar, error» y tests por regla. En streaming no esperes a tener todo el stream para reescribir: reenvía deltas al instante y acumula `usage` en paralelo, o el TTFT sufre.
:::

## Laboratorio: mapear los cuatro protocolos

El código está en labs/protocol-adapter. Ejecuta las pruebas, añade maxTokens a los cuatro protocolos e implementa una función que normalice la respuesta del upstream a { text, usage }.

~~~bash
node labs/protocol-adapter/test.mjs
~~~

Consejo: cambia primero la prueba y luego la implementación. Ver fallar una prueba enseña más que leer el código.

Código:[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
