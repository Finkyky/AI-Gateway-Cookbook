---
title: "Chapter 5: Unified Access and Protocol Translation"
seoTitle: "Translating OpenAI, Anthropic and Gemini API requests"
description: "Compare how model APIs represent messages, tool calls and streaming events. Learn where a common API can lose information."
---

# Chapter 5: Unified Access and Protocol Translation

You have probably had this conversation before:

“Let's switch the model from A to B—it's half the price.”
“Sure, let me change… wait, the field names differ, the system prompt lives somewhere else, streaming events are different, and tool calls use another shape. Give me two days.”

That is the real cost of protocol differences. A big reason AI gateways exist is to cage those differences in one place so application code stops changing every time a provider does.

<DemoFrame src="/demos/protocol-adapter.html" title="Interactive demo · Chapter 5" height="620px" />

## A translator for every provider

A gateway usually defines its own unified request format and writes an adapter per provider:

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

Applications hand over the unified format; at runtime the gateway looks at the channel's provider and picks the adapter that translates it into whatever the upstream wants. Adding a provider means writing one adapter, not hunting through dozens of `if` branches.

## What actually gets translated

Compare the most common fields:

| Concept | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| System prompt | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversation | `messages` | `input` | `messages` | `contents[].parts` |
| Max output | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| Tools | `tools[].function` | `tools` | `tools` (input_schema) | `tools` (functionDeclarations) |

The principle is simple: map what maps, degrade and record what cannot map, and return a clear error when it is genuinely impossible. The worst outcome is silently dropping an unsupported image field and sending the request anyway—the user only sees a mysterious failure.

## Streaming translation is the real craft

Translating a single JSON response is easy enough. Streaming is harder. Upstream sends SSE events; you must frame by lines and blank lines, survive one event split across two network packets, normalize `text_delta`, `reasoning_delta`, `tool_call_delta`, `usage`, and `finish`, then re-encode SSE in the protocol the client asked for.

Two details people miss:

- Tool-call arguments are fragments of a JSON string and may span three or four events; they must be concatenated before parsing.
- Cancel the upstream call when the client disconnects so you stop paying—though some providers bill even after disconnect.

Recall the “one prompt, different protocols” demo from Chapter 2. Edit the prompt and compare before/after; it works as a handy cheat sheet while writing an adapter.

## Why normalize errors

Upstream errors come in every shape. Normalize them to `{ error: { type, code, message, upstream_status } }` and decide retry behavior:

| Upstream status | Class | Retry? |
| --- | --- | --- |
| 401 / 403 | Credential/permission | Switch channel or key; mark the key |
| 429 | Rate limited | Cool down the key and try another |
| 400 / 422 | Invalid request | Never retry; return to client |
| 404 | Missing model/path | Retry if the channel lacks the model, stop if the model itself does not exist |
| 408 / 504 / 5xx | Upstream failure | Fall back to another channel |
| Stream interrupted | Stream error | Be careful if bytes were already sent |

## Checklist for onboarding a model

- Does it stream? What is the context length and max output?
- Does it support tool calls, image/audio, reasoning fields?
- Does the response include usage and cache tokens?
- What do error codes and rate-limit headers look like?
- Which fields need translation, dropping, or degradation?
- Any surprises under concurrency and retries?

## Two questions

1. Design a `UnifiedRequest` that can express text, images, and tool calls.
2. The client sends `temperature`, the upstream does not support it—error or ignore? When is each right?

::: details One layer deeper: translation is not magic

Provider capabilities are not symmetrical: Responses' `previous_response_id` and reasoning items, Anthropic's `cache_control`, Gemini's `safetySettings` resist one-to-one mapping. Instead of a pile of “best effort” implicit conversions, keep a capability matrix with four explicit outcomes—passthrough, translate, degrade, error—and test each rule. For streaming, do not buffer the whole stream before rewriting; forward deltas immediately while accumulating usage asynchronously, or TTFT suffers because of your gateway.
:::

## Hands-on lab: map all four protocols

The code is in labs/protocol-adapter. Run the tests, add maxTokens to all four protocols, and implement a function that normalizes an upstream response into { text, usage }.

~~~bash
node labs/protocol-adapter/test.mjs
~~~

Tip: change the test first, then the implementation. Watching a test fail once teaches more than reading the code.

Code:[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
