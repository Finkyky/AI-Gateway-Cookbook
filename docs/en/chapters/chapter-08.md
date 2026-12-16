---
title: "Chapter 8: Routing and Load Balancing"
description: One model, three providers—who gets the traffic first? A dispatcher's handbook.
---

# Chapter 8: Routing and Load Balancing

Say one model is served by three providers: A is cheapest but queues sometimes, B is rock solid but expensive, C is the backup you just signed. A request arrives, and the gateway has milliseconds to decide: which model, which channel, which key?

That is routing. Nothing mystical—it is finding each request a landing spot that is cheap, fast, and unlikely to fail.

<DemoFrame src="/demos/routing.html" title="Interactive demo · Chapter 8" height="620px" />

## Align the names first

The client says `my-chat`; behind it might be one OpenAI model or another Anthropic model. Expose a stable alias and keep a mapping table inside:

```json
{
  "my-chat": [
    { "provider": "openai", "model": "gpt-4.1-mini", "channel_group": "default" },
    { "provider": "anthropic", "model": "claude-sonnet-4-5", "channel_group": "backup" }
  ]
}
```

The payoff is concrete: clients stay unaware of provider changes, and switching defaults, canarying, or falling back becomes a table edit.

## Pick a priority tier, then draw inside it

New API's Ability model is a classic: each `(group, model)` maps to multiple channels with `priority` and `weight`. Pick only from the highest-priority tier; fall to the next only when that tier fails or is disabled. Inside a tier, choose by weighted random:

```go
func pickWeighted(channels []Channel) Channel {
  total := 0
  for _, c := range channels { total += c.Weight }
  roll := rand.Intn(total)
  for _, c := range channels {
    roll -= c.Weight
    if roll < 0 { return c }
  }
  return channels[len(channels)-1]
}
```

Priority expresses primary/backup; weight expresses how traffic splits within a tier. Once those two ideas click, routing tables stop looking scary.

## Some requests cannot switch people casually

Multi-turn chats, tool calls, and requests benefiting from prompt caching should stay on the same channel or key. The reason is simple: switching accounts misses upstream cache and may lose context.

The usual trick is to extract a session header (`session_id`) or user ID as an affinity key, store “session → channel” in Redis with a TTL, and refresh on success. New API implements channel affinity; Sub2API uses sticky sessions and specifically notes that Nginx drops headers with underscores (`session_id`) unless `underscores_in_headers on` is set.

Another trap: if the pinned key or channel dies, delete the affinity immediately and reselect. Never keep feeding traffic down a dead path.

## Auto groups and cross-group fallback

A token in the `auto` group can try authorized groups in order: exhaust every priority tier of the first group before moving to the next. Useful for plan downgrades, shared team capacity, and backup pools.

## Choosing by cost, latency, and capability

- Cost first: cheap models for simple requests, escalate on failure or complexity.
- Latency first: weight channels by recent p95 and TTFT.
- Capability first: image requests only to vision models; same for tool calls and long context.
- Semantic routing: classify or embed the prompt to choose small vs large models. A nice idea with real misclassification risk—evaluate offline and canary.

## How failure retreats

Classify errors: 401/403 disables a key, 429 cools it down, 5xx/timeouts degrade the channel, 400/422 goes back to the client without retry. Retries need total attempts and a total timeout budget so one outage does not become a traffic storm. Auto-remove failing channels, then probe with a trickle before restoring.

## Three implementations side by side

New API uses ability tables with priority tiers, weighted random, multi-key rotation, channel affinity, retries, and auto-disable. Sub2API feels more like an account scheduler: sticky sessions, per-user/account concurrency, 401 removed from scheduling, 403 treated as entitlement failure, 429 cooled. Rainway AI Gateway puts scheduling into EPP and control-plane config, supporting multi-cluster, multi-key weighted routing, model pricing/RMB quotas, and routing fallback.

## Two questions

1. One model has two providers at equal priority with weights 3:1—what does that mean?
2. Why do multi-turn chats suit sticky sessions? If the pinned key dies, what should the client see?

::: details One layer deeper: where routing ends and key pools begin

Routing picks the channel; the key pool picks the key inside it and manages key state. Splitting them keeps the code clean. Affinity needs invalidation: TTL, remove on failure, clear on model change. Health checks should send minimal real requests, not just TCP handshakes—but remember probes cost money too. And write routing decisions into the request log, or debugging “why did this request go there?” becomes painful later.
:::
