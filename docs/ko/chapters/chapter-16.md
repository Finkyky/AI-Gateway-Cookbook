---
title: 제16장 60분 만에 만드는 최소 게이트웨이
seoTitle: "60분 만에 만드는 최소 구성 AI 게이트웨이"
description: "작은 프로젝트로 요청 수신, 모델 전달, 일반 JSON 응답과 스트리밍 응답 처리 과정을 확인합니다."
---

# 제16장 60분 만에 만드는 최소 게이트웨이

아키텍처 그림을 다 보고 나서 가장 흔한 실수는 그림을 더 보는 것이다. 먼저 돌아가는 것을 만들자. 클라이언트가 게이트웨이 토큰으로 들어오면 게이트웨이가 업스트림 키로 바꿔 보내고 스트리밍을 그대로 돌려준다. 여기까지 오면 골격을 잡은 것이다.

과금, 키 풀, 관리 콘솔은 나중에. 네 가지만 한다. `POST /v1/chat/completions` 받기, 클라이언트 토큰 검증, 업스트림 전달, 스트리밍 중계.

Node.js 20+의 네이티브 `fetch`로 충분하다.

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

<DemoFrame src="/demos/minimal-gateway.html" title="인터랙티브 데모 · 제16장" height="620px" />

## 실행해 보기

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

OpenAI SDK의 `baseURL`을 `http://localhost:3000/v1`로 바꿔도 호출된다.

## 이 코드가 이미 피한 함정

`upstream.body.getReader()`를 쓰고 `upstream.json()`으로 전체를 기다리지 않는다. 불필요한 `Content-Length`를 설정하지 않고 chunked에 맡긴다. 클라이언트가 끊으면 업스트림 읽기를 취소한다. 60초 타임아웃과 `AbortSignal`을 붙인다. 401, 업스트림 상태, 502를 구분한다.

채널 설정, 토큰 테이블, 속도 제한, 과금, 로그는 아직 없지만 확장할 골격은 생겼다.

## 작은 연습

1. 클라이언트가 `stream: false`를 보내도 동작하는가? 왜인가?
2. 요청 본문 1MB 상한을 추가해 보자.
3. 업스트림 키를 설정 파일로 옮기고 두 채널 중 무작위로 하나 고르게 해 보자.

다음 장에서 이를 ‘출시 가능한’ 형태로 키워 간다.

## 실행 가능한 버전: 최소 게이트웨이 + Mock 업스트림

이 장의 골격은 labs/minimal-gateway에 있습니다. 실제 Key는 필요 없습니다. 테스트를 실행하고 timeout 5ms, 429/5xx만 한 번 재시도, healthz 추가를 해보세요.

~~~bash
node labs/minimal-gateway/test.mjs
~~~

팁: 먼저 테스트를 통과시킨 뒤 구현을 바꾸세요. 그래야 코드와 기대 중 무엇이 문제인지 알 수 있습니다.

코드：[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
