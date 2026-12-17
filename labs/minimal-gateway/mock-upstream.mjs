import http from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

export async function createMockUpstream({ port = 0 } = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: 'not_found' }))
    }

    let body = ''
    for await (const chunk of req) body += chunk
    let payload = {}
    try {
      payload = JSON.parse(body)
    } catch {
      // The test only needs a deterministic response; malformed JSON is not the lesson here.
    }

    const mode = req.headers['x-mock-mode']
    if (mode === '429') {
      res.writeHead(429, { 'content-type': 'application/json', 'retry-after': '1' })
      return res.end(JSON.stringify({ error: { type: 'rate_limit' } }))
    }
    if (mode === '500') {
      res.writeHead(500, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ error: { type: 'upstream_error' } }))
    }

    if (payload.stream) {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
      for (const part of ['AI ', 'gateway ', 'works!']) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`)
        await delay(20)
      }
      res.write(`data: ${JSON.stringify({
        choices: [{ delta: {}, finish_reason: 'stop' }],
        usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 },
      })}\n\n`)
      return res.end('data: [DONE]\n\n')
    }

    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({
      id: 'mock-completion',
      choices: [{ message: { role: 'assistant', content: 'AI gateway works!' } }],
      usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 },
    }))
  })

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    server,
    port: server.address().port,
    url: `http://127.0.0.1:${server.address().port}`,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await createMockUpstream({ port: Number(process.env.PORT || 4010) })
  console.log(`[mock-upstream] ${url}`)
}
