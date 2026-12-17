---
title: "Chapter 4: Glossary and the Ecosystem Map"
seoTitle: "AI gateway glossary and open-source ecosystem"
description: "Distinguish providers, models, channels and tokens. Compare the responsibilities of a proxy, a gateway platform and a managed service."
---

# Chapter 4: Glossary and the Ecosystem Map

Open any gateway README and the English words hit you in a wave: channel, key, ability, token, quota, fallback, affinity. You know each word, yet together they make no sense.

Let's translate the ones you'll trip over first:

| Term | Plain meaning |
| --- | --- |
| Provider | A vendor offering model APIs: OpenAI, Anthropic, Gemini, DeepSeek, etc. |
| Channel | One upstream config inside the gateway: URL, auth, models, group, weight |
| Upstream key | Credential issued by the provider—an API key or an OAuth account |
| Key pool | A set of keys/accounts rotated with scheduling, limits, disabling, recovery |
| Model alias | A public model name mapped to real models across providers |
| Ability | `(group, model)` → channel mapping used to filter candidates |
| Client token | A virtual key issued by the gateway to callers, often `sk-` prefixed |
| Quota | An allowance in money, tokens, or request count |
| RPM / TPM | Requests per minute / tokens per minute |
| Fallback | Automatically switching to a backup channel or model after failure |
| Affinity | Pinning a user or session to the same channel/key (sticky sessions) |
| MCP | Model Context Protocol for letting models call external tools and data |

<DemoFrame src="/demos/ecosystem-map.html" title="Interactive demo · Chapter 4" height="620px" />

## The projects fall into several camps

People love putting LiteLLM, New API, and Cloudflare into one comparison table, then feel more confused afterward—because they are not the same kind of thing.

**Camp 1: multi-provider proxies.** Their goal is “one API, a hundred models.” LiteLLM (Python, virtual keys, budgets, cost tracking), Bifrost (Go, low latency, MCP), and Portkey Gateway (TypeScript) live here. Good for engineering teams that want control back in their own hands.

**Camp 2: grown out of traditional API gateways.** Apache APISIX, Kong, Higress, and the Envoy-based Agent Router (formerly Envoy AI Gateway). They already had traffic governance; AI arrived as plugins. Easiest for teams already running one of these gateways.

**Camp 3: enterprise traffic gateways.** AISIX (API7's Rust gateway with semantic routing/caching, guardrails, MCP) and Rainway AI Gateway (BFE-based, control plane and data plane split, EPP for multi-cluster scheduling, Log Reader into Kafka for observability). These think beyond forwarding to large-scale deployment and governance.

**Camp 4: Chinese relay and key-pool platforms.** This camp sits closest to billing and operations:

- **One API**: classic Go relay under MIT—channels, tokens, redemption codes, group multipliers, one binary. Releases stopped at v0.6.10; useful mainly as a baseline now.
- **New API**: evolves One API with Go + Gin + React 19, RelayKit four-protocol translation, channel priority/weight, multi-key pools, channel affinity, subscription/tiered billing, and ClickHouse logs. Licensed AGPLv3 with an attribution clause.
- **Sub2API**: Go + Gin + Ent, Vue 3, PostgreSQL, Redis. It turns Claude/OpenAI/Gemini/Grok subscription accounts into API access for multiple users, with account pools, sticky sessions, and per-user/account concurrency control. Its README explicitly warns of possible upstream terms-of-service violations—keep that warning in view throughout the book.
- **VoAPI**: Go + MySQL/Redis with a JS rule engine, multi-currency, per-channel/per-key RPM/TPM, circuit breaking, log sharding—closer to a gateway-plus-operations platform.

These five represent different faces: One API as the minimal sample, New API for full relay and billing, Sub2API for account-pool scheduling, Rainway for architecture separation, VoAPI for operations extensions. The source-code chapter walks through each.

**Camp 5: SaaS and routers.** Cloudflare AI Gateway does edge caching and limits; Vercel AI Gateway focuses on budgets and a spend API; OpenRouter aggregates hundreds of models under one account; Requesty pitches latency routing and EU residency; TrueFoundry targets enterprise governance. Convenient—but traffic passes through someone else's network.

## 2026 gossip

This neighborhood changes fast. Portkey was acquired by Palo Alto Networks; Helicone joined Mintlify and went into maintenance mode; TensorZero shut down; archgw became Plano after DigitalOcean bought Katanemo; OpenRouter was reportedly being acquired by Stripe. Do not pick projects by star count alone—check license, maintenance activity, and who is paying the bills. Verify features against the latest official repos before quoting them.

## How to read a repo

Do not chew through files from the oldest line forward. Run it first with Docker Compose and send one request. Then trace from the HTTP route through middleware, controller, and service down to the upstream adapter. Next, open the tables: where do channels, keys, tokens, and logs live? Finally, force a 429 or insufficient-balance error and watch the state change. Half the framework becomes familiar after those four steps.

## A few questions

1. Could you explain channel, key, and model ability to a newcomer without stumbling?
2. What is the biggest difference between New API, Sub2API, and Rainway?
3. If you could read only one project's source, which one would you pick and what do you hope to learn?
