---
title: 第 16 章 60 分鐘搭一個最小可用閘道器
seoTitle: "從零搭建一個最小 AI 閘道器"
description: "用一個小型專案串起請求接收、模型轉發和回應傳回，分別驗證普通請求與串流請求。"
---

# 第 16 章 60 分鐘搭一個最小可用閘道器

看了一堆架構圖之後，最容易犯的錯是繼續看更多架構圖。先動手搭一個能跑的：客戶端帶著閘道器令牌進來，閘道器換成上游 Key 發出去，把流式響應原樣吐回來。做到這一步，閘道器的骨架你就摸到了。

先不管計費、號池和後臺。就四件事：收 `POST /v1/chat/completions`；校驗客戶端令牌；轉發到上游；流式透傳響應。

用 Node.js 20+ 就行，原生 `fetch` 支援流式讀：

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

<DemoFrame src="/demos/minimal-gateway.html" title="互動示範 · 第 16 章" height="620px" />

## 跑起來看看

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs

curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" \
  -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

也可以把 OpenAI SDK 的 `baseURL` 改成 `http://localhost:3000/v1`，用閘道器令牌呼叫。

## 這段程式碼已經幫你踩了哪些坑

- 用的是 `upstream.body.getReader()`，不是 `upstream.json()`。後者會等整條響應收完，流式體驗直接沒了。
- 沒有亂設 `Content-Length`，讓 chunked 正常走。
- 客戶端斷開時取消上游讀取，避免人走了錢還在燒。
- 加了 60 秒超時，並通過 `AbortSignal` 把上游請求終止掉。
- 錯誤分成了 401、上游原狀態和 502，而不是一律 500。

它當然還缺很多東西：渠道配置、令牌表、限流、計費、日誌，這些後面會一個個補。但至少你現在有了一個可以擴充套件的骨架。

## 三件小練習

1. 客戶端發 `stream: false` 時，這段程式碼還能正常工作嗎？為什麼？
2. 加一個“請求體最大 1MB”的限制。
3. 把上游 Key 改成從配置檔案讀取，配兩個渠道並隨機選一個。

## 接下來

下一章會把這三個練習背後的東西補成“能上線”的版本：使用者、令牌、號池、計費、後臺、熱載入、外掛和多節點。

## 可執行版本：最小閘道器 + Mock 上游

本章骨架已經整理成 labs/minimal-gateway，不需要真實 Key。跑測試，再做三個改動：把 timeout 調到 5ms、只對 429/5xx 重試一次、增加 healthz。

~~~bash
node labs/minimal-gateway/test.mjs
~~~

提示：先讓測試通過，再動實作；否則你分不清是程式碼壞了還是預期變了。

程式碼：[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
