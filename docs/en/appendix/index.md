---
title: Appendices
description: Glossary, protocol and error cheat sheets, config templates, project list, exercise hints, lab setup, and teaching guide.
---

# Appendices

## Appendix A Glossary

| Term | Chinese | Meaning |
| --- | --- | --- |
| Channel | 渠道 | One upstream config: URL, auth, models, group, priority |
| Upstream key | 上游 Key | Credential issued by a provider |
| Key/account pool | 号池 | Stateful pool of keys/accounts with scheduling |
| Ability | 能力 | `(group, model)` → channel mapping |
| Client token | 令牌 | Virtual key issued by the gateway to callers |
| Quota | 配额 | Allowance in tokens, money, or requests |
| Ratio / multiplier | 倍率 | Pricing multiplier |
| Pre-consume | 预扣 | Reserve/deduct before the request |
| Settle | 结算 | Adjust charge by actual usage |
| Fallback | 回退 | Switch to backup on failure |
| Affinity | 亲和 | Sticky routing to the same channel/key |
| RPM / TPM | 请求/Token 限流 | Rate limits per minute |
| TTFT | 首字延迟 | Time to first token |
| MCP | — | Model Context Protocol for tool/data access |

## Appendix B Protocol field cheat sheet

| Concept | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| Path | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| System prompt | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversation | `messages` | `input` | `messages` | `contents[].parts` |
| Max output | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| Tools | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

> Fields evolve with API versions—always check official docs before integrating.

## Appendix C Error code cheat sheet

| Status | Meaning | Gateway handling |
| --- | --- | --- |
| 400 / 422 | Invalid request | Return as-is; never retry |
| 401 | Invalid token/credential | 401 for client token; 502 for upstream credential and disable key |
| 402 | Insufficient balance | Tell user to top up or reject |
| 403 | Forbidden | Check model allowlist, group, upstream permissions |
| 404 | Model/path missing | Check model mapping or channel config |
| 408 / 504 | Timeout | Retry another channel (careful after bytes sent) |
| 429 | Rate limited | Return 429 + `Retry-After`; for upstream, cool down key |
| 5xx | Upstream error | Degrade channel and retry elsewhere |

## Appendix D Config templates

**Channel config (conceptual)**

```yaml
channels:
  - name: openai-primary
    provider: openai
    base_url: https://api.example.com
    group: default
    priority: 10
    weight: 3
    keys:
      - ${OPENAI_KEY_1}
      - ${OPENAI_KEY_2}
    models: [gpt-4.1-mini, gpt-4.1]
```

**Token config (conceptual)**

```json
{
  "name": "team-chat",
  "group": "default",
  "quota_limit": 500000,
  "expires_at": "2027-01-01T00:00:00Z",
  "allowed_models": ["gpt-4.1-mini"],
  "rpm_limit": 60,
  "tpm_limit": 100000
}
```

**Routing and fallback (conceptual)**

```yaml
route:
  model: my-chat
  tiers:
    - priority: 10
      channels: [openai-primary]
    - priority: 5
      channels: [anthropic-backup]
  retry:
    max_attempts: 2
    on: [429, 500, 502, 503, 504]
```

**Docker Compose is in Chapter 18.**

## Appendix E Project list

| Project | Repo / link | License | Positioning |
| --- | --- | --- | --- |
| LiteLLM | github.com/BerriAI/litellm | MIT core | Multi-provider proxy, budgets |
| Bifrost | github.com/maximhq/bifrost | Apache-2.0 (check repo) | Low-latency Go gateway, MCP |
| Portkey Gateway | github.com/Portkey-AI/gateway | MIT | Routing, guardrails, MCP |
| Agent Router (formerly Envoy AI Gateway) | theagentrouter.ai | Apache-2.0 | Envoy-based AI routing |
| Apache APISIX AI Gateway | apisix.apache.org/ai-gateway | Apache-2.0 | Plugin-based AI gateway |
| Kong AI Gateway | developer.konghq.com | OSS + commercial | AI capabilities on API gateway |
| Higress | higress.ai | Apache-2.0 | Cloud-native AI gateway |
| AISIX | github.com/api7/aisix | Apache-2.0 | Rust AI gateway |
| One API | github.com/songquanpeng/one-api | MIT | Classic relay |
| New API | github.com/QuantumNous/new-api | AGPLv3 | Four-protocol relay + billing/ops |
| Sub2API | github.com/Wei-Shaw/sub2api | LGPL-3.0 | Subscription account pools (ToS warning) |
| Rainway AI Gateway | github.com/rainway-ai-gateway/ai-gateway | Apache-2.0 | BFE control/data plane |
| VoAPI | github.com/VoAPI/VoAPI | Check repo | Rule engine + operations |
| Cloudflare AI Gateway | cloudflare.com/products/ai-gateway | Managed | Edge caching and governance |
| Vercel AI Gateway | vercel.com/docs/ai-gateway | Managed | Budgets/BYOK |

## Appendix F Recommended reading and communities

- Official docs and GitHub Releases of each project (versions, licenses, changes).
- OpenTelemetry GenAI semantic conventions.
- MCP specification and A2A documentation.
- DeepWiki or source docs for New API, Sub2API, and Rainway.
- Industry reports and acquisition news; revisit selection conclusions periodically.

## Appendix G Exercise hints

- **Ch1**: unified entry, token billing, multi-provider and centralized governance; small scale may not need a gateway.
- **Ch2**: system prompt placement differs; tokens ≠ characters; stream errors can occur after HTTP 200.
- **Ch5**: reject or explicitly degrade untranslatable requests; reassemble tool-call arguments across events.
- **Ch6**: client tokens must not leak upstream keys; cache/limits/logs/affinity need tenant scope.
- **Ch8/9**: sticky sessions for multi-turn/cache; clear affinity and reselect on pinned-key failure; skip cooling/disabled keys.
- **Ch11**: pre-consume conservatively by max output, settle by actual usage; concurrency needs idempotency and transactions/Lua.
- **Ch13**: SSRF checks scheme, resolved IPs, and redirects; logs must not contain plaintext keys.
- **Ch25**: upstream 401 → return 502 and disable key; start debugging from `request_id` and the trace.
- **Ch26**: lawful own-key rotation ≠ shared/stolen accounts; public services need filing, real-name, content safety.

## Appendix H Lab setup

- Tools: Node.js 20+, Go 1.22+, Docker + Docker Compose, curl.
- Book site: run `npm install`, `npm run dev` at repo root; open `http://localhost:5173`.
- Minimal gateway lab: create `server.mjs` from Chapter 16 and set upstream env vars.
- Real-project lab: start a project with its official Compose (e.g. New API or Rainway), verify with curl/SDK.

## Appendix I Teaching guide

| Sessions | Content | Homework |
| --- | --- | --- |
| 1–2 | Ch 1–2 + demos | Explain gateway value; inspect SSE/protocols |
| 3–4 | Ch 3–4 | Draw architecture; map project ecosystem |
| 5–8 | Ch 5–6 | Write one adapter; design token tables |
| 9–12 | Ch 7–9 | Implement Redis limiter and key-pool scheduler |
| 13–15 | Ch 10–12 | Add cache, billing, log dashboards |
| 16–18 | Ch 13–15 | Security tests, load tests, failure drills |
| 19–20 | Ch 16–17 | Build minimal gateway and harden it |
| 21–24 | Ch 18–21 | Deploy, test, write selection report |
| 25–26 | Ch 22–27 + appendices | Case postmortems, compliance plan |
