---
title: "Chapter 17: From Toy to Product — Production Hardening"
seoTitle: "AI gateway production readiness checklist"
description: "What is missing after the first successful call? Review access controls, billing, monitoring and recovery before launch."
---

# Chapter 17: From Toy to Product — Production Hardening

The minimal gateway from Chapter 16 works great for you. Then a friend tries it for a day and asks:

“Why can't my key see usage?”
“Why was there no warning when I went over quota?”
“How do I know a channel is down?”
“Can each colleague get a different key?”
“Can you add a console so I stop editing code?”

None of these are strange. A prototype solves “can forward”; a product solves “safe to share, safe to charge, and not paging you at 3 a.m.” Do not rewrite everything—fill in modules one by one.

<DemoFrame src="/demos/production-checklist.html" title="Interactive demo · Chapter 17" height="620px" />

## Hook up users and tokens

Replace the env-var `CLIENT_KEY` with database tokens (details in Chapter 6): users, groups, expiry, quota, model allowlists, IP restrictions. Ship the smallest loop first: create user → create token → call with token → record usage.

Show plaintext only once and store a hash; disabling must take effect immediately—clear the cache.

## Hook up pools and health checks

Grow a single channel into a channel table plus a multi-key table. Give each key `active / cooling / disabled` states and write failure classifications back. Start with round robin or weighted; add health scores, priorities, and sticky sessions once real traffic and metrics exist.

Probe only keys that need recovery. Probing every key every minute costs money too—probes are real requests.

## Do not postpone billing to the end

Pre-consume before the request, settle and refund afterward. Start with fixed model, group, and cache ratios. Store a price snapshot and token breakdown per usage row, so when a user asks “why was I charged this much?”, you can pull up the exact request.

## Console and hot reload

Do not make the first console pretty—make it useful: channel CRUD, channel test, token management, usage views. Config updates carry versions; nodes poll or refresh after a Redis notice. Failed validation keeps the old config; never break production with a bad edit.

Key exports and global multiplier changes need confirmation and audit logs.

## Logs, audit, and alerts

Write request logs asynchronously in batches and redact sensitive fields. Record admin actions in an audit log. Configure at least four alerts: abnormal error rate, upstream failures, balance/budget anomalies, and Redis down. Each alert should point to an action.

## Plugins: do not fork core for everything

When customers want custom billing or request rewriting, a release per request is not sustainable. Build a JS task plugin or rule engine—New API ships JS async task plugins, VoAPI uses an ES5/ES6 rule engine for custom rules.

Plugins need three guards: timeout and memory limits, restricted network access, version/signature validation. Plugin actions must also appear in logs and billing, or incidents become untraceable.

## Multiple nodes

Share the primary DB and Redis; every node uses the same `SESSION_SECRET` and encryption keys. Keep the data plane stateless; sticky sessions go in Redis, not local memory. Upgrades should support rolling releases and graceful restarts.

## An unglamorous roadmap

| Stage | Goal | What must exist |
| --- | --- | --- |
| MVP | Validate with one team | Streaming proxy, client token, single upstream |
| Internal beta | Small shared use | Channel table, model mapping, basic limits, logs |
| Public beta | Safe for outsiders | Multi-user, billing, budgets, pools, console |
| Production | Stable operations | HA, alerts, audit, backups, load tests, compliance |

## Three questions

1. Which three modules are missing between your prototype and a public beta?
2. If a plugin times out or crashes, how does the gateway isolate it?
3. After hot reload on multiple nodes, how do you confirm all nodes agree?

::: details One layer deeper: plugin and hot-reload traps

Config hot reload needs schema validation and version comparison; the terror is half the nodes on new config and half on old. Run plugins in a separate process or sandbox with CPU/memory/egress limits, and record plugin execution in the request log. Async task plugins also need retry, idempotency, and status lookup—never fire and forget.
:::
