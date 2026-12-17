---
title: "Capítulo 16: Construye un gateway mínimo en 60 minutos"
seoTitle: "Cómo crear un gateway de IA mínimo en 60 minutos"
description: "Recibe una petición, envíala al modelo y comprueba tanto las respuestas JSON completas como los eventos de streaming."
---

# Capítulo 16: Construye un gateway mínimo en 60 minutos

Después de muchos diagramas, el error más común es leer más diagramas. Primero haz algo que corra: el cliente entra con un token del gateway, el gateway lo cambia por la clave upstream y el stream vuelve tal cual.

Olvida cobro, pools y consola. Cuatro cosas: aceptar `POST /v1/chat/completions`, verificar el token cliente, reenviar upstream y repasar streaming.

Con Node.js 20+ y `fetch` nativo basta:

```js
import http from 'node:http'
const UPSTREAM = process.env.UPSTREAM_BASE_URL
const UPSTREAM_KEY = process.env.UPSTREAM_API_KEY
const CLIENT_KEY = process.env.GATEWAY_API_KEY

http.createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
    res.writeHead(404); return res.end('not found')
  }
  if (req.headers.authorization !== `Bearer ${CLIENT_KEY}`) {
    res.writeHead(401); return res.end('unauthorized')
  }
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const upstream = await fetch(`${UPSTREAM}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${UPSTREAM_KEY}` },
    body: Buffer.concat(chunks),
    signal: AbortSignal.timeout(60_000),
  })
  if (!upstream.ok) {
    res.writeHead(upstream.status, { 'content-type': 'application/json' })
    return res.end(await upstream.text())
  }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
  const reader = upstream.body.getReader()
  req.on('close', () => reader.cancel().catch(() => {}))
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    res.write(Buffer.from(value))
  }
  res.end()
}).listen(3000)
```

<DemoFrame src="/demos/minimal-gateway.html" title="Demo interactiva · Capítulo 16" height="620px" />

## Pruébalo

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

También funciona cambiando `baseURL` del SDK de OpenAI a `http://localhost:3000/v1`.

## Trampas que ya evita

Usa `upstream.body.getReader()` en vez de `upstream.json()` (que espera todo y mata el streaming). No pone `Content-Length` erróneo. Cancela la lectura upstream al desconectar el cliente. Añade timeout de 60s con `AbortSignal`. Separa 401, estado upstream y 502.

Faltan canales, tabla de tokens, límites, cobro y logs, pero ya tienes un esqueleto para crecer.

## Tres ejercicios

1. ¿Funciona si el cliente manda `stream: false`? ¿Por qué?
2. Añade límite de 1MB al cuerpo.
3. Mueve la clave upstream a un archivo con dos canales y elige uno al azar.

El siguiente capítulo convierte esto en algo publicable.

## Versión ejecutable: gateway mínimo + upstream mock

El esqueleto del capítulo está en labs/minimal-gateway; no necesitas una clave real. Ejecuta las pruebas y haz tres cambios: timeout de 5 ms, un reintento solo para 429/5xx y healthz.

~~~bash
node labs/minimal-gateway/test.mjs
~~~

Consejo: deja las pruebas en verde antes de tocar la implementación, o no sabrás si cambió el código o la expectativa.

Código:[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
