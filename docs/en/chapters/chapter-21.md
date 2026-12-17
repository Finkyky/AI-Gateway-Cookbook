---
title: "Chapter 21: Choosing a Gateway — Build, Buy, or Extend"
seoTitle: "Build, buy or extend an AI gateway?"
description: "Compare customization, staffing, delivery time and ongoing costs. Use a weighted scorecard to see which priorities change the choice."
---

# Chapter 21: Choosing a Gateway — Build, Buy, or Extend

The selection meeting ends in the usual standoff: the platform team recommends self-hosting, ops recommends SaaS, the boss asks “why can't developers just call with a key?” Everyone is right—about different questions.

Do not compare products yet. Turn requirements into a question list and make candidates answer it:

- Which providers and protocols—Chat, Responses, Claude, Gemini, Realtime?
- What traffic volume, peak concurrency, and typical stream duration?
- Key pools, multi-key, subscription accounts? Are compliance risks understood?
- Multi-tenancy, billing, payments, plan operations?
- May data leave the network? Log retention and audit requirements?
- Team language stack and Kubernetes/ops skills?
- MCP/Agent gateway, SSO/SCIM requirements?

<DemoFrame src="/demos/selection-scorecard.html" title="Interactive demo · Chapter 21" height="620px" />

## The math for each path

| Option | Upfront cost | Long-term cost | Risk |
| --- | --- | --- | --- |
| Open-source self-hosted | Servers + engineering + ops | Mostly headcount; deep customization | You own security, upgrades, incidents |
| Commercial/enterprise | License + integration | Support and SLA, full features | Vendor lock-in, high fees |
| Managed SaaS | Lowest start | Usage fees, possible markup | Data residency, third-party dependency |
| Extend existing API gateway | Plugin development | Reuse team skills | AI features may trail dedicated gateways |

When calculating TCO, include the humans woken up at night—not just server bills.

## Licenses are hard constraints

| License | What you take on | Examples |
| --- | --- | --- |
| MIT | Keep copyright notice; closed-source commercial use allowed | LiteLLM core, One API |
| Apache-2.0 | Keep notices, patent grant; closed-source allowed | Bifrost, APISIX, Rainway |
| LGPL-3.0 | Modifications to the library must be shared (evaluate linking boundary) | Sub2API |
| AGPLv3 | Modified network services must publish source; check additional terms | New API |

If your company bans AGPLv3, either buy a commercial license or pick another project. Bring legal into selection, not after launch.

## Give every candidate the same exam

The evaluation list can be long, but real acceptance boils down to two things: **requests complete, failures are survived.**

- Providers and protocols: native support, streaming, tool calls.
- Routing and scheduling: priority, weights, fallback, affinity, pools.
- Limits and billing: RPM/TPM/concurrency, pre-consume/settle, ratios, plans, reconciliation.
- Security: key encryption, RBAC, SSRF, audit, moderation.
- Identity: OAuth/OIDC, SAML SSO, SCIM, 2FA/Passkey.
- Observability: log export, OTel, Prometheus, dashboards.
- Extensibility: plugins/rule engine, webhooks, APIs.
- Operations: deployment shapes, multi-node, backups/upgrades, docs.

Feed every candidate the same request set and the same failure scenarios (429, timeout, stream break). Results beat slides.

## What if you already have API gateways?

If the team already runs Kong, APISIX, or Higress, putting AI traffic under existing governance is natural. Plugins can handle unified entry and auth first, but may be weak on token billing, streaming translation, and complex key pools. A common path is plugins first, then evaluate a dedicated AI gateway later.

## Common blunders

Choosing by stars without checking license and maintenance; judging capacity from mocks; discovering proxy buffering in production; small teams building multi-tenant billing + payments + pools immediately; treating a key pool as a way around provider risk controls.

## Two questions

1. What are your team's top three evaluation dimensions, and why?
2. If your company bans AGPLv3, how does your shortlist change?

::: details One layer deeper: running a reliable selection test

Prepare an acceptance script: run the same model request in four protocols, streaming and non-streaming; inject 429, timeout, stream break, and insufficient balance; observe logs, billing, retries, and alerts. Score every candidate against the same script and record version, deployment, license, and measured p99. “High performance” on a slide does not count; the script result does.
:::
