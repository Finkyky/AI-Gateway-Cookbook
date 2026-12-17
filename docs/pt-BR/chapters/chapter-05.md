---
title: "Capítulo 5: Acesso unificado e tradução de protocolos"
seoTitle: "Como adaptar as APIs da OpenAI, Anthropic e Gemini"
description: "Compare mensagens, chamadas de ferramentas e eventos de streaming para entender o que pode se perder na conversão de formatos."
---

# Capítulo 5: Acesso unificado e tradução de protocolos

Você provavelmente já teve esta conversa:

“Vamos trocar o modelo de A para B, custa metade.”
“Beleza, vou mudar… espera: os nomes dos campos mudam, o system prompt fica em outro lugar, os eventos de streaming são diferentes e as ferramentas têm outra estrutura. Me dá dois dias.”

Esse é o custo real das diferenças de protocolo. O gateway as prende em um único lugar para que o código de negócio não mude a cada provedor.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo interativa · Capítulo 5" height="620px" />

## Um tradutor por provedor

O gateway define um formato unificado e escreve um adaptador por provedor:

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

A aplicação entrega o formato unificado; em tempo de execução escolhe-se o adaptador pelo provider do canal e traduz-se para o formato do upstream. Adicionar um provedor é escrever um adaptador, não procurar entre dezenas de `if`.

## O que se traduz

| Conceito | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| System | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversa | `messages` | `input` | `messages` | `contents[].parts` |
| Saída máx. | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| Ferramentas | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

A regra: mapeie o que dá, degrade e registre o que não dá, e devolva erro claro quando é impossível. O pior é apagar em silêncio um campo de imagem não suportado e mandar a requisição do mesmo jeito.

## O streaming é o trabalho de verdade

Converter JSON é fácil; streaming é difícil. Você lê SSE do upstream, separa por linhas e linhas em branco, trata um evento partido em dois pacotes, normaliza `text_delta`, `reasoning_delta`, `tool_call_delta`, `usage` e `finish`, e reescreve SSE no protocolo do cliente.

Dois detalhes: argumentos de ferramenta são fragmentos de string JSON que podem atravessar três ou quatro eventos e precisam ser unidos antes de parsear. Se o cliente desconectar, cancele a chamada upstream para não continuar gastando (embora alguns cobrem mesmo assim).

## Por que normalizar erros

Formatos diferentes viram `{ error: { type, code, message, upstream_status } }` e decide-se sobre retry:

| Status | Classe | Repetir? |
|---|---|---|
| 401 / 403 | Credencial/permissão | Trocar canal ou chave; marcar chave |
| 429 | Limite | Esfriar chave e tentar outra |
| 400 / 422 | Requisição inválida | Nunca repetir |
| 404 | Modelo/rota não existe | Trocar se o canal não tem o modelo; se não existe, parar |
| 408 / 504 / 5xx | Falha upstream | Fallback para outro canal |
| Stream cortado | Erro de streaming | Cuidado se já enviou bytes |

## Checklist para integrar um modelo

Suporta streaming? Contexto e saída máxima? Ferramentas, imagem/áudio, raciocínio? Devolve `usage` e tokens de cache? Quais códigos e cabeçalhos de limite? Quais campos traduzir, descartar ou degradar? Como se comporta com concorrência e retries?

## Para pensar

1. Projete um `UnifiedRequest` que represente texto, imagem e chamadas de ferramenta.
2. O cliente manda `temperature` e o upstream não suporta: erro ou ignorar? Quando usar cada um?

::: details Uma camada a mais: tradução não é mágica

As capacidades não são simétricas: `previous_response_id` ou itens de raciocínio do Responses, `cache_control` do Anthropic, `safetySettings` do Gemini não mapeiam 1:1. Melhor uma matriz explícita de “passar, traduzir, degradar, erro” e testes por regra. Em streaming, não espere o stream inteiro para reescrever: encaminhe deltas na hora e acumule `usage` em paralelo, ou o TTFT sofre.
:::

## Laboratório: mapear os quatro protocolos

O código está em labs/protocol-adapter. Rode os testes, adicione maxTokens aos quatro protocolos e implemente uma função que normalize a resposta do upstream para { text, usage }.

~~~bash
node labs/protocol-adapter/test.mjs
~~~

Dica: mude o teste primeiro e a implementação depois. Ver um teste falhar uma vez ensina mais do que ler o código.

Código:[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
