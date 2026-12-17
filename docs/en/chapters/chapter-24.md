---
title: "Chapter 24: Financial Reconciliation and Cost Optimization"
seoTitle: "LLM cost calculator: token pricing, caching and invoices"
description: "Estimate monthly API costs from input and output prices, volume and cache hits. Compare your estimate with the provider invoice."
---

# Chapter 24: Financial Reconciliation and Cost Optimization

Your boss asks how much AI cost this month. You open a provider dashboard and see a total; when asked which product spent it, you have no answer.

A gateway leaves a record of every call. But seeing the bill is only step one: reconciliation makes sure the math is right, attribution tells you who spent it, and routing, caching, and cleaning up waste are what actually save money.

<DemoFrame src="/demos/cost-calculator.html" title="Interactive demo · Chapter 24" height="620px" />

## Learn to price one request first

Three useful measures:

- Per-request cost = input tokens × input price + output tokens × output price + cache/tool fees.
- Per-feature cost = feature total cost / feature volume (per support session, per search).
- Per-customer cost and margin = revenue − direct model cost − infrastructure cost.

Suppose 2,000 input tokens and 500 output tokens at $2/1M input and $8/1M output:

```text
cost = 2000 * 2e-6 + 500 * 8e-6 = 0.004 + 0.004 = $0.008
```

Eight-tenths of a cent per call. Times a million calls, that is $8,000. Many “cheap-looking” features burn money exactly this way.

## Reconciliation: make gateway and provider bills agree

Align definitions first: how input/output/cache/reasoning tokens count, how images/audio are metered, whether windows are UTC or local, whether taxes are included.

Then export detail: request ID, channel, key, model, token breakdown, computed cost, upstream request ID. Aggregate by channel, model, and date; compare absolute and percentage gaps. Common causes: missing logs, estimation drift, stale prices, duplicate retry billing, unapplied provider price changes.

Alert above a threshold, then fix prices, backfill logs, refund/adjust, and close the loop.

## Three savings levers

**Routing**: small models for easy questions, cheaper channels for batch jobs, backup channels for resilience. Not every request deserves the most expensive model.

**Caching**: exact, semantic, and upstream prompt caches; keep prefixes stable for higher hits. Repeated questions save a lot.

**Kill waste**: dedupe calls, cap context length, reduce pointless agent turns, set timeouts. Often the problem is not unit price but mysteriously many calls.

## Attribute usage to teams, customers, features

Carry attributive metadata: `tenant_id`, `team_id`, `project_id`, `feature`, `customer_id`. The gateway writes it to logs and aggregates reports for rankings, anomaly growth, and budget consumption. Attribution fields come from tokens or headers—whitelist and length-limit them so users cannot blow up label cardinality.

## Do not wait until overspend to notify

Soft thresholds (e.g. 80%) alert; hard caps (100%) reject or require approval. Use daily/monthly windows and per-model/per-team overrides. Budgets count money; quotas count tokens/requests—keep the two ledgers separate.

## A small case

A 50-person company used to see one blob of AI cost in its cloud bill. After adding a gateway they did three things: tagged requests with department and feature; reviewed monthly department cost rankings; enabled caching for repeated support questions. Months later, costs split across five departments, repeated questions saved roughly 30% of upstream calls, and one team was caught using the priciest model for simple translation—switching cut the bill noticeably.

## Three questions

1. Calculate the per-request cost of a typical request in your product.
2. If the gateway bill differs from the provider by 5%, what is your investigation order?
3. Design a monthly budget for one feature: alert at 80%, block at 100%.

::: details One layer deeper: engineering details for reports and attribution

Partition bill reports by time so full-table scans do not slow the database; at high volume, separate aggregate and detail tables. Whitelist and length-limit untrusted attribution labels. Near-cap checks must be atomic (atomic deduction or server-side lock) to prevent concurrent overshoot. Customer pricing and internal cost are separate ledgers—do not expose internal cost directly.
:::
