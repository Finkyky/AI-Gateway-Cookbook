---
title: "Chapter 20: Source-Code Reading Guide"
seoTitle: "Reading open-source AI gateway code"
description: "Trace one request through routing, protocol conversion and billing. Compare where open-source projects implement each step."
---

# Chapter 20: Source-Code Reading Guide

The first time you open New API or LiteLLM, thousands of files hit you at once, and you want to close the tab.

Do not chew through source from the oldest file forward. Run it, send one request, and read the logs. Trace from the HTTP route through middleware, controller, and service down to the upstream adapter. Then open the tables: where do channels, keys, tokens, and logs live? Finally force a 429 or insufficient balance and watch state change. After those four steps, half the framework feels familiar.

Here are several representative projects and where to look.

<DemoFrame src="/demos/source-map.html" title="Interactive demo · Chapter 20" height="620px" />

## One API: the minimal sample

Go single binary with an embedded frontend; small, direct modules: `router/`, `controller/`, `middleware/`, `model/`, `relay/`. The core is channels, tokens, group multipliers, and retries. Good to see how small a relay can be. Note releases stopped at v0.6.10; for the evolved version read New API.

## New API: relay and billing made complete

Backend Go + Gin, frontend React 19. Key spots:

- `middleware/distributor.go`: request dispatch, extracting token, model, group.
- `service/channel_select.go`, `model/channel_cache.go`, `model/channel_constraint.go`: channel selection, priority, weighted random, multi-key, affinity, constraint filtering.
- `relay/` and `relaykit/`: four-protocol translation and upstream adapters.
- `service/billing_session.go`, `service/tiered_settle.go`, `pkg/billingexpr`: pre-consume, settle, tiered expressions.
- `plugins/tasks/`: JS async task plugins.
- `service/channel_affinity.go` and its settings: channel affinity.

The Ability table indexes `(group, model)` to channels, accelerated by in-memory caches. Deployment can use SQLite/MySQL/PostgreSQL + Redis + optional ClickHouse logs.

## Sub2API: account pools and concurrency control

Go + Gin + Ent, Vue 3 frontend, PostgreSQL 15+, Redis 7+, LGPL-3.0. Look under `backend/internal/{config,model,service,handler,gateway}`.

Focus on `gateway/` for forwarding and account selection; `service/` for auth, billing cache, scheduling, concurrency, OAuth, and usage tracking. Scheduling uses sticky sessions and load awareness; `ConcurrencyService` manages per-user and per-account slots. Platform adapters cover Claude, OpenAI, Gemini, Antigravity, and Grok, with both OAuth and API-key accounts. It also ships `RunModeStandard` (billing on) and `RunModeSimple` (internal simplified mode).

Excellent for studying account pools, sticky sessions, and concurrency slots. Also remember its README is explicitly for technical learning/research and warns about upstream ToS risk.

## Rainway AI Gateway: control plane and data plane split

Its components separate cleanly, good for enterprise architecture study:

| Component | Role |
| --- | --- |
| AI Gateway API | Control plane: policy/config changes, storage, distribution, bundled dashboard |
| BFE | Data plane: traffic forwarding and access control |
| Conf Agent | Fetches config and triggers hot reload |
| EPP | Scheduler (llm-d-router based) for multi-cluster endpoint selection |
| Log Reader | Reads BFE access logs into Kafka |
| Observability stack | Kafka + Doris + Grafana (optional Compose profile) |

Flow: dashboard edits config → control-plane API → Conf Agent → BFE hot reload. Features include multi-key weighted routing across clusters, model pricing/RMB quotas, and routing fallback.

## A few more, quickly

**LiteLLM**: Python proxy; follow proxy entry → router picking a deployment for a model group → provider adapters. Its provider coverage and `config.yaml` style are worth learning; benchmark high-concurrency performance yourself.

**Bifrost**: Go, focused on latency and MCP. Inspect provider adapters, fallback, MCP gateway, usage stream.

**APISIX AI**: Lua plugins; focus on `ai-proxy`, `ai-proxy-multi`, and how limit/moderation plugins attach to routes.

**Higress**: Envoy + Istio; inspect Wasm plugins and K8s-native model routing config.

**VoAPI**: Go + MySQL/Redis; look at the JS rule engine, channel RPM/TPM, circuit breaker, proxy config, log sharding, and operations modules—a good model of gateway + operations console in one.

## Side-by-side

| Project | Language | Architecture | Scheduling/pool | Billing | Protocols/plugins |
| --- | --- | --- | --- | --- | --- |
| One API | Go | Single binary | Channel groups, retries | Ratios, redemption | OpenAI-compatible |
| New API | Go + React | Gin + RelayKit | Priority, weight, affinity, multi-key | Plans, tiered, cache | Four protocols |
| Sub2API | Go + Vue | Gin + Ent | Account pool, sticky, slots | Token billing, payments | Claude/OpenAI/Gemini/Grok |
| Rainway | Go + BFE | Control/data plane split | EPP multi-cluster, multi-key weights | Pricing, RMB quota | Multi-provider routing |
| LiteLLM | Python | Proxy + SDK | Routing, fallback | Budgets, spend | 100+ providers |
| VoAPI | Go | Monolith + ops | RPM/TPM, breaker | Multi-currency, tiered | Rule engine |

## Three questions

1. In New API, which files and states does a 429 request touch?
2. How do Sub2API's sticky sessions compare with New API's channel affinity?
3. What problem does Rainway's control-plane/data-plane split solve?
