---
title: "Chapter 1: What Is an AI Gateway?"
seoTitle: "What is an AI gateway and when do you need one?"
description: "Follow a model request through an AI gateway. See where routing, access checks and billing fit, and when a direct API call is simpler."
---

# Chapter 1: What Is an AI Gateway?

Monday morning. Xiaowang sits down and the backend chat is already on fire.

Support says AI replies are getting slower and two customers are chasing them. Ops asks in the group, “Who pasted the API key into the docs?” Then the boss forwards a message: “How much did we spend on AI this month, and which product burned the most?” Xiaowang opens four provider dashboards, exports four bills, and not one of them says which team spent what.

This is not a joke. Most teams start with one key and one script. Things stay easy until there are more projects, more people, and more providers. Then the mess shows up all at once: keys copied everywhere, one provider outage taking everyone down, bills nobody can read, and no way to trace a stolen key.

AI gateways exist because of that mess.

Think of one as a company's front desk. Everyone enters through the same door instead of memorizing every department's location. The desk checks whether you have an appointment, which department you may visit, and how many visits you have left today. If department A is busy, it sends you to B; if A is closed, it finds another. And it keeps a record of what each visit consumed so the books balance at month's end.

In technical terms, a request roughly travels like this:

```text
Client
  │
  ▼
┌──────────────────────────────────────────────┐
│                 AI Gateway                   │
│  Auth → Rate limit → Route → Key pool →      │
│  Protocol adaptation                         │
│                        │                     │
│                 Billing, logs, metrics       │
└──────────────────────────────────────────────┘
  │
  ▼
Model providers (OpenAI / Anthropic / Gemini / self-hosted models…)
```

The demo below lets you click through the whole path. Try “429 rate limit”, “invalid key”, and “upstream 5xx” to watch it retry, switch keys, and switch channels.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: a request's journey through the gateway" height="720px" />

## How it differs from neighboring tools

People often ask, “Can I just wrap an SDK or put Nginx in front?” The difference is whether the thing understands models.

A regular API gateway handles generic HTTP: it has no idea what a token is and cannot tell one model or prompt from another. An SDK wrapper is even simpler—it hides multiple APIs inside application code, but every app still holds its own keys, so quotas, audit, and failover stay out of reach. A model router only answers “which model should handle this prompt?”, which is a much narrower job.

Bluntly: **a regular gateway manages requests; an AI gateway also manages tokens, models, money, and providers.**

## Where the real value sits

Open-source projects differ in features, but most circle around the same handful of jobs:

- **One entrance**: expose a single API outside and hide many providers behind it, smoothing over protocol differences.
- **Guard the keys**: decide who can call, which models they may use, which IPs are allowed—and never leak real upstream keys.
- **Control usage**: cap requests, tokens, concurrency, and daily allowance so one user cannot drain the pool.
- **Pick a path**: choose the model, channel, and key; switch automatically when something fails.
- **Settle the bill**: token pricing, pre-consume, settlement, refunds, and bills traceable to individual requests.
- **Leave a trail**: logs, metrics, audit, PII redaction, content review.

The rest of the book unpacks these one by one.

## When not to bother

An AI gateway is not a status symbol. If you are one developer writing a script with one key, calling the provider directly is simpler. If the product is still validating, building a billing backend first is overkill.

You probably need a gateway when several projects share keys, when one model should have a backup provider, when the boss starts asking how to attribute costs, when someone worries about quota abuse, or when you need an audit trail.

At small scale, calling the SDK directly is clearer.

## Three ways to get one

The market basically has three shapes: self-hosted open source (LiteLLM, Bifrost, New API, One API, Sub2API, Rainway AI Gateway, Higress, and friends), managed SaaS (Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Portkey), and AI features bundled into existing platforms (Azure API Management, Kong/APISIX AI plugins).

Which one fits depends less on whether you like open source and more on whether data may leave your network, whether the team can operate it, and how much customization you need.

## Two questions everyone asks

“Will a gateway make requests slower?” Implemented sensibly, forwarding overhead is tiny, and caching, failover, and nearby routing often make the overall experience more stable. What really hurts latency is stuffing heavy synchronous logic—like calling a moderation model on every request—into the hot path.

“Am I safe once I have a gateway?” Not quite. It blocks unauthorized access, quota abuse, and some data leakage, but prompt injection, content compliance, and a model making things up cannot all be outsourced to the gateway.

## Three things to sit with

1. How many model keys does your team use today? Can anyone explain last month's AI spend in under five minutes?
2. If your primary provider disappeared for four hours tomorrow, what would happen to your product?
3. Pick two capabilities above that hurt the most and think about how you handle them today.

::: details One layer deeper: why a regular API gateway is not enough

LLM traffic breaks generic gateways in four uncomfortable ways: responses stream by default and can hang for tens of seconds; cost lives inside input and output tokens rather than request counts; the same prompt returns different output every time and needs moderation; and providers disagree on fields, error codes, and streaming events.

So the 2026 ecosystem roughly splits into lineages: multi-provider proxies like LiteLLM, Bifrost, and Portkey; plugins grown out of Kong, APISIX, Higress, and Envoy/Agent Router; relay and key-pool systems like New API, One API, and Sub2API; and control-plane/data-plane designs like Rainway AI Gateway on BFE. They overlap, but their temperaments and positions differ a lot. We will compare them one by one later.
:::
