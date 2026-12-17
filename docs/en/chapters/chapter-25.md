---
title: "Chapter 25: Troubleshooting Handbook"
seoTitle: "Troubleshooting gateway timeouts, 429s and stalled streams"
description: "Start with an error or delay and narrow down the cause using request logs, provider status and proxy settings."
---

# Chapter 25: Troubleshooting Handbook

Three in the morning, the alert goes off. Many people's first instinct is “restart it”, but a restart often erases the crime scene and leaves the same bug waiting half an hour later.

There is a dull but reliable order: grab the `request_id` and read the request log—who sent it, which model, which channel, what status. Find which stage it stalled at. Decide whether it is client, gateway, upstream, or configuration. Then reproduce with one minimal curl and compare against a healthy token or channel.

<DemoFrame src="/demos/troubleshooter.html" title="Interactive demo · Chapter 25" height="620px" />

## 401 and 403: whose fault is it?

| Symptom | Likely cause | Action |
| --- | --- | --- |
| 401 invalid client token | Typo, revoked, expired | Check prefix, hash, status, expiry |
| 403 model not allowed | Token allowlist or group lacks permission | Check `allowed_models` and group abilities |
| 403 IP not allowed | IP allowlist mismatch, or proxy lost real IP | Check trusted proxies and `X-Forwarded-For` |
| Upstream returned 401 and client saw 401 | Gateway passed upstream status through | Return 502 for upstream credential failure and disable the key |

## 429: figure out which limit

Confirm whether it is token RPM/TPM, user quota, global gateway limit, or upstream 429. Read headers and `Retry-After`. If counters disagree across nodes, check Redis key scope, whether a node counts locally, and clock sync. For upstream 429, check whether the key cooled down and whether stray traffic still hits it.

## Timeouts, broken streams, incomplete SSE

Streaming problems are usually proxy and timeout: did the proxy turn off `proxy_buffering`, are timeouts too short, does the gateway wait for the stream to end before returning? Also check whether upstream closes midway—errors can appear after HTTP 200 while the stream continues. When the client disconnects, did the upstream call cancel and the concurrency slot release? Trace from Nginx access log to gateway stream log to upstream request ID.

## Upstream 5xx and provider outages

Determine whether retries were exhausted or the Base URL in config is wrong. Check whether the channel degraded and whether healthy keys were accidentally disabled. Mitigate by switching to backup channels, lowering weights, or disabling the bad channel. Afterwards, review retry budgets and whether health checks are too weak.

## Billing mismatches

Check the token breakdown first: input, output, cache, reasoning, and the estimated flag. Check recent price table updates and effective times. Look for duplicate pre-consume/refund under concurrency and idempotency collisions. Finally align definitions with the provider bill: time window, taxes, requests the provider does not bill but the gateway does.

## Key-pool weirdness

If the whole pool is down, check whether every key is cooling/disabled or out of quota. If a key is banned, check upstream 401/403 and whether a shared egress IP got everyone banned together. If a sticky session pins traffic to a bad key, remove affinity and retry. If periodic probes report success while requests still fail, check whether upstream fakes a 200 for the probe.

## Logs and metrics disagree

Redis and DB quotas diverging usually means local counters are not shared. Missing logs: is the async queue stuck, disk full, ClickHouse write failing? Prometheus slow: check label cardinality. Config differs across nodes: check hot-reload version and `SESSION_SECRET`.

## On-call ticket template

```text
[Symptom] user/time/endpoint/model/request_id
[Impact] single user/tenant/global; reproducible?
[Checked] request logs, gateway metrics, upstream status, redis/db state
[Initial diagnosis] client / auth / limit / routing / pool / upstream / billing
[Mitigation] switch channel, disable key, roll back config, temporary limit raise
[Follow-up] root cause, fix, regression tests
```

## Two questions

1. A user says “responses are slow”—which five places do you check in order?
2. When upstream returns 401, what status should the gateway return to the client?

::: details One layer deeper: make the next incident faster to debug

Give every request a `request_id` that travels from entry log to routing log to upstream headers to settlement log. Classify errors instead of calling everything “internal error”. Log key state changes (key cooling, channel degradation, quota freeze) as events. Turn the ticket template into a log-query entry point. Smoother tools mean fewer people woken at night.
:::
