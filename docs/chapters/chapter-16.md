---
title: 第 16 章 60 分钟搭一个最小可用网关
seoTitle: "从零搭建一个最小 AI 网关"
description: "用一个小型项目串起请求接收、模型转发和响应返回，分别验证普通请求与流式请求。"
---

# 第 16 章 60 分钟搭一个最小可用网关

看了一堆架构图之后，最容易犯的错是继续看更多架构图。先动手搭一个能跑的：客户端带着网关令牌进来，网关换成上游 Key 发出去，把流式响应原样吐回来。做到这一步，网关的骨架你就摸到了。

先不管计费、号池和后台。就四件事：收 `POST /v1/chat/completions`；校验客户端令牌；转发到上游；流式透传响应。

用 Node.js 20+ 就行，原生 `fetch` 支持流式读：

```js
// server.mjs
import http from 'node:http'

const UPSTREAM = process.env.UPSTREAM_BASE_URL      // 例如 https://api.openai.com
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

<DemoFrame src="/demos/minimal-gateway.html" title="互动演示 · 第 16 章" height="620px" />

## 跑起来看看

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs

curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" \
  -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

也可以把 OpenAI SDK 的 `baseURL` 改成 `http://localhost:3000/v1`，用网关令牌调用。

## 这段代码已经帮你踩了哪些坑

- 用的是 `upstream.body.getReader()`，不是 `upstream.json()`。后者会等整条响应收完，流式体验直接没了。
- 没有乱设 `Content-Length`，让 chunked 正常走。
- 客户端断开时取消上游读取，避免人走了钱还在烧。
- 加了 60 秒超时，并通过 `AbortSignal` 把上游请求终止掉。
- 错误分成了 401、上游原状态和 502，而不是一律 500。

它当然还缺很多东西：渠道配置、令牌表、限流、计费、日志，这些后面会一个个补。但至少你现在有了一个可以扩展的骨架。

## 三件小练习

1. 客户端发 `stream: false` 时，这段代码还能正常工作吗？为什么？
2. 加一个“请求体最大 1MB”的限制。
3. 把上游 Key 改成从配置文件读取，配两个渠道并随机选一个。

## 接下来

下一章会把这三个练习背后的东西补成“能上线”的版本：用户、令牌、号池、计费、后台、热加载、插件和多节点。

## 可运行版本：最小网关 + Mock 上游

本章骨架已经整理成 labs/minimal-gateway，不需要真实 Key。跑测试，再做三个改动：把 timeout 调到 5ms、只对 429/5xx 重试一次、增加 healthz。

~~~bash
node labs/minimal-gateway/test.mjs
~~~

提示：先让测试通过，再动实现；否则你分不清是代码坏了还是预期变了。

代码：[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
