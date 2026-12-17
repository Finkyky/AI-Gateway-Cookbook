---
title: "Capítulo 2: Fundamentos da API de modelos"
seoTitle: "API de LLM: mensagens, tokens e streaming"
description: "Leia uma requisição e sua resposta para entender a janela de contexto, o consumo de tokens e a entrega do texto em partes."
---

# Capítulo 2: Fundamentos da API de modelos

Esqueça o gateway por um minuto. Abra o terminal e envie a requisição mais comum do mundo:

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [{"role":"user","content":"Explique em uma frase o que é um gateway de IA"}],
    "stream": true
  }'
```

Por trás dessa linha existe uma cadeia inteira: a requisição chega ao provedor, que valida chave, saldo e limites, e entra na fila de inferência. O modelo emite tokens um a um por uma conexão longa. No fim você recebe números: quantos tokens de entrada e saída foram usados.

Quase tudo que um gateway toca vive nesse caminho: **quais requisições entram, para qual upstream vão, como o stream é repassado, quanto foi usado e quanto custou.**

## Duas formas de resposta

Sem `stream: true`, normalmente volta um JSON com `choices` e `usage` (`prompt_tokens`, `completion_tokens`, `total_tokens`).

Com streaming chegam eventos SSE:

```text
data: {"choices":[{"delta":{"content":"Um"}}]}
data: {"choices":[{"delta":{"content":" gateway"}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

Detalhes que atormentam na implementação: eventos são separados por linha em branco; pacotes de rede não coincidem com eventos, então um evento pode ser dividido ao meio; `usage` costuma chegar no fim; o término pode ser `[DONE]` ou só fechar a conexão. Realtime e voz usam WebSocket, com upgrade e duração de sessão.

## Token não é caractere

Token é a menor unidade do modelo e cada tokenizador muda. Em inglês, cerca de 4 caracteres por token; em chinês, um caractere pode valer de 0,6 a 1,5 token; código e símbolos raros gastam mais.

Há ainda vários tipos com preços diferentes:

| Tipo | O que é | Como é cobrado |
|---|---|---|
| Entrada | Prompt e contexto | Preço de entrada |
| Saída | Conteúdo gerado | Várias vezes a entrada |
| Leitura de cache | Parte servida pelo cache do provedor | Com desconto |
| Escrita de cache | Parte gravada no cache | Alguns provedores cobram |
| Raciocínio | Pensamento interno de modelos de raciocínio | Como saída ou separado |
| Imagem/áudio | Entrada multimodal | Por resolução, duração ou tokens |

A janela de contexto é o máximo de tokens por chamada. Passou disso, é cortado ou dá erro; o gateway precisa saber antes de repassar.

## Quatro protocolos parecidos, mas diferentes

| Protocolo | Rota | Conversa | System prompt | Streaming |
|---|---|---|---|---|
| OpenAI Chat | `/v1/chat/completions` | `messages` | papel `system` em `messages` | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | `system` no topo | `stream: true` |
| Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | rota; SSE com `alt=sse` |

Até o limite de saída tem nomes diferentes: `max_tokens`, `max_output_tokens` ou `maxOutputTokens`. Ferramentas e multimodal também mudam. “Tradução de protocolo” é alinhar esses campos quase iguais.

A demo permite editar o prompt e ver a mesma frase nos quatro protocolos.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: uma frase, vários protocolos" height="640px" />

## Chamadas de ferramenta não terminam em uma rodada

O modelo não consulta o clima nem lê um banco sozinho. É um laço: você entrega a lista de ferramentas; o modelo devolve uma chamada em vez do texto final; seu programa executa e devolve o resultado; o modelo continua, pode chamar mais ferramentas até responder.

```json
{"role":"assistant","content":null,"tool_calls":[{"id":"call_1","type":"function","function":{"name":"get_weather","arguments":"{\"city\":\"São Paulo\"}"}}]}
```

Aqui o gateway sofre: em streaming, nome e argumentos chegam em fragmentos que precisam ser unidos entre eventos; e a tradução não pode perder `tool_calls`. Imagem e áudio têm o mesmo problema.

## Erros comuns de iniciante

- **Token não é caractere.** Não cobre com `len(text)`; use tokenizer ou o `usage` do upstream.
- **Streaming também falha no meio.** HTTP 200 não garante que o stream termina.
- **`usage` não chega primeiro.** Costuma vir no fim, por isso se reserva e liquida depois.
- **Mesmo nome de modelo não é o mesmo modelo.** Pode variar por provedor.
- **Chamada de ferramenta é multi-turno.** É preciso preservar contexto e campos.
- **Nem todo erro pode ser repetido.** Retentar pode duplicar cobrança ou geração.

## Exercícios

1. Remova `stream` do curl e adicione `max_tokens`.
2. Escreva o corpo de “system + uma frase do usuário” nos quatro protocolos.
3. Pense em como o parser deve tratar um evento SSE partido no meio de `data:`.

::: details Uma camada a mais: parsing e limites da tradução

O parser SSE é uma máquina de estados: lê chunks, separa eventos por linha e mantém buffer entre chunks. `split('\n\n')` não resolve. No fim, some `usage` por evento, diferencie incrementos de totais e preveja estimativa quando faltar.

A tradução entre protocolos não é sem perdas. `previous_response_id`, itens de raciocínio, `cache_control` do Anthropic ou `safetySettings` do Gemini não mapeiam 1:1. Adaptadores precisam de uma matriz: repassar, traduzir, degradar ou retornar erro. Se o cliente desconectar, cancele o upstream, embora alguns cobrem de qualquer forma.
:::
