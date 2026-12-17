---
title: "Chapter 7: Rate Limits, Quotas, and Budgets"
seoTitle: "LLM rate limits: requests, tokens and budgets"
description: "Why did the API return 429 with requests left? Compare RPM, TPM and spending limits for short prompts and long contexts."
---

# Chapter 7: Rate Limits, Quotas, and Budgets

Two in the morning, the alert wakes you up. Someone sent one request in staging with a 100k-token context and maxed out the output cap. Within a minute, one key's allowance is mostly gone.

If your only limit is “60 requests per minute”, that request passed with flying colors—it counted as one. The problem is that model calls cost by tokens, and request count cannot stop them.

So an AI gateway has to watch several dimensions at once: requests per minute (RPM), requests per second (RPS), tokens per minute (TPM), in-flight concurrency, daily/monthly allowances, and a money cap (budget). It also needs per-channel and per-key limits so one upstream account cannot be hammered.

<DemoFrame src="/demos/rate-limit.html" title="Interactive demo · Chapter 7" height="620px" />

## Algorithms: pick what fits

Fixed window is simplest but can let twice the traffic through at the boundary. Sliding window is more accurate and uses more memory. Token bucket allows bursts with a controlled average rate. Leaky bucket drains at a constant rate and protects slow downstreams. A concurrency semaphore caps in-flight calls, which long streaming connections need most. A quota account deducts tokens or money cumulatively for plans and budgets.

Do not start by chasing the “smoothest algorithm”. For small traffic on one node, fixed or sliding window is plenty. The part that deserves real care is sharing counters across nodes.

## Multi-node limits must be atomic

If gateway instances count in their own memory, the real allowance gets multiplied by N. The usual fix is Redis with a Lua script:

```lua
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local current = redis.call('INCR', key)
if current == 1 then
  redis.call('EXPIRE', key, window)
end
if current > limit then
  return 0
end
return 1
```

Details matter: scope keys by tenant, token, channel, and model; decide in advance whether Redis failure means fail-open or fail-closed—do not improvise during an incident; TPM usually estimates up front and settles against real usage afterward.

## Quota and budget are two ledgers

Quota counts tokens or requests; budget counts money. Mixing them confuses everyone. Layers can include user balance, per-token cap, group plans, per-model caps, and an admin-set daily/monthly total spend cap.

Deduction should be two-step: check and pre-consume before the request, settle by actual usage afterward, refund on failure. Under concurrent requests, pre-consume must be atomic or balances go negative.

## Say something human when the limit hits

Return a standard `429 Too Many Requests` with `Retry-After` or `X-RateLimit-*`:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 0
Content-Type: application/json

{"error":{"type":"rate_limit_exceeded","message":"TPM limit exceeded, retry after 12s"}}
```

Do not collapse “too fast”, “quota exhausted”, “concurrency full”, and “insufficient balance” into one error. Clients need to know whether to back off, top up, or give up.

## Two questions

1. If your average request has 20k input tokens with RPM=60 and TPM=100k, which trips first?
2. When Redis is down, fail-open or fail-closed? Justify with a concrete business.

::: details One layer deeper: concurrency slots and streaming

Acquire a concurrency slot when a request starts and release it when the stream closes or is cancelled; add timeout reaping so crashed processes do not leak slots. WebSocket long connections count over their session lifetime and clean up on disconnect or heartbeat timeout. Pre-consume conservatively with max output tokens × price + input tokens, then refund or charge the difference at settlement. Another common mistake: merging rate-limit failures (429) and insufficient balance (402/403) into one error—debugging that becomes miserable.
:::

## Hands-on lab: make the limiter actually reject

The code is in labs/rate-limit. Run the Node version, then the Redis Lua version; make the sliding window return remaining quota, or add Retry-After to the token bucket.

~~~bash
node labs/rate-limit/test.mjs
~~~

Tip: test isolation with two keys, then decide whether Redis failure should fail open or fail closed.

Code:[labs/rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit)
