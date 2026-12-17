import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createMockUpstream } from './mock-upstream.mjs'
import { createGateway } from './server.mjs'

const upstream = await createMockUpstream()
const gateway = await createGateway({ upstreamUrl: upstream.url })

after(async () => {
  await new Promise((resolve) => gateway.server.close(resolve))
  await new Promise((resolve) => upstream.server.close(resolve))
})

const endpoint = `${gateway.url}/v1/chat/completions`
const body = JSON.stringify({
  model: 'mock-model',
  messages: [{ role: 'user', content: 'hi' }],
  stream: false,
})

test('rejects missing or wrong client token', async () => {
  const res = await fetch(endpoint, { method: 'POST', body })
  assert.equal(res.status, 401)
  assert.equal((await res.json()).error.type, 'unauthorized')
})

test('rejects unknown paths', async () => {
  const res = await fetch(`${gateway.url}/v1/models`, {
    method: 'POST',
    headers: { authorization: 'Bearer sk-gw-demo' },
    body,
  })
  assert.equal(res.status, 404)
})

test('proxies a non-streaming response', async () => {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { authorization: 'Bearer sk-gw-demo', 'content-type': 'application/json' },
    body,
  })
  assert.equal(res.status, 200)
  const data = await res.json()
  assert.equal(data.choices[0].message.content, 'AI gateway works!')
  assert.equal(data.usage.total_tokens, 19)
})

test('passes SSE chunks through while streaming', async () => {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { authorization: 'Bearer sk-gw-demo', 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'mock-model', messages: [], stream: true }),
  })
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type'), /text\/event-stream/)
  const text = await res.text()
  assert.match(text, /AI /)
  assert.match(text, /gateway /)
  assert.match(text, /data: \[DONE\]/)
})

test('passes an upstream 429 through to the client', async () => {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: 'Bearer sk-gw-demo',
      'content-type': 'application/json',
      'x-mock-mode': '429',
    },
    body,
  })
  assert.equal(res.status, 429)
})
