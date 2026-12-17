---
title: "Chapter 12: Observability and Operations"
seoTitle: "Monitoring AI gateways: latency, errors and traces"
description: "Use latency percentiles, error rates and request logs together to distinguish slow model responses from gateway delays."
---

# Chapter 12: Observability and Operations

“Users say it's slow.”
The on-call engineer opens the logs and finds one line: `200 OK`, 42 seconds. Metrics say 100% success. Which upstream? How long did the gateway itself take? Did the stream break midway? Which model? What did it cost? Nobody knows.

That is what missing observability looks like. A gateway must answer three questions: **what is happening, why is it slow, and where is the money going.** Logs, metrics, and traces—you need all three.

<DemoFrame src="/demos/observability.html" title="Interactive demo · Chapter 12" height="620px" />

## At minimum, record these

Request volume, success rate, error classes (client, gateway, upstream, rate limit); token usage split by input/output/cache and grouped by model, tenant, channel; latency broken into TTFT, total duration, upstream time, gateway overhead; cost per request and cumulative; plus pool health—which keys are cooling and how often they fail.

## Three log types, three jobs

| Log | Contents | Purpose |
| --- | --- | --- |
| Access log | Status, latency, routing result, channel, key, tokens, cost | Debugging and billing |
| Usage log | User, token, model, token breakdown, amount | Bills and reports |
| Audit log | Who changed channels, tokens, pricing, permissions | Security and compliance |

Keep field names consistent: `request_id`, `tenant_id`, `user_id`, `token_id`, `channel_id`, `key_id`, `model`, `status`, `latency_ms`, `ttft_ms`, `usage`. Later, one `request_id` should let you walk the entire chain.

## Do not let logs kill the primary database

At scale, logs outgrow business data by orders of magnitude. A common split puts config and billing in the primary database and logs in ClickHouse (New API supports `LOG_SQL_DSN`), with day/week/month sharding and retention limits (VoAPI supports log sharding). Write asynchronously in batches; log failures can retry, but never slow the request hot path.

## Metrics and alerts

```text
gateway_requests_total{model,channel,status}
gateway_tokens_total{model,type}
gateway_request_duration_seconds{model,channel}
gateway_ttft_seconds{model,channel}
gateway_billing_quota_total{tenant,model}
```

Alerts should not just ring. Error rate, p99 spikes, TTFT regression, repeated channel failures, Redis/DB issues, abnormal budget burn—all deserve alerts, but each should map to an action: switch channel, scale up, roll back, call the provider. Otherwise people stop reading them.

## Tracing

Give every request a trace with spans for gateway entry, auth, rate limits, routing, upstream call, and settlement. Follow OpenTelemetry GenAI semantic conventions where possible (the spec evolves—check the docs). Put `trace_id` in logs so logs, metrics, and traces link together.

## Dashboards and cost attribution

Dashboards show requests, tokens, and spend over time; rankings by tenant, user, token, model, channel; cache hit rate, average TTFT, channel success rate. Export CSV or APIs for finance and BI—do not trap the data inside the gateway's own UI.

## Privacy in logs

Do not log full prompts and responses by default. Debug logging needs explicit switches, retention limits, and permissions. Redact PII and keys, and audit access to logs. Some customers require “do not store request bodies”; make that a per-tenant setting instead of a global binary.

## How real projects do it

New API provides usage/cost dashboards, call and audit logs, and optional ClickHouse logging. Rainway's Log Reader sends BFE access logs to Kafka, then Doris, with pre-provisioned Grafana dashboards. VoAPI uses log sharding and operations analytics for multi-currency reporting.

## Two questions

1. To answer “why was it slow at 3 p.m. yesterday?”, which metrics and logs do you need?
2. What three fields should never appear in logs?

::: details One layer deeper: sampling and label cardinality

Full tracing is expensive at scale; sample by ratio, but capture all errors and slow requests. Control Prometheus label cardinality: never put `request_id` or user IDs in labels—those belong in logs and traces. Tenant dashboards must filter by permission so tenant A cannot see tenant B's usage. Budget alerts should distinguish soft reminders from hard blocks; do not let the first notice arrive at 100%.
:::
