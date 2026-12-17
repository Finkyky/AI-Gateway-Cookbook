---
title: "Chapter 10: Caching — Stop Paying Twice"
seoTitle: "Exact vs semantic caching for LLM responses"
description: "Compare cache keys and similarity thresholds. See when a paraphrase can reuse an answer and when a stale match costs more than a new call."
---

# Chapter 10: Caching — Stop Paying Twice

Day one of the support system, the most common question is “How do I get a refund?” Day two it becomes “I want a refund, what do I do?” Day three, “What is the refund process?” Same meaning—and every time you call upstream and pay again.

Caching exists for this. But under the word “cache” hide three completely different things. Mix them up and trouble follows.

| Type | What is cached | Who does it | How it saves money |
| --- | --- | --- | --- |
| Exact response cache | The full answer for an identical request | Gateway | Skips the upstream call |
| Semantic cache | Answers for similar-meaning questions | Gateway + vector search | Skips upstream on hit |
| Upstream prompt cache | Computation of input prefixes | Model provider | Discounts the cached input |

<DemoFrame src="/demos/cache.html" title="Interactive demo · Chapter 10" height="620px" />

## Exact cache: define “identical” carefully

“Identical” is not obvious. Same question but different system prompt, temperature, or tool definitions—and the answer can differ wildly. So the cache key should contain at least:

`model + tenant/group + system prompt + messages + temperature/top_p + tool definitions + output format`

```text
cache_key = sha256(tenant_id | model | sorted_params | canonical_json(messages) | tools_hash)
```

Three details not to skip: tenant must be in the key or data leaks; message order, whitespace, and missing fields need canonicalization; streaming requests usually write the cache only after the full answer completes.

## TTL and versions

TTL depends on the use case: knowledge Q&A may go stale in minutes, fixed copy can last a day. When the model or system prompt changes, the cache must expire too—easiest is bumping a cache key version or clearing by prefix. Set a max entry count so memory does not slowly fill up.

## Semantic cache: powerful and easy to hurt yourself with

Semantic caching embeds the question and searches for historical questions above a similarity threshold. The trouble is “similar sound, different answer”: “weather in Beijing” and “weather in Shanghai” may sit close in vector space while answers differ completely.

Safer practice: tune thresholds offline, canary; filter hits by model, tenant, and parameters; disable or require confirmation in high-risk domains like medical, finance, or code execution; keep “semantic hit but bad feedback” samples to keep tuning.

## Can streaming responses be cached?

Yes, but only complete answers. Check the cache at request start; on hit, replay as SSE chunks. On miss, stream normally while collecting the answer, then write the cache at the end. Never cache half an answer after an upstream disconnect.

## An easily forgotten floor: privacy

Cache keys and values must never cross tenants. Do not log raw prompts or cached content; redact before debugging. Sensitive data and personal questions are not cached by default. That is not an optimization—it is a floor.

## Two questions

1. Why should `temperature=0.7` and `0.1` not share a cache key?
2. If you build semantic caching, which filters would you add to avoid false hits?

::: details One layer deeper: how caching affects billing

A cache hit still writes a request log marked hit but charges no upstream token cost; whether to charge a gateway fee is a business decision. Semantic cache results can go stale after a model upgrade—attach model/version metadata. Upstream prompt caches require stable prefixes (system prompt first, dynamic content after), so watch out if the gateway reorders messages. Track hit rate by tenant, model, and cache type separately, or you will never know whether caching made money.
:::
