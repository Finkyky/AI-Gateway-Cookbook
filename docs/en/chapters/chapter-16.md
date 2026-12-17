---
title: "Chapter 16: Build a Minimal Gateway in 60 Minutes"
seoTitle: "Build a minimal AI gateway in 60 minutes"
description: "Follow a small gateway from request handling to model forwarding. Check both complete JSON responses and streamed events."
---

# Chapter 16: Build a Minimal Gateway in 60 Minutes

After reading a pile of architecture diagrams, the easiest mistake is to read more architecture diagrams. Build something that runs first: a client arrives with a gateway token, the gateway swaps in the upstream key, and the stream comes straight back. Once that works, you have touched the skeleton.

Forget billing, key pools, and dashboards for now. Four things only: accept `POST /v1/chat/completions`; verify the client token; forward upstream; stream the response back.

Node.js 20+ is enough—native `fetch` supports streaming reads:

```js
// server.mjs
import http from 'node:http'

const UPSTREAM = process.env.UPSTREAM_BASE_URL      // e.g. https://api.openai.com
const UPSTREAM_KEY = process.env.UPSTREAM_API_KEY
const CLIENT_KEY = process.env.GATEWAY_API_KEY
const PORT = Number(process.env.PORT || 3000)

const server = http.createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'not_found' }))
    return
  }

  if (req.headers.authorization !== `Bearer ${CLIENT_KEY}`) {
    res.writeHead(401, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'unauthorized' }))
    return
  }

  try {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = Buffer.concat(chunks).toString('utf8')

    const upstream = await fetch(`${UPSTREAM}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${UPSTREAM_KEY}`,
      },
      body,
      signal: AbortSignal.timeout(60_000),
    })

    if (!upstream.ok) {
      res.writeHead(upstream.status, { 'content-type': 'application/json' })
      res.end(await upstream.text())
      return
    }

    res.writeHead(200, {
      'content-type': upstream.headers.get('content-type') || 'text/event-stream',
      'cache-control': 'no-cache',
    })

    const reader = upstream.body.getReader()
    req.on('close', () => reader.cancel().catch(() => {}))
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))
    }
    res.end()
  } catch (err) {
    res.writeHead(502, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'upstream_error', message: String(err) }))
  }
})

server.listen(PORT, () => console.log(`gateway listening on :${PORT}`))
```

<DemoFrame src="/demos/minimal-gateway.html" title="Interactive demo · Chapter 16" height="620px" />

## Run it

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs

curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" \
  -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

Or set the OpenAI SDK `baseURL` to `http://localhost:3000/v1` and use the gateway token.

## Pitfalls this code already avoids

- It uses `upstream.body.getReader()`, not `upstream.json()`, which waits for the full response and kills streaming.
- It does not set a wrong `Content-Length`; chunked transfer works.
- It cancels the upstream read when the client disconnects, so money does not keep burning after they leave.
- It adds a 60-second timeout and aborts the upstream request through `AbortSignal`.
- Errors are split into 401, the upstream's own status, and 502 instead of a blanket 500.

Plenty is still missing: channel config, token tables, rate limits, billing, logs. But you now have a skeleton to extend.

## Three small exercises

1. Does the code work when the client sends `stream: false`? Why?
2. Add a “max request body 1MB” limit.
3. Move the upstream key into a config file with two channels and pick one randomly.

## Next

The next chapter grows these exercises into something shippable: users, tokens, key pools, billing, admin, hot reload, plugins, and multiple nodes.

## Runnable version: minimal gateway + mock upstream

The chapter skeleton is packaged in labs/minimal-gateway; no real key is needed. Run the tests, then make three changes: set timeout to 5ms, retry once only on 429/5xx, and add healthz.

~~~bash
node labs/minimal-gateway/test.mjs
~~~

Tip: get the tests green first, then change the implementation, or you will not know whether the code or the expectation changed.

Code:[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
