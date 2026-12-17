---
title: "Chapter 11: Billing and Accounting"
seoTitle: "LLM billing: reservations, settlement and refunds"
description: "Follow a request from estimated cost to final charge. See why repeated settlement events must not change the balance twice."
---

# Chapter 11: Billing and Accounting

“I only used 3,000 tokens—why was I charged this much?”
Every AI platform gets this ticket. If the books are fuzzy, users will not care about your architecture; they will just think you cheated them.

The gateway sits at the request entrance and touches the model, input, output, and channel, so it is the natural toll booth. A toll booth's most important job is not collecting money—it is getting the math right.

<DemoFrame src="/demos/billing.html" title="Interactive demo · Chapter 11" height="620px" />

## Fix the units first

Never store money in floats; one decimal error keeps support busy all afternoon. A common pattern is integer `quota` internally and currency conversion only in the UI.

New API uses 500,000 quota = 1 USD, so each unit is $0.000002. A model has a base ratio; output tokens multiply a completion ratio; cached tokens have a cache ratio; groups and tokens add their own multipliers. Complex pricing can be a tiered expression based on token ranges or input length.

There are basically three pricing modes: token-ratio billing for most chat and reasoning models; fixed price per call for images or tools; tiered expressions for complex provider pricing, long-context surcharges, and cache categories.

## One request can use several kinds of tokens

Input, output, cache-read, cache-write, image, audio, reasoning—each may have a different price. Read every field from upstream `usage`; do not take one total and multiply by one rate. When upstream omits usage, estimate with a tokenizer but mark the log as estimated.

## Pre-consume, execute, settle

The safest pattern is three phases:

```text
1) pre-consume: check balance → reserve by worst-case cost
2) execute: call upstream and collect usage
3) settle: compute the delta from actual usage and charge/refund
   if upstream fails or is cancelled → refund the reservation
```

Pseudocode:

```text
session = begin_session(user, token, estimated_max)
try {
  usage = call_upstream(...)
  session.settle(price(usage))
} catch (err) {
  session.refund()
}
```

Why pre-consume by max output? Streaming usage often arrives only at the end; without reserving by the ceiling, concurrency causes overdraft. Reservation must be atomic, and settlement/refund idempotent.

## Small streaming headaches

Many providers send usage at the tail, some never do. Estimate by max output before calling, settle with actual usage at the end; if usage never arrives, estimate from received text and mark it. WebSocket/realtime sessions reserve per session window so long connections do not quietly run up debt.

## Do not charge twice under concurrency

Give every request a unique `request_id` as the idempotency key for settlement logs. Deduct via DB transactions/row locks or Redis Lua. Track states `pending → settled / refunded`; let compensation jobs retry only what should be retried—no double refunds and no missed charges.

## Reconciliation: gateway bill vs provider bill

Align definitions first: how input/output/cache are counted, how image/audio are measured, whether time windows are UTC or local, whether taxes are included. Export gateway logs with request ID, channel, model, token breakdown, computed cost, upstream request ID. Aggregate daily by channel and model, alert above a threshold, and inspect whether it is missing logs, estimation drift, or stale prices.

## Two questions

1. Why pre-consume by max output? What happens if you estimate by average output?
2. The provider bill is 8% higher than the gateway bill. What is your investigation order?

::: details One layer deeper: price snapshots and compensation

Prices change. Historical requests must use the price at request start, so store a price snapshot in the log. Pre-consume can take the Redis fast path with async DB writes, or use full DB transactions—choose by traffic. When accumulating streaming usage, distinguish deltas from totals or you double count. Failed settlements go to a dead-letter queue for compensation retries, which beats losing the entry.
:::

## Hands-on lab: reserve, settle, refund

The code is in labs/billing. Run the tests, then add concurrent debits, top-up/rollback when actual cost exceeds the reservation, and idempotent ledger replay.

~~~bash
node labs/billing/test.mjs
~~~

Tip: keep amounts integer, and always answer “what happens if this runs twice?”

Code:[labs/billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing)
