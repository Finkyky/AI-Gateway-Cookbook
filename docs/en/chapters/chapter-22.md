---
title: "Chapter 22: Real-World Case Studies"
seoTitle: "AI gateway case studies: internal platforms and SaaS"
description: "Compare internal model access with a customer-facing service. See how tenant boundaries, metering and reliability needs change the design."
---

# Chapter 22: Real-World Case Studies

The same gateway parts look different when dropped into different businesses. When reading cases, bring three questions along: how do requests flow? Where does state live? How does failure retreat?

These eight scenarios each have a different center of gravity.

<DemoFrame src="/demos/case-studies.html" title="Interactive demo · Chapter 22" height="620px" />

## 1. Internal unified entry

Departments call models separately and nobody can explain the bill. A gateway centralizes access, connects to corporate SSO/OIDC, sets budgets per department, keeps an audit trail, and redacts sensitive data before egress. Model aliases spare applications from memorizing provider model IDs.

The focus is budget and permissions, not raw performance. Track cost per person, department usage, error rate, and TTFT.

## 2. Multi-provider failover and cost reduction

One model served by two or three providers: fall back automatically when the primary dies, send simple requests to cheap models, cache repeated questions.

The hard part is error classification and retry budgets—if the primary hiccups and retries pile onto the backup, the backup dies too. Compare quality and price on real traffic regularly instead of trusting rate cards.

## 3. Developer API relay platform (New API)

Expose many models as one OpenAI-compatible API, issue tokens, bill by usage, top-ups, plans. Under the hood: New API (Go + React + MySQL/PG + Redis + optional ClickHouse).

Worth studying: channel priority and weights, multi-key pools, channel affinity, token group multipliers, plans and redemption codes. Respect AGPLv3 obligations; do not strip the UI attribution or source link.

## 4. Subscription pooling platform (Sub2API)

Several Claude, OpenAI, Gemini, and Grok subscription accounts turned into shared API access. Sub2API uses Go + Vue + PostgreSQL + Redis for account pools, sticky sessions, per-user/account concurrency control, and built-in payments.

Technically worth learning: 401 removes an account from scheduling, 403 counts as entitlement failure, 429 triggers cooldown, and there are two layers of concurrency slots (user and account); platforms are separated by groups.

But this case demands a serious warning: Sub2API's README itself says this may violate upstream terms of service. Using it in the book to teach scheduling does not mean encouraging bypassing risk controls; use it only in compliance with local law and provider terms.

## 5. Enterprise traffic gateway (Rainway)

Multi-cluster Kubernetes, requiring control/data plane separation, unified scheduling, and observability. Rainway's layout: control-plane API + dashboard manage config; BFE carries traffic; Conf Agent fetches config and triggers hot reload; EPP schedules across clusters; Log Reader sends BFE logs into Kafka, then Doris and Grafana.

Watch config propagation latency, cross-cluster scheduling success, and observability completeness. Multi-key weighted routing, model pricing/RMB quotas, and route fallback are all visible here.

## 6. High-concurrency AI applications

Support, search, and agent platforms with heavy traffic, long streams, and bursts. The pattern: stateless gateway replicas, Redis for limits and concurrency slots, connection pools and warm cache, backup channels.

Scale by active connections, not QPS; separate TTFT from total duration; backpressure slow clients; cancel upstream when the client disconnects. Track active stream count, p99 TTFT, error rate, and concurrent streams per core.

## 7. Private LLM cluster

A company owns GPUs running vLLM or Ollama and needs one entry for auth and quotas. The gateway fronts auth and billing, behind it sit multiple inference endpoints selected by GPU or model (similar to EPP).

Mind inference health checks, queueing and timeouts, model routing, internal token billing, and private audit. Metrics: queue wait, GPU utilization, TTFT, memory, and concurrency.

## 8. Multi-tenant SaaS

Each customer has its own employees, model permissions, budgets, and logs. The core is `tenant_id` threaded through the data model, and gateway auth, limits, billing, cache, logs, and tool permissions all carrying the tenant. Platform admins and tenant admins have separate rights.

The scariest failure here is a dashboard forgetting to filter by tenant. One leak ruins the feature no matter how nice it looks.

## Five more real products: from proxy to operations

The eight scenarios above were about how to build. This section looks at five shipped products and what they turned into product capabilities. Products move fast; verify current details in their official docs.

### 9. Cloudflare AI Gateway: an AI control plane at the edge

Cloudflare puts AI Gateway on its edge network: apps usually change one endpoint to reach multiple model providers, and the official feature list includes caching, rate limiting, retries, model fallback, analytics/logs, and guardrails. Good for teams already on Cloudflare that want a fast unified entry plus observability; the trade-off is traffic passing through a third-party edge.

**What to learn**: Observability, cache, limits, and fallback belong to one control plane, not scattered through app code.

References：[1](https://developers.cloudflare.com/ai-gateway/features/)

### 10. Vercel AI Gateway: a model-access plane attached to deployment

Vercel AI Gateway connects multi-provider routing, observability, and its AI SDK so frontend and full-stack teams can call models through one endpoint and inspect requests, latency, errors, and cost in the platform. It fits apps already on Vercel; evaluate the boundary first if data must stay in your own data center.

**What to learn**: A gateway is not isolated middleware. Connecting it to the SDK, console, and billing makes the developer experience much better.

References：[1](https://vercel.com/i/vercel-ai-gateway-vs-openrouter)

### 11. OpenRouter: turn provider selection into live routing

OpenRouter serves a market where one model is offered by many providers. It combines price, throughput, latency, reliability, and availability into routing, and lets callers sort by price/throughput/latency, restrict providers, and use fallbacks. Its value is not just model aggregation; it turns routing cost into a continuous decision.

**What to learn**: Do not route on unit price alone: include retries, waiting, and failures. Keep the decision explainable and allow manual fallback.

References：[1](https://openrouter.ai/docs/guides/routing/provider-selection)

### 12. Alibaba Cloud AI Gateway: an AI traffic hub from a cloud vendor

Alibaba Cloud AI Gateway puts unified access, token/request/concurrency rate limits, Redis exact cache plus DashVector semantic cache, sensitive-data filtering, and auditing into one layer. It fits teams already on Alibaba Cloud that need model calls under enterprise governance.

**What to learn**: Cache, limits, content safety, and audit can share one traffic entry; document how semantic cache hits and invalidation work.

References：[1](https://www.aliyun.com/product/api-gateway/ai-gateway) · [2](https://help.aliyun.com/zh/api-gateway/ai-gateway/user-guide/ai-cache-1)

### 13. Tencent Cloud AI Gateway: model services as lifecycle resources

Tencent Cloud AI Gateway handles enterprise multi-model access: model-service management, unified entry, routing, failover, key management, quota, and health state. It fits teams already using Tencent Cloud or a cloud-native stack that want AI calls inside existing gateway governance.

**What to learn**: A model service is not a static URL table; it is a lifecycle resource with health, quota, timeout, and key state.

References：[1](https://cloud.tencent.com/document/product/1826/134801)

### Five questions to ask when comparing them

1. Does it primarily solve “getting in” or “running it”?
2. Can bills be split by token, model, tenant, and channel?
3. Are cache and limits global, or configurable per tenant/model/key?
4. When routing fails, can it explain the choice and fall back manually?
5. When data crosses a third party, are logs, redaction, and retention boundaries clear?

## Three questions

1. Pick one case and draw its request path and state storage.
2. Write a reader-facing compliance warning for case 4.
3. Design a load-test scenario matrix for case 6.

::: details One layer deeper: what a case study should contain

A proper case write-up includes: architecture diagram, key configs (channels/routing/limits/billing), capacity and metrics, failure plans, pitfalls, compliance notes. A diagram alone is not a case—readers want to know “why this choice” and “what happened during the incident”.
:::
