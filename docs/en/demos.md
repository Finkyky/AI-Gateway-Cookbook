# Interactive demos

Each demo below is a standalone HTML/CSS/JS page with no backend required. Try them right here, or use “Open demo in new tab” in the top-right corner.

## 1. A request's journey through the gateway

Follow one model request through authentication, rate limiting, routing, key-pool selection, protocol adaptation, upstream call, and billing logs. Switch scenarios to see how the gateway retries on 429, invalid keys, or upstream 5xx errors.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: a request's journey through the gateway" height="720px" />

## 2. One prompt, three protocols

See how the same prompt looks in OpenAI Chat Completions, OpenAI Responses, Anthropic Messages, and Gemini APIs. Edit the inputs and the request body updates live.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: protocol adapter" height="640px" />

## 3. Key-pool scheduler

Three keys, multiple scheduling strategies, and a few failure scenarios. Hit “Send request” and watch the gateway rotate keys, skip cooling keys, retry, and record failures.

<DemoFrame src="/demos/key-pool.html" title="Demo: key-pool scheduler" height="680px" />
