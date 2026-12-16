# Demos interativas

Cada demo é uma página HTML/CSS/JS autônoma sem backend. Use aqui mesmo ou abra em outra aba pelo botão no canto superior direito. A interface interna das demos suporta chinês, inglês, chinês tradicional, japonês, coreano, espanhol e português.

## 1. A jornada de uma requisição pelo gateway

Veja autenticação, limites, roteamento, pool de chaves, tradução de protocolo, chamada upstream e logs de cobrança. Troque para “429”, “chave inválida” ou “5xx upstream” para ver retry e troca de rota.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: a jornada de uma requisição pelo gateway" height="720px" />

## 2. Uma frase, vários protocolos

Como o mesmo prompt fica em OpenAI Chat, OpenAI Responses, Anthropic Messages e Gemini. Edite as entradas e o corpo muda ao vivo.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: adaptador de protocolos" height="640px" />

## 3. Escalonador de pool de chaves

Três chaves, várias estratégias e cenários de falha. Clique em “Enviar requisição” e veja round robin, pular chaves em resfriamento, retry e registro de falhas.

<DemoFrame src="/demos/key-pool.html" title="Demo: escalonador de pool de chaves" height="680px" />
