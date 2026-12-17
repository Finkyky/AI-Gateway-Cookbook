---
title: 第 16 章 60 分で作る最小構成ゲートウェイ
seoTitle: "60 分で作る最小構成の AI ゲートウェイ"
description: "小さな実装でリクエストの受信、モデルへの転送、通常応答とストリーミングの違いを確認します。"
---

# 第 16 章 60 分で作る最小構成ゲートウェイ

アーキテクチャ図を読み終えたあと、一番やりがちな失敗はもっと図を読むことだ。まず動くものを作る。クライアントがゲートウェイトークンで来て、ゲートウェイが上流キーに差し替えて送り、ストリーミングをそのまま返す。ここまで来れば骨格は掴めている。

課金、キープール、管理画面は後回し。やることは 4 つ：`POST /v1/chat/completions` を受ける、クライアントトークンを検証する、上流へ転送する、レスポンスをストリーミング中継する。

Node.js 20+ のネイティブ `fetch` で書ける。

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

<DemoFrame src="/demos/minimal-gateway.html" title="インタラクティブデモ · 第 16 章" height="620px" />

## 動かしてみる

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

OpenAI SDK の `baseURL` を `http://localhost:3000/v1` にしても呼べる。

## このコードが既に避けている落とし穴

`upstream.body.getReader()` を使い、`upstream.json()` で全体を待たない。余計な `Content-Length` を設定せず chunked に任せる。クライアント切断で上流読み取りをキャンセルする。60 秒のタイムアウトと `AbortSignal` を付ける。401、上流ステータス、502 を分ける。

まだチャネル設定、トークン表、レート制限、課金、ログが足りないが、拡張できる骨格はできた。

## 小さな練習

1. クライアントが `stream: false` を送ったときも動くか。なぜか。
2. リクエスト本文 1MB 上限を追加しよう。
3. 上流キーを設定ファイルに移し、2 チャネルからランダムに選ぶ。

次章でこれらを「リリースできる」形に育てる。

## 実行できる版：最小ゲートウェイ + Mock 上流

本章の骨格は labs/minimal-gateway にあります。実 Key は不要。テストを実行し、timeout を 5ms、429/5xx のみ 1 回リトライ、healthz 追加の 3 つを変更します。

~~~bash
node labs/minimal-gateway/test.mjs
~~~

ヒント：まずテストを緑にしてから実装を変える。そうしないとコードと期待値のどちらが悪いか分からない。

コード：[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
