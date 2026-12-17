import http from 'node:http'
import { pathToFileURL } from 'node:url'

const DEFAULT_KEY = 'sk-gw-demo'
const UPSTREAM_KEY = 'sk-upstream-demo'

export async function createGateway({
  port = 0,
  upstreamUrl = 'http://127.0.0.1:4010',
  clientKey = DEFAULT_KEY,
  upstreamKey = UPSTREAM_KEY,
  timeoutMs = 10_000,
  maxBodyBytes = 1024 * 1024,
} = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: { type: 'not_found' } }))
    }

    if (req.headers.authorization !== `Bearer ${clientKey}`) {
      res.writeHead(401, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: { type: 'unauthorized' } }))
    }

    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > maxBodyBytes) {
        res.writeHead(413, { 'content-type': 'application/json' })
        return res.end(JSON.stringify({ error: { type: 'request_too_large' } }))
      }
      chunks.push(chunk)
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let upstream
    try {
      upstream = await fetch(`${upstreamUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${upstreamKey}`,
          ...(req.headers['x-mock-mode'] ? { 'x-mock-mode': req.headers['x-mock-mode'] } : {}),
        },
        body: Buffer.concat(chunks),
        signal: controller.signal,
      })
    } catch (error) {
      clearTimeout(timer)
      if (res.writableEnded) return
      res.writeHead(504, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: { type: 'gateway_timeout' } }))
    }

    if (!upstream.ok) {
      clearTimeout(timer)
      res.writeHead(upstream.status, {
        'content-type': upstream.headers.get('content-type') || 'application/json',
      })
      return res.end(await upstream.text())
    }

    res.writeHead(200, {
      'content-type': upstream.headers.get('content-type') || 'application/json',
      'cache-control': 'no-cache',
    })

    if (!upstream.body) {
      clearTimeout(timer)
      return res.end()
    }

    const reader = upstream.body.getReader()
    res.on('close', () => {
      if (!res.writableEnded) {
        reader.cancel().catch(() => {})
        controller.abort()
      }
    })

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        res.write(Buffer.from(value))
      }
      res.end()
    } catch {
      if (!res.writableEnded) res.end()
    } finally {
      clearTimeout(timer)
    }
  })

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    server,
    port: server.address().port,
    url: `http://127.0.0.1:${server.address().port}`,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gateway = await createGateway({
    port: Number(process.env.PORT || 4011),
    upstreamUrl: process.env.UPSTREAM_URL || 'http://127.0.0.1:4010',
  })
  console.log(`[minimal-gateway] ${gateway.url}`)
  console.log(`[minimal-gateway] client key: ${DEFAULT_KEY}, upstream key: ${UPSTREAM_KEY}`)
}
