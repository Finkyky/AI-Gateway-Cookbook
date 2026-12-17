---
title: "Chapter 3: Inside an AI Gateway — Architecture"
seoTitle: "AI gateway architecture: control plane vs data plane"
description: "Trace a configuration change and a live request to see what the control plane, data plane, database and Redis each do."
---

# Chapter 3: Inside an AI Gateway — Architecture

Picture an AI gateway as a parcel sorting center.

Every day, countless packages (requests) arrive from everywhere. Each one gets checked, weighed, tested against size limits, then routed to a transfer gate with a new shipping label and sent onward. When volume grows, the center opens more windows—but it cannot let every window keep its own private address book, or chaos follows.

Gateways work the same way. They come in two layers: the **control plane** decides how rules and configuration change, and the **data plane** handles the flood of requests at speed.

The control plane is the console, database, and config management: channels, keys, model mappings, users, pricing, routing rules. The data plane is the part that actually carries traffic: auth, rate limits, routing, forwarding, streaming, pre-consume, logging. Separating them pays off immediately: the control plane can be slow to change; the data plane must scale horizontally and stay as stateless as possible, with state in the database and Redis instead of process memory.

<DemoFrame src="/demos/architecture-map.html" title="Interactive demo · Chapter 3" height="620px" />

## The path of one request

```text
POST /v1/chat/completions
  → parse request
  → verify client token (who, which models)
  → rate-limit checks (RPM / TPM / concurrency / quota)
  → model mapping and routing (group → priority → weight)
  → pick an upstream key from the pool
  → protocol adaptation (unified → upstream format)
  → pre-consume quota
  → call upstream and stream the response
  → settle / refund
  → write usage logs, metrics, audit
```

In a prototype you can write that line top to bottom inside one function. In production, every step needs a plan for “what if this times out, fails, or the client disconnects?”

## Eight parts, each with a job

| Part | Question it answers | Output |
| --- | --- | --- |
| Access & translation | How clients talk vs how upstreams understand | Unified request/response |
| Auth & permissions | Who is calling, what they may use | User/token/group |
| Limits & quota | How many requests, tokens, concurrency | Pass or 429 |
| Routing | Which model, which channel | Target channel |
| Key pool | Which upstream key | Usable credential and retry path |
| Billing | How much was used, how much to charge | Pre-consume, settle, refund |
| Observability | What happened, what did it cost | Logs, metrics, traces |
| Guardrails | Any abuse or leakage | Block, redact, audit |

Projects name these differently. New API says channels/tokens/billing; Sub2API says accounts/groups/concurrency slots; Rainway splits into control-plane API, BFE data plane, and EPP scheduling. Different names, same jobs.

## Where the gateway sits

The most common shape is a standalone reverse proxy: one process or container, and apps just change the base URL. Variants include a Sidecar next to the app, a Kubernetes Gateway/Ingress entry, an edge node on a CDN for caching and light filtering, or a plugin on Kong/APISIX/Higress.

If your company already runs a unified API gateway, plugins are usually the shortest path. But plugin mode may lag dedicated gateways on token billing, complex key pools, and streaming translation—we will dig into that when choosing a stack.

## Meet the data model

Six things cover most of it: Provider (vendor type), Channel (one upstream config), Key (upstream credential), Ability/Model Mapping (`(group, model)` → channels), Client Token (credential issued to callers), and Usage Log (one row per request).

Read any gateway's source and you will find its tables orbit these same six things.

## What if the gateway itself dies?

Run at least two data-plane instances behind a load balancer. Keep rate-limit counters, concurrency slots, caches, and affinity mappings in Redis; keep config and logs in the database. All nodes need the same `SESSION_SECRET` and encryption keys, or sessions and encrypted fields become unreadable when traffic moves to another node. Give config changes a version and hot reload so upgrades do not restart every instance at once.

Have a degradation plan too: if the gateway is fully down, critical traffic uses a backup entry or a temporary bypass, and rollback of the last config is fast.

## Which language?

- **Go**: high concurrency, single binary, easy deploys. New API, Sub2API, VoAPI, and Bifrost take this route.
- **Python**: richest model ecosystem and fast to write; LiteLLM and MLflow Gateway use it, but watch interpreter and dependency overhead under load.
- **Rust**: great performance and memory safety at higher development cost; AISIX lives here.
- **Lua/plugins**: reuse APISIX or Kong directly; complex logic is limited by the host.
- **C++/Envoy**: top performance and cloud-native traits with a steep customization and ops curve—Rainway on BFE, Agent Router on Envoy.

## Wrapping up

By now you should be able to sketch the map: the control plane edits config, the data plane runs the pipeline; requests go through auth, limits, routing, key pool, translation, billing, and logs; deployment shapes and languages each trade off something.

## Try answering

1. Draw your current call path. Which logic really belongs inside a gateway?
2. If Redis goes down, which gateway features break? Is there a minimum viable fallback?
3. When choosing a language, do you care most about performance, ecosystem, or what your team already runs?

::: details One layer deeper: the data-plane latency budget

Added latency comes from TLS handshakes (reuse connections), cached auth checks, Redis RTT for rate limits, routing computation, pre-consume, and log writes. Keep static config in process memory and refresh by version instead of querying the database on every request. Pre-consume and log writes can be async/batched, but balance deduction must stay consistent (Redis Lua or DB transactions). Measure p99 and full request time, not just forwarding; for streaming, track TTFT and gateway time before the first byte separately.
:::
