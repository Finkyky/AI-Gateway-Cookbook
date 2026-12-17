---
title: "Chapter 13: Security, Risk Control, and Compliance"
seoTitle: "AI gateway privacy and log redaction"
description: "Identify sensitive request data and decide which details to keep for support, oversight and operational troubleshooting."
---

# Chapter 13: Security, Risk Control, and Compliance

Security incidents rarely open with “we were hacked”. They open with “we thought only the internal network could reach that”.

An AI gateway is especially attractive: every upstream key sits in its pocket, everyone's prompts and model replies pass through it, and the admin console can edit channels, multipliers, and export data. Thinking through “who will attack us and how” beats memorizing security buzzwords.

| Who | How they may attack | Main defense |
| --- | --- | --- |
| Unauthorized outsider | Stolen keys, API flooding, credential stuffing | Token checks, rate limits, IP allowlists, 2FA |
| Authorized tenant | Reading others' data, calling forbidden tools | Tenant isolation, tool ACLs, log redaction |
| Insider | Exporting keys, editing prices, reading logs | RBAC, audit logs, double confirmation |
| Upstream provider | Malformed or malicious responses | Response validation, fallbacks, moderation |
| Supply chain | Malicious plugins, vulnerable dependencies | Plugin sandboxes, dependency audits, least privilege |

<DemoFrame src="/demos/security-ssrf.html" title="Interactive demo · Chapter 13" height="620px" />

## Guard keys like bank cards

Encrypt upstream keys at rest; keep the master key in env vars or KMS, never in the database and never in Git. The UI shows only a prefix or fingerprint—no plaintext download; exports require approval and audit.

Support rotation: add the new key, canary, then remove the old one. Never let `Authorization`, `api_key`, or similar fields show up in logs, errors, or traces—we already saw one incident caused by logging a key.

## SSRF: do not let the gateway browse your intranet for strangers

Upstream URLs, callback URLs, and user-supplied image URLs can all be abused for SSRF. Check in order:

- Allow only HTTP/HTTPS; block `file://` and friends.
- Resolve DNS and reject private, loopback, and link-local addresses.
- Keep upstream hostnames in an admin-managed allowlist; do not let regular users type arbitrary URLs.
- Limit redirects and redirect targets.

```go
u, err := url.Parse(raw)
if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
  return errors.New("invalid url scheme")
}
ips, _ := net.LookupIP(u.Hostname())
for _, ip := range ips {
  if ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
    return errors.New("private address blocked")
  }
}
```

## Content safety is not a filter plugin

On input: redact PII, filter prohibited content, detect prompt injection. On output: moderation, command and link risk checks. Unified prompt templates and decorators constrain model behavior.

But be honest: guardrails reduce risk, they do not guarantee safety. A hidden instruction in a web page may trick a model into calling a tool it should not; models also hallucinate. High-risk businesses still need human review and application-level validation.

## Abuse prevention is about users, not only outsiders

Sudden bursts, suspicious IPs, and unusual model mixes deserve anomaly detection. On stolen keys: revoke tokens, block IPs, alert, freeze billing. Resale and sharing detection can use behavior patterns, concurrency anomalies, and headers—but do not false-positive normal multi-device use.

One more floor: do not use key pools to bypass provider risk controls. That is a compliance issue, not just a technical one—Chapter 26 goes deeper.

## Data and business compliance

Data residency depends on deployment region and providers matching. Define retention for logs, request bodies, and bills. Do not store raw prompts by default; redact if you do. TLS in transit; encrypt storage and backups.

Business side too: do provider terms allow resale, sharing, automated access? Public generative-AI services may require filing, real-name verification, content safety, and log retention. Invoices and refunds must match billing. Customer contracts should state data usage and liability boundaries.

## Pre-launch checklist

- [ ] Token hashing, rate limits, expiry, revocation
- [ ] Upstream key encryption and UI masking
- [ ] SSRF protection and URL allowlist
- [ ] RBAC and audit logs
- [ ] No plaintext keys/raw prompts in logs
- [ ] Content moderation and PII redaction
- [ ] Backup restore drilled
- [ ] Dependency scanning and red-team testing

## Two questions

1. Draw the attacker's path after a token leaks. At which points can the gateway stop them?
2. If user-supplied image URLs are mandatory, how do you prevent SSRF?

::: details One layer deeper: secure defaults

Choose fail-closed vs fail-open per feature: auth and balance fail-closed; metrics and cache may fail-open. Admin APIs and data-plane APIs should listen separately or at least use separate auth, with admin sources restricted by IP. Keep the encryption master key away from database backups, and support versioned rotation. For supply chain: pin dependencies, scan images, limit plugin permissions—do not give third-party scripts full access.
:::
