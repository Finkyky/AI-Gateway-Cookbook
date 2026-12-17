---
title: "Chapter 15: High Availability, Performance, and Scaling"
seoTitle: "AI gateway performance: streaming and first-token latency"
description: "Separate time to first token from total response time. See how buffering, connection handling and capacity affect streaming clients."
---

# Chapter 15: High Availability, Performance, and Scaling

Traffic suddenly spikes. The model side can still queue, but the gateway falls first. Logs are full of timeouts—or worse, nothing is logged and the frontend just spins.

A high-concurrency gateway has two jobs: do not let one upstream hiccup knock down the business, and do not become a single point of failure yourself. To do either, break latency down first.

<DemoFrame src="/demos/streaming-lab.html" title="Interactive demo · Chapter 15" height="620px" />

## Where latency goes

| Stage | Typical cost | Optimization |
| --- | --- | --- |
| Connection/TLS | Tens to hundreds of ms | Pools, keep-alive, HTTP/2 |
| Auth/rate limits | Local cache < 1ms; Redis 1–5ms | In-process config and token cache |
| Routing | Microseconds to ms | Pre-indexed in-memory tables |
| Pre-consume/logs | DB writes 5–50ms | Async, batching, Redis |
| Upstream TTFT | Hundreds of ms to seconds | Faster channels, caching |
| Streaming | Proportional to output | Flush as received, no buffering |

## Streaming's worst enemy: waiting

Flush each upstream SSE chunk to the client immediately—never wait for the whole response. Slow clients need backpressure; disconnect extremely slow ones if necessary. When a client disconnects, cancel the upstream call and release the concurrency slot. Reverse-proxy buffering settings also belong to this story; the deployment chapter gets concrete.

## Do not use one timeout for everything

Set connect timeout, first-byte timeout, stream-idle timeout, and total duration separately. Cap upstream connections per channel; retries need attempt and time budgets; 400/422 never retry. Timeouts and retries must be logged and billed—no silent swallowing.

## Multi-node consistency

Shared DB for config and logs; Redis for rate limits, concurrency slots, cache, and affinity; identical `SESSION_SECRET` and encryption keys on every node. With Redis sharding, Lua script keys must share a slot or use hash tags. Hot reload uses versions so half the nodes never run new config while the other half runs old config.

## Upgrades and shutdown with some manners

Canary new channels or models to a small group/weight first and watch errors and latency. Failed hot reload keeps the old config; switch atomically only after validation passes. In Kubernetes, set `terminationGracePeriodSeconds` to cover the longest stream: remove from service first, then close connections—do not chop an active stream in half.

## Do not fool yourself with a 10ms mock

Load-test against real providers or high-fidelity mocks with streaming latency, random errors, and 429s. Watch QPS, active connections, p50/p95/p99, TTFT, error rate, CPU/memory, Redis RTT. Separate short requests from long streams; record concurrent streams per core; keep ~2x headroom.

## Failure drills

- Primary upstream 5xx/timeout: fall back automatically; client sees nothing or a clear error.
- Single key 429/401: cool down/disable and switch; never reuse the bad key repeatedly.
- Redis down: limits degrade, cache misses, no avalanche, alert fires.
- Primary DB down: active streams survive, new config paused, alert fires.
- Gateway instance down: load balancer removes it, traffic shifts, sessions and limits survive.

## Before switching languages

Python has a great ecosystem but pays GIL and dependency costs under load; Go is easier for high-concurrency single binaries; Rust has lower latency but slower development. Decide by p99 and ops cost. Optimize caching, pools, async logs, and indexing before rewriting for performance.

## Two questions

1. Why can't one global 60-second timeout serve every request?
2. Why shouldn't load tests use a mock that always answers in 10ms?

::: details One layer deeper: metric definitions

Track TTFT and total duration separately; total duration tells you little about capacity planning for streaming. Gateway overhead = total duration − upstream duration, computed from entry/exit instrumentation—do not blame the gateway for a slow upstream. Capacity is about active streams, not just QPS; long connections consume more resources. Load tests should watch tail latency and timeout rates, not averages.
:::
