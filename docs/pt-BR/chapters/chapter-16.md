---
title: "Capítulo 16: Construa um gateway mínimo em 60 minutos"
seoTitle: "Como criar um gateway de IA mínimo em 60 minutos"
description: "Receba uma requisição, encaminhe ao modelo e confira o retorno em JSON completo e em eventos de streaming."
---

# Capítulo 16: Construa um gateway mínimo em 60 minutos

Depois de muitos diagramas, o erro mais comum é ler mais diagramas. Primeiro faça algo que rode: o cliente entra com um token do gateway, o gateway troca pela chave upstream e o stream volta igual.

Esqueça cobrança, pools e console. Quatro coisas: aceitar `POST /v1/chat/completions`, verificar o token cliente, repassar upstream e repassar o streaming.

Com Node.js 20+ e `fetch` nativo basta:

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

<DemoFrame src="/demos/minimal-gateway.html" title="Demo interativa · Capítulo 16" height="620px" />

## Teste

```bash
export GATEWAY_API_KEY=sk-gw-demo
node server.mjs
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer sk-gw-demo" -H "Content-Type: application/json" \
  -d '{"model":"your-model","messages":[{"role":"user","content":"hi"}],"stream":true}'
```

Também funciona mudando o `baseURL` do SDK da OpenAI para `http://localhost:3000/v1`.

## Armadilhas que já evita

Usa `upstream.body.getReader()` em vez de `upstream.json()` (que espera tudo e mata o streaming). Não seta `Content-Length` errado. Cancela a leitura upstream ao desconectar o cliente. Adiciona timeout de 60s com `AbortSignal`. Separa 401, status do upstream e 502.

Faltam canais, tabela de tokens, limites, cobrança e logs, mas você já tem um esqueleto para crescer.

## Três exercícios

1. Funciona se o cliente mandar `stream: false`? Por quê?
2. Adicione limite de 1MB no corpo.
3. Mova a chave upstream para um arquivo com dois canais e escolha um aleatoriamente.

O próximo capítulo transforma isso em algo publicável.

## Versão executável: gateway mínimo + upstream mock

O esqueleto do capítulo está em labs/minimal-gateway; nenhuma chave real é necessária. Rode os testes e faça três mudanças: timeout de 5 ms, um retry só para 429/5xx e healthz.

~~~bash
node labs/minimal-gateway/test.mjs
~~~

Dica: deixe os testes verdes antes de mudar a implementação, ou não saberá se mudou o código ou a expectativa.

Código:[labs/minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway)
