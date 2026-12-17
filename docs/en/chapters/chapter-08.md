---
title: "Chapter 8: Routing and Load Balancing"
seoTitle: "LLM routing and load balancing with HiRoute"
description: "See how HiRoute picks a model, how gateways split traffic between providers and when to retry a timeout. Follow a duplicate charge investigation."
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

## HiRoute: When is a stronger model worth the cost?

A customer says you charged them twice. You ask an AI assistant for help:

1. “Put the charges for this order in a table, oldest first.”
2. “The log shows two entries. Did we log one charge twice, or did we actually charge the customer twice?”

Your usual model can probably put the table together. The second question takes more work: you need to match payment transactions against retry logs. That's when a stronger reasoning model may be worth the extra cost.

Channel routing picks a provider for a given model. [HiRoute](https://github.com/higress-group/HiRoute) can also pick the model for each step.

For example, put your everyday models in the **regular group** and your stronger reasoning models in the **primary group**. HiRoute picks a group each time you send a message. If the agent reads logs and looks up payments during that turn, it usually sticks with that choice.

### One row is missing

Suppose the assistant left a charge out of the table. Your next request is “Convert that table to CSV.” Even a perfect conversion leaves you one row short.

Now try “I checked a new table against the payment records. Convert this one to CSV.” The old mistake no longer matters.

The task is just as easy either way. What changes is **whether you still depend on the last answer**. HiRoute can ask a routing model three questions in a single call:

| Question | In this case | Demo label |
|---|---|---|
| How likely is this task to be easy? | Converting to CSV is straightforward. | Simple probability |
| How well did the last answer do? | It missed a charge, so it scores poorly. | Previous competence |
| Does the mistake still matter? | Yes for the original table, no for the checked one. | Relevance |

The routing model supplies the scores. HiRoute applies the rules. On the first turn, only difficulty matters. Later, if the last answer scored poorly and its mistake still matters, HiRoute picks the primary group even for an easy task. That's **low-score protection**.

Switching models won't bring back the missing row. Give the new model the original payment records so it can check the table.

### Try low-score protection in the demo

Select “HiRoute · Three questions” at the top of the chapter. Leave “Simple probability” and “Threshold” at `0.8`. Try the three presets. A score must be **below** `0.5` to count as low, but relevance only has to **reach** `0.5`.

| Preset | Previous competence | Relevance | Choice | Why |
|---|---:|---:|---|---|
| At the boundary | 0.500 | 0.500 | Regular group | The score meets the minimum. |
| Trigger protection | 0.499 | 0.500 | Primary group | The score is low and the mistake matters. |
| Release protection | 0.499 | 0.499 | Regular group | The mistake no longer matters. The task is easy. |

Stay on the last preset and lower “Simple probability” from `0.800` to `0.799`. The primary group wins again, this time because the task falls short of the threshold for the regular group.

Here, `0.8` estimates **how likely the task is to be easy**, not how likely a regular model is to get it right.

::: details What if a score is missing?

- A missing score isn't a zero. HiRoute also ignores incomplete or expired scores and scores from a different task category, plan version or grading rubric.
- A valid low score still triggers protection if relevance is unknown. Check “Relevance unknown” on the “Release protection” preset to see this.
- With two groups, a missing or invalid simplicity estimate sends the task to the primary group. With one group there's no choice to make.
- Trust sets only the threshold for the regular group: `Trial` 0.9, `Familiar` 0.8, `Trusted` 0.65, `Hands-off` 0.5. Even a manual threshold of `0` leaves protection in place. Trust doesn't change tool permissions or approvals.

The routing model sees the current message and permitted history, including accepted answers, tool names and summaries of results. It doesn't see tool arguments or full results. If the charges appear only in the raw tool output, it may miss the omission.
:::

### Route locally without a model call

The lab also lets you score the wording of a request using local rules:

- “Organize this log.” Nothing matches. Score: `0`, regular group.
- “Fix the concurrency issue in payment processing.” `concurrency` adds 2 points and `Fix` adds 1. That hits the cutoff of `3` for the primary group.

You save a network call, but the rules only see text. “What is concurrency?” and “Investigate a concurrency bug in billing” share a keyword and may take very different amounts of work. The rules don't grade the last answer, so there's no low-score protection.

::: details How do the local rules add up?

| Clue in the request | Points |
|---|---:|
| Root cause analysis, concurrency, architecture design or similar | +2 |
| Multiple files, multiple modules or the whole repository | +2 |
| At least two numbered or bulleted requirements | +1 |
| A request to implement, fix, debug or refactor | +1 |
| A diff or stack trace | +1 |
| 500–1,499 characters excluding whitespace | +1 |
| 1,500 or more characters excluding whitespace | +2 |

A match for a custom complexity phrase marks the task as complex immediately. “Continue” alone gives too little information, so the lab picks the primary group. In a live session, a tool call known to continue the same turn can keep the previous choice.

The `3` points describe the current request. They have nothing to do with the score for the last answer.
:::

### Check capabilities before comparing prices

Say the cheaper of two regular models only reads text. If the customer sends a screenshot, rule that model out before comparing prices. Check tool support, context length and streaming the same way.

HiRoute can try the remaining models in the order you set, rank them by rating, or pick the cheapest one that meets a minimum rating. It sets the order up front. For example:

```text
Regular A → Regular B → Primary C
```

If A times out before any answer reaches the user, HiRoute can try B. Only after exhausting the regular group does it try the primary group in the same branch. If the task called for the primary group from the start, it won't fall back to the regular group.

**Once the user starts receiving the answer, don't switch models midstream.** Imagine A starts with “We charged you only” and B starts over with “We confirmed two charges.” The customer sees the two fragments stitched together.

Record failed calls separately from poor answers. A timeout means there's no answer to grade, not that the model scored zero.

::: details How do routing modes and ranking differ?

The routing mode determines where to look for models:

| Mode | How it works |
|---|---|
| Fixed / Custom | Follow the configured order without estimating difficulty. |
| SmartSaving | Use a routing model or local rules to pick the regular or primary group. |
| Custom branches | Pick a branch for the task, such as writing or review, then a group within it. |
| FreeFirst | Try free models first, then stop or try the primary group as configured. |

Ranking determines which model to try first within a group:

- `Manual`: Follow the configured order.
- `QualityFirst`: Rank rated models from highest to lowest. Break ties using cost, affinity and other factors.
- `CheapestWithRatingGuard`: Set a reference rating and an allowed gap. With a reference of 90 and a gap of 5, a model rated 85 can compete on price. A model rated 84 or one with no rating can't.

These are overall model ratings, not grades for the last answer. `ContextHold` can favor the last successful model to reuse context if it's still in the preferred group and meets the configuration, reasoning and capability requirements.
:::

### Did switching save money?

Compare the **total cost of finishing the same job**. A price per million tokens leaves out the cost of classifying the task, reprocessing history after a switch and correcting mistakes.

For the billing check, did you find every duplicate charge? Did you flag any legitimate ones? How much did it cost, and how long did it take? If you missed a charge, the job isn't done, however cheap each call was.

For jobs that take only one or two calls, start with a single model as a baseline. If all you need is a backup provider during an outage, channel priority and fallback are enough.

::: details What did HiRoute's experiments measure?

- **Cost:** On one task with the same acceptance criteria, combining Astra and Qwen brought the estimated API-equivalent cost down from USD 1.95–1.99 to USD 0.15–0.16. One case can't predict your bill.
- **Model reuse:** In a separate coding task, 35 of 40 requests kept the previous choice. Keeping a model can help reuse cached context. It doesn't mean there were 35 cache hits.
- **Group selection:** On engineering examples reviewed after the fact, Jev 1.14 matched the intended routing policy 67.31% of the time with one question and 96.15% with three. This doesn't measure how often the code passed tests.

For each request, log the task category, simplicity estimate, threshold, reason for the choice, model that actually answered and final cost. Keep past versions of the rules and model settings so you can explain why the same request took a different route later.
:::

### Local lab: Swap the original table for the checked one

Run `node` at the repository root and paste this code. The task and the previous score stay the same. Only the relevance of the earlier mistake changes.

```js
const { decideGroup } = await import('./labs/model-routing/policy.mjs')
const previous = { complete: true, sameScope: true, sameRevision: true, score: 0.2 }
for (const [table, relevance] of [['Original table', 0.9], ['Checked table', 0.1]]) {
  const result = decideGroup({ simpleProbability: 0.8, previous: { ...previous, relevance } })
  console.log(table, result.group, result.reason)
}
```

```text
Original table primary low_competence
Checked table regular simple_task
```

The [lab code](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/policy.mjs) uses the scores you supply. It doesn't read either table or call a model. Type `.exit`, then run `node labs/model-routing/test.mjs` to check [other boundary cases](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/test.mjs).

::: details Where to look in the source

| Question | Reference |
|---|---|
| Which routing modes are available? | [Routing guide](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) · [types.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs) |
| When does protection apply? | [group_policy.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) · [Boundary tests](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) · [Trust levels](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) |
| How do local rules assign points? | [complexity.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) |
| What sets the order and when can a model be reused? | [planner.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) · [ranking.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) |
| Which failures allow a switch? | [selection.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) · [attempt_outcome](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) |
| Where do the cost and cache figures come from? | [Case study](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) · [Cache analysis](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) |
:::

## Two questions

1. One model has two providers at equal priority with weights 3:1—what does that mean?
2. Why do multi-turn chats suit sticky sessions? If the pinned key dies, what should the client see?

::: details One layer deeper: where routing ends and key pools begin

Routing picks the channel; the key pool picks the key inside it and manages key state. Splitting them keeps the code clean. Affinity needs invalidation: TTL, remove on failure, clear on model change. Health checks should send minimal real requests, not just TCP handshakes—but remember probes cost money too. And write routing decisions into the request log, or debugging “why did this request go there?” becomes painful later.
:::
