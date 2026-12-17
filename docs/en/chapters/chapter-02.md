---
title: "Chapter 2: Model API Basics"
seoTitle: "LLM API basics: messages, tokens and streaming"
description: "Read a model API request and response, from the system message and context window to token counts and streamed output."
---

# Chapter 2: Model API Basics

Forget gateways for a minute. Open a terminal and send the most ordinary request in the world:

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [
      { "role": "system", "content": "You are a concise assistant." },
      { "role": "user", "content": "Explain what an AI gateway is in one sentence." }
    ],
    "stream": true
  }'
```

A whole chain of events hides behind that line. The request reaches the provider, which checks the key, balance, and rate limits, then queues it for inference. The model emits tokens one by one over a long-lived connection. At the end you may get a few numbers: how many input tokens and output tokens were used.

Almost everything a gateway touches lives on this path: **which requests get in, which upstream they go to, how the stream is forwarded, how much was used, and what it cost.**

## Responses come in two shapes

Without `stream: true`, you usually get one JSON document:

```json
{
  "id": "chatcmpl-demo",
  "choices": [
    {
      "message": { "role": "assistant", "content": "An AI gateway is a middle layer that centralizes model calls." },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 24,
    "completion_tokens": 18,
    "total_tokens": 42
  }
}
```

Turn on streaming and the server sends a sequence of SSE events instead:

```text
data: {"choices":[{"delta":{"content":"An"}}]}
data: {"choices":[{"delta":{"content":" AI"}}]}
data: {"choices":[{"delta":{"content":" gateway"}}]}
data: {"choices":[{"delta":{"content":" centralizes model calls."}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

A few tiny details will haunt you when writing a gateway: events are separated by blank lines; network packet boundaries are not event boundaries, so one event may be split in half; `usage` often arrives in the last chunk or after the stream ends; some providers end with `[DONE]`, others just close the connection. Realtime voice and bidirectional chat may use WebSockets, which add connection upgrades and session lifetimes to worry about.

## A token is not a character

A token is the smallest unit a model processes, and tokenizers differ. Roughly: four English characters make about one token; one Chinese character may be anywhere from a fraction to more than one token; code and rare symbols cost more.

Worse, tokens come in several types with very different prices:

| Type | What it is | How it's billed |
| --- | --- | --- |
| Input tokens | Prompts and context you send | Standard input price |
| Output tokens | What the model generates | Often several times input price |
| Cache-read tokens | Served from the provider's prompt cache | Usually discounted |
| Cache-write tokens | Written into the prompt cache | Charged by some providers |
| Reasoning tokens | Internal thinking of reasoning models | As output or separately |
| Image/audio tokens | Multimodal input | By resolution, duration, or tokens |

The context window is the maximum number of tokens a model can handle in one call. Exceed it and the request is truncated or rejected—a gateway should know this before forwarding.

## Four protocols that look alike but are not

In 2026, gateways spend most of their lives translating these four text APIs, whose fields genuinely disagree:

| Protocol | Typical path | Conversation field | Where the system prompt goes | Streaming switch |
| --- | --- | --- | --- | --- |
| OpenAI Chat | `/v1/chat/completions` | `messages` | a `system` role inside `messages` | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | top-level `system` | `stream: true` |
| Google Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | chosen by path; add `alt=sse` for SSE |

Even the max-output field has different names: `max_tokens`, `max_output_tokens`, `maxOutputTokens`. Tool calls and multimodal inputs are similarly mismatched. Much of what we call “protocol translation” is lining these almost-but-not-quite fields up one by one.

Edit the prompt in the demo below and watch the same sentence take four different shapes.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: one prompt, different protocols" height="640px" />

## Tool calling is not a single round trip

A model cannot check the weather or query a database by itself. Tool calling goes in a loop: you give it the tool list; the model decides it needs the weather and returns a “call get_weather” request instead of final text; your program executes it and sends the result back; the model keeps thinking and may call more tools until it gives a final answer.

```json
{
  "role": "assistant",
  "content": null,
  "tool_calls": [
    {
      "id": "call_weather_1",
      "type": "function",
      "function": { "name": "get_weather", "arguments": "{\"city\":\"Shanghai\"}" }
    }
  ]
}
```

This is where gateways trip: in streaming responses, the tool name and argument JSON arrive in fragments and must be reassembled across events; protocol translation must not drop `tool_calls`. Images and audio have the same problem—every provider formats multimodal content arrays differently.

## Things people assume too easily

**Tokens are not characters.** Do not bill with `len(text)`; only rough-estimate with it. Use an authoritative tokenizer or trust upstream `usage`.

**Streaming can fail midway.** HTTP 200 only means the connection opened; error events may appear inside the stream.

**`usage` is not always early.** Many providers send it at the end, which is why billing usually pre-consumes and settles afterward.

**Tool calling is multi-turn.** It does not end after one call; context and tool fields must be preserved.

**Not every error is retryable.** Blind retries can double-bill or duplicate generation; decide by error type.

## Small exercises

1. Remove `stream` from the curl above and add a `max_tokens` field.
2. Using the table, write the request body for “system prompt + one user sentence” in all four protocols.
3. An SSE event is split in the middle of a `data:` line by the network—how does your parser survive?

::: details One layer deeper: streaming parsing and translation limits

Write the SSE parser as a state machine: read chunks, frame by lines, keep a cross-chunk buffer. Do not expect one `split('\n\n')` to work. At stream end, accumulate usage across events, noting that some fields are deltas while others are totals, and add fallback estimation when usage is missing.

Cross-protocol translation cannot be lossless. Responses' `previous_response_id` and reasoning items, Anthropic's `cache_control`, Gemini's `safetySettings` do not map one-to-one. Adapters need a capability matrix: passthrough, translate, or explicitly degrade/error. Also cancel upstream calls when clients disconnect—though some providers bill anyway.
:::
