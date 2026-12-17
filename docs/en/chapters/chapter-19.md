---
title: "Chapter 19: Testing, Load Testing, and Acceptance"
seoTitle: "Testing LLM gateways across APIs and response modes"
description: "Build a protocol test matrix, compare streaming and regular responses, and separate compatibility failures from capacity issues."
---

# Chapter 19: Testing, Load Testing, and Acceptance

Unit tests pass, integration tests pass, staging looked fine. Twenty minutes after launch, alerts fire: one provider rate-limits, retries pile onto another provider, and the backup channel goes down too.

Before launch, blow up every failure you can imagine. Gateways break in a handful of favorite places: protocol fields misaligned, billing off by a cent, broken streams, Redis down, the whole key pool gone.

<DemoFrame src="/demos/test-matrix.html" title="Interactive demo · Chapter 19" height="620px" />

## Do not test only the happy path

Unit tests target pure functions: SSE parsing, JSON translation, billing math, weighted selection. That is where edge cases live and where tests are easiest to write.

Component tests use a mock upstream HTTP server for a single adapter or middleware. Integration tests run the full path with Docker Compose and a mock upstream. End-to-end uses a small sample against real or staging providers. Load and chaos live in dedicated environments.

## The minimum protocol matrix

- OpenAI Chat / Responses / Anthropic Messages / Gemini.
- Streaming and non-streaming.
- Tool calls, multimodal, long context, reasoning fields.
- 401/403/429/400/422/5xx, timeouts, stream interruption.
- Clients: curl, OpenAI SDK, Anthropic SDK, Claude Code/Codex and friends.

## Billing tests must care about the last cent

Golden cases with fixed input/output tokens must match cost exactly. Concurrent pre-consume: N simultaneous requests must never drive the balance negative. Refund tests: upstream failure/cancel restores balance and marks the log refunded. Also cover streaming without usage, cache token discounts, and tiered expression boundaries.

```go
func TestSettleDelta(t *testing.T) {
  s := NewBillingSession(1000)
  s.PreConsume(300)
  s.Settle(Usage{Input: 100, Output: 200})
  if s.Balance() != 760 {
    t.Fatalf("want 760, got %d", s.Balance())
  }
}
```

## Break things on purpose

- Upstream randomly returns 429/5xx, delays, or cuts streams midway.
- Redis slows or dies; DB connections exhausted.
- One key 401/403; the whole pool dead.
- Kill gateway processes randomly and verify load balancing plus consistent limit counters.
- Client disconnects midway and verify upstream cancellation plus slot release.

## Security tests: do not take the developer's word

Try every endpoint unauthenticated. Test SSRF with private IPs, redirects, DNS rebinding. Try cross-tenant privilege escalation on logs, models, tools. Try rate-limit bypass and concurrency slot leaks. Check logs and responses for leaked keys/PII.

## Load test with real things

Use real providers or high-fidelity mocks with streaming latency and random errors. Vary scenarios: short chat, long input, long output, tool calls, WebSocket. Watch QPS, active connections, p50/p95/p99, TTFT, error rate, CPU/memory, Redis/DB. Step the load up to find the knee and record a capacity baseline.

## Launch acceptance checklist

- [ ] Four-protocol streaming/non-streaming regressions pass
- [ ] Billing golden cases and concurrent refund tests pass
- [ ] Failover and invalid-key drills pass
- [ ] Proxy buffering off and timeout config verified
- [ ] Monitoring, alerts, runbook ready
- [ ] Backup/restore drill passed
- [ ] Security tests and compliance checks complete

## Three questions

1. Design five edge cases for an SSE parser.
2. How do you simulate an upstream that breaks mid-stream and assert client state?
3. What metrics must your load-test report include at minimum?

::: details One layer deeper: traps in test data

Real traffic is dirty: huge contexts, empty messages, odd Unicode, duplicate tool-call IDs, irregular SSE line endings. If you only test clean JSON you wrote yourself, production will teach you quickly. Maintain a small pack of real request samples and run it after every translation change. Billing and translation cases work best as table-driven tests—one row per new rule.
:::
