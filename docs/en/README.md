# AI Gateway Cookbook

![AI Gateway Cookbook preview](../public/og.png)

[![PDF](https://img.shields.io/badge/PDF-7%20languages-success)](#-ebook) [![Read online](https://img.shields.io/badge/%F0%9F%8C%90_Read%20online-finkyky.github.io-blue)](https://finkyky.github.io/AI-Gateway-Cookbook/en/) [![GitHub stars](https://img.shields.io/github/stars/Finkyky/AI-Gateway-Cookbook?style=social)](https://github.com/Finkyky/AI-Gateway-Cookbook) [![Release](https://img.shields.io/github/v/release/Finkyky/AI-Gateway-Cookbook)](https://github.com/Finkyky/AI-Gateway-Cookbook/releases) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](../../LICENSE) [![Languages](https://img.shields.io/badge/languages-7%20%28zh%20%2F%20en%20%2F%20zh--TW%20%2F%20ja%20%2F%20ko%20%2F%20es%20%2F%20pt--BR%29-informational)](#-languages)

[简体中文](../../README.md) · **English** ← current · [繁體中文](../zh-TW/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/en/) · [Getting started](https://finkyky.github.io/AI-Gateway-Cookbook/en/guide)

> First time here? Open **[Getting started](https://finkyky.github.io/AI-Gateway-Cookbook/en/guide)** and let Xiao Guan suggest the shortest reading path and matching demos for your goal.

**Keywords**: AI gateway · LLM gateway · API gateway · key pool · model routing · OpenAI-compatible · Anthropic · Gemini · New API · Sub2API · LiteLLM · rate limiting · token billing · observability · source-code guide

> 📥 **[Download PDF](#-ebook)** (recommended) — every language edition is packaged as a PDF for offline reading or printing; or **[read online](https://finkyky.github.io/AI-Gateway-Cookbook/en/)** (7-language switch, chapter sidebar, local search, and a matching multilingual interactive demo in every chapter).
>
> **AI gateway = unified access + routing and key pools + billing and observability.** Around that core, this book uses 27 chapters plus appendices to take you from concepts to production: protocol translation, auth and multi-tenancy, rate limits and quotas, routing and key pools, caching, billing and reconciliation, observability, security and compliance, source-code guides, and real-world case studies. Written for engineers, approachable for newcomers, deep enough for senior readers to dig into source-level details.
>
> All chapters, appendices, 25 multilingual interactive demos, and the PDF build script are open source. Run the demos and the minimal gateway yourself.

| 📚 **27 chapters** + Appendices A–I | 🎮 **25 multilingual interactive demos** (at least 1 per chapter) | 🌐 **7 languages**: zh / en / zh-TW / ja / ko / es / pt-BR | 📄 **7 PDF editions** |
|---|---|---|---|

## 🎯 Who is this for

- **Newcomers**: developers who want to understand what an AI gateway actually does and build a first gateway in a hundred lines of code.
- **Backend / platform engineers**: teams working on multi-provider access, protocol translation, key-pool scheduling, rate limits, billing, and observability.
- **Tech leads / architects**: readers doing tool selection, cost estimation, security/compliance reviews, and launch acceptance.
- **Source-code readers**: anyone who wants a guided tour through New API, One API, Sub2API, Rainway, LiteLLM, and other real projects.

## 📖 Ebook

> 📥 **Offline downloads** (recommended, full text, free and open source). These links always point to the latest Release; see [Releases](https://github.com/Finkyky/AI-Gateway-Cookbook/releases) for fixed versions:

- **English**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-en.pdf) · [Download page](https://finkyky.github.io/AI-Gateway-Cookbook/en/download)
- **Chinese (original)**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh.pdf) · [Download page](https://finkyky.github.io/AI-Gateway-Cookbook/download)
- **Traditional Chinese**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh-TW.pdf) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/zh-TW/)
- **Japanese**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ja.pdf) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/ja/)
- **Korean**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ko.pdf) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/ko/)
- **Spanish**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-es.pdf) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/es/)
- **Portuguese (Brazil)**: [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-pt-BR.pdf) · [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/pt-BR/)

> 🌐 Or **[read online](https://finkyky.github.io/AI-Gateway-Cookbook/en/)** ([中文](https://finkyky.github.io/AI-Gateway-Cookbook/)) — language switch, dark mode, local search, chapter navigation, and interactive demos; rebuilt automatically on every push to `main`.
>
> Current version: [v1.8.0](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/tag/v1.8.0) (see [CHANGELOG.md](../../CHANGELOG.md)).

Chapter sources for all seven languages live under `docs/` (`chapters/`, `en/chapters/`, `zh-TW/chapters/`, `ja/chapters/`, `ko/chapters/`, `es/chapters/`, `pt-BR/chapters/`). Every chapter embeds its matching interactive demo ([full demo catalog](https://finkyky.github.io/AI-Gateway-Cookbook/demos)); demo sources are in [`../public/demos/`](../public/demos).

## 📑 Contents at a glance (Chapters 1–27 + Appendices)

The book has four parts: the big picture first, then each core module in depth, then building from zero to production, and finally scenarios, operations, troubleshooting, compliance, and trends.

| Ch | Topic | One-line core | Read | Demo |
|---|---|---|---|---|
| 1 | 🚀 **What Is an AI Gateway?** | Start from a real mess: why gateways exist, what they manage, when not to bother | [Read](chapters/chapter-01.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/gateway-journey.html) |
| 2 | 🧱 **Model API Basics** | What happens behind one curl: HTTP, SSE, tokens, and four provider protocols | [Read](chapters/chapter-02.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/protocol-adapter.html) |
| 3 | 🏗️ **Inside an AI Gateway — Architecture** | Control plane edits config, data plane runs the pipeline; one request's path | [Read](chapters/chapter-03.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/architecture-map.html) |
| 4 | 🗺️ **Glossary and the Ecosystem Map** | Translate the jargon and map the open-source, relay, and key-pool camps | [Read](chapters/chapter-04.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/ecosystem-map.html) |
| 5 | 🔄 **Unified Access and Protocol Translation** | Adapters, streaming translation, normalized errors, and lossy-conversion limits | [Read](chapters/chapter-05.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/protocol-adapter.html) |
| 6 | 🔐 **Authentication, Authorization, and Multi-Tenancy** | Separate client tokens from upstream keys; RBAC, enterprise login, isolation traps | [Read](chapters/chapter-06.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/auth-rbac.html) |
| 7 | 🚦 **Rate Limits, Quotas, and Budgets** | Three different things; RPM/TPM/concurrency and atomic Redis scripts | [Read](chapters/chapter-07.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/rate-limit.html) |
| 8 | 🧭 **Routing and Load Balancing** | Priority tiers, weighted random, sticky affinity, smart routing, and fallback | [Read](chapters/chapter-08.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/routing.html) |
| 9 | 🔑 **Inside Key Pools** | Key state machines, scheduling, cooldown/disable, three implementations, and compliance lines | [Read](chapters/chapter-09.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/key-pool.html) |
| 10 | 💾 **Caching — Stop Paying Twice** | Exact cache, semantic cache, upstream prompt cache, and privacy floors | [Read](chapters/chapter-10.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/cache.html) |
| 11 | 🧾 **Billing and Accounting** | Integer quota, pre-consume/settle/refund, streaming billing, idempotency, reconciliation | [Read](chapters/chapter-11.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/billing.html) |
| 12 | 📊 **Observability and Operations** | Logs, metrics, traces, ClickHouse, and cost attribution | [Read](chapters/chapter-12.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/observability.html) |
| 13 | 🛡️ **Security, Risk Control, and Compliance** | Threat model, key security, SSRF, moderation, and abuse prevention | [Read](chapters/chapter-13.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/security-ssrf.html) |
| 14 | 🤖 **MCP and Agent Gateways** | Once models have hands: tool-level permissions, agent identity, approvals, audit | [Read](chapters/chapter-14.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/mcp-tools.html) |
| 15 | ⚡ **High Availability, Performance, and Scaling** | Latency budgets, streaming backpressure, timeouts, multi-node consistency, drills | [Read](chapters/chapter-15.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/streaming-lab.html) |
| 16 | 🧪 **Build a Minimal Gateway in 60 Minutes** | A hundred lines of Node.js for auth + streaming; touch the skeleton first | [Read](chapters/chapter-16.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/minimal-gateway.html) |
| 17 | 🏭 **From Toy to Product — Production Hardening** | Users, key pools, billing, console hot reload, plugins, multi-node roadmap | [Read](chapters/chapter-17.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/production-checklist.html) |
| 18 | 🚢 **Deployment, Operations, and Upgrades** | Docker/K8s, Nginx streaming config, backups, secrets, upgrade order | [Read](chapters/chapter-18.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/streaming-lab.html) |
| 19 | ✅ **Testing, Load Testing, and Acceptance** | Protocol matrix, billing golden tests, chaos, security tests, launch checklist | [Read](chapters/chapter-19.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/test-matrix.html) |
| 20 | 📖 **Source-Code Reading Guide** | Trace call paths in One API, New API, Sub2API, Rainway, LiteLLM, and more | [Read](chapters/chapter-20.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/source-map.html) |
| 21 | ⚖️ **Choosing a Gateway — Build, Buy, or Extend** | TCO, licenses, acceptance scripts, and extending existing API gateways | [Read](chapters/chapter-21.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/selection-scorecard.html) |
| 22 | 🧩 **Real-World Case Studies** | Internal entry, multi-provider failover, API relay, subscription pools, SaaS | [Read](chapters/chapter-22.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/case-studies.html) |
| 23 | 🛍️ **Operations Console and User Systems** | Signup/login, self-service tokens, plans and payments, tickets, analytics | [Read](chapters/chapter-23.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/ops-console.html) |
| 24 | 💰 **Financial Reconciliation and Cost Optimization** | Unit economics, reconciliation, attribution, budget caps, savings levers | [Read](chapters/chapter-24.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/cost-calculator.html) |
| 25 | 🧯 **Troubleshooting Handbook** | 401/403, 429, timeouts and broken streams, upstream 5xx, billing, pools | [Read](chapters/chapter-25.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/troubleshooter.html) |
| 26 | ⚖️ **Compliance, Law, and Ethics** | Lawful credentials, provider ToS, privacy, content safety, key-pool red lines | [Read](chapters/chapter-26.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/compliance-check.html) |
| 27 | 🔮 **Future Trends** | Proxy to control plane, semantic routing, Agent/MCP gateways, consolidation | [Read](chapters/chapter-27.md) | [Demo](https://finkyky.github.io/AI-Gateway-Cookbook/demos/trend-radar.html) |
| Apps | 📎 **Appendices A–I** | Glossary, protocol/error cheat sheets, config templates, project list, teaching guide | [Read](appendix/index.md) | — |

## 🌐 Languages

| Language | Sources | Read online | PDF |
|---|---|---|---|
| English | [`chapters/`](chapters) · [`appendix/`](appendix) | [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/en/) | [Download PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-en.pdf) |
| 简体中文 | [../chapters/](../chapters) · [../appendix/](../appendix) | [在线阅读](https://finkyky.github.io/AI-Gateway-Cookbook/) | [下载 PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh.pdf) |
| 繁體中文 | [../zh-TW/chapters/](../zh-TW/chapters) · [../zh-TW/appendix/](../zh-TW/appendix) | [線上閱讀](https://finkyky.github.io/AI-Gateway-Cookbook/zh-TW/) | [下載 PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh-TW.pdf) |
| 日本語 | [../ja/chapters/](../ja/chapters) · [../ja/appendix/](../ja/appendix) | [オンライン](https://finkyky.github.io/AI-Gateway-Cookbook/ja/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ja.pdf) |
| 한국어 | [../ko/chapters/](../ko/chapters) · [../ko/appendix/](../ko/appendix) | [온라인](https://finkyky.github.io/AI-Gateway-Cookbook/ko/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ko.pdf) |
| Español | [../es/chapters/](../es/chapters) · [../es/appendix/](../es/appendix) | [Leer online](https://finkyky.github.io/AI-Gateway-Cookbook/es/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-es.pdf) |
| Português (Brasil) | [../pt-BR/chapters/](../pt-BR/chapters) · [../pt-BR/appendix/](../pt-BR/appendix) | [Ler online](https://finkyky.github.io/AI-Gateway-Cookbook/pt-BR/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-pt-BR.pdf) |

All seven editions are aligned chapter by chapter. Want to contribute another language? Add a directory following the structure of `docs/en/`, register it in the VitePress config and README, and open an Issue first if you want to coordinate. `npm run check:i18n` checks that chapter files across all seven languages match.

## 🧪 Hands-on labs

The [`labs/`](../../labs) directory contains six Node.js labs that need no real model API key. Each lab has its own README and automated tests:

```bash
npm run test:labs
```

| Lab | Chapter | What you build |
|---|---|---|
| [`labs/minimal-gateway/`](../../labs/minimal-gateway) | Chapter 16 | Auth, streaming passthrough, timeout, client-disconnect cancellation |
| [`labs/protocol-adapter/`](../../labs/protocol-adapter) | Chapter 5 | Unified request mapping for four protocols |
| [`labs/rate-limit/`](../../labs/rate-limit) | Chapter 7 | Sliding window, token bucket, Redis Lua |
| [`labs/key-pool/`](../../labs/key-pool) | Chapter 9 | Key state machine, weighted selection, cooldown, disable |
| [`labs/billing/`](../../labs/billing) | Chapter 11 | Pre-consume, settle, refund, idempotency |
| [`labs/model-routing/`](../../labs/model-routing) | Chapter 8 | HiRoute-style three-question group selection, pure heuristic rules, low-score protection, and candidate relay |

## 💻 Run locally

```bash
git clone https://github.com/Finkyky/AI-Gateway-Cookbook.git
cd AI-Gateway-Cookbook
npm install
npm run dev
```

Open `http://localhost:5173`. Requires Node.js 20+.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local VitePress site |
| `npm run build` | Build the static production site (`docs/.vitepress/dist`) |
| `npm run preview` | Preview the production build |
| `npm run pdf` | Regenerate all seven PDF editions into `docs/public/downloads/` (requires Chrome/Edge locally; `CHROME_PATH` overrides) |
| `npm run check:i18n` | Verify folders, chapters, appendices, and per-chapter demos across all seven languages |
| `npm run check:demos` | Check language switching, mobile width and key interactions in Chrome/Edge (`CHROME_PATH` optional) |
| `npm run test:labs` | Run the six hands-on lab test suites |

```text
docs/
  chapters/              # Chinese original (27 chapters)
  en/ zh-TW/ ja/ ko/ es/ pt-BR/   # six more language editions (27 chapters + appendices each)
  appendix/              # Chinese appendices A–I
  public/demos/          # 25 standalone HTML/CSS/JS interactive demos (7 languages)
  public/downloads/      # 7 PDF editions
  public/og.png          # social preview image
  public/robots.txt      # crawler rules
  .vitepress/            # VitePress config & theme (sitemap / hreflang / SEO)
scripts/
  build-pdf.mjs          # PDF build script
  check-i18n.mjs         # multilingual + per-chapter demo coverage check
labs/
  minimal-gateway/       # Chapter 16: runnable gateway + mock upstream
  protocol-adapter/      # Chapter 5: four-protocol mapping
  rate-limit/            # Chapter 7: sliding window, token bucket, Redis Lua
  key-pool/              # Chapter 9: key state machine and weighted scheduling
  billing/               # Chapter 11: pre-consume, settle, refund
```

## 🚀 Publishing and deployment

- **Search and discovery**: see [deployment and indexing checks](../../SEO.md). Each edition includes topic paths, a glossary, a selection guide and 25 interactive tool pages.
- **Online site**: on every push to `main`, `.github/workflows/deploy.yml` builds and deploys to GitHub Pages: <https://finkyky.github.io/AI-Gateway-Cookbook/en/>
- **PDFs**: currently committed under `docs/public/downloads/` and attached to [Releases](https://github.com/Finkyky/AI-Gateway-Cookbook/releases). Pushing a version tag such as `git tag v1.1.0 && git push origin v1.1.0` triggers the `Release PDFs` workflow to rebuild PDFs and attach them to the GitHub Release.
- **Demo links inside PDFs** point to `https://finkyky.github.io/AI-Gateway-Cookbook` by default; regenerate with a different `SITE_URL` if you change domains or usernames.

## 🔑 How to read the book

- **New to AI gateways**: Chapters 1–4 → open the interactive demos → Chapter 16 (build a minimal gateway) → Chapter 25 (troubleshooting).
- **Backend engineers**: Chapters 2–15 core modules → Chapters 16–20 hands-on and source-code reading.
- **Architecture / ops**: Chapter 3 → Chapters 8–15 → Chapters 18, 21, 24, 26.
- **Selecting or evaluating**: Chapters 4, 21, 26 + Appendix E project list.

## ❓ FAQ

**Q: Is there a PDF? Do I need to build it myself?**
No. The Ebook section links to Chinese and English PDFs on the latest Release, and there is a [download page](https://finkyky.github.io/AI-Gateway-Cookbook/en/download). Only run `npm run pdf` if you edit the content and want to re-typeset. EPUB is not provided yet; contributions welcome.

**Q: What background is needed?**
Most chapters assume you can read JSON, HTTP, and backend code. Chapter 2 covers tokens, SSE, and provider protocols from scratch. The source-code and key-pool chapters go into Go/Python project internals, but every concept is introduced in plain language first.

**Q: Can I play with the interactive demos directly?**
Yes. All 25 demos run in the browser without a backend. Each has a guided exercise in seven languages, and six link to runnable Node.js labs. They are linked from the online site and PDFs; sources live under `docs/public/demos/`.

**Q: Will project, pricing, or protocol details go stale?**
Yes. The AI gateway ecosystem moves quickly. The book reflects the 2026 landscape; verify official repos, licenses, and docs before adopting a specific project.

**Q: How do I report issues or suggest improvements?**
Open an [Issue](https://github.com/Finkyky/AI-Gateway-Cookbook/issues) or send a PR, ideally citing the chapter and sentence. New case studies, demos, and translations are welcome.

**Q: Is the key-pool content teaching people to bypass provider risk controls?**
No. Chapters 9, 13, and 26 repeatedly draw the line between lawful multi-key rotation and abusive pools. Any upstream credential must be used in compliance with provider terms and local law.

## 🤝 Contributing

The book and site are open source; PRs are welcome:

| Type | What fits |
|---|---|
| 📝 **Content improvements** | Typos, clearer explanations, new examples (English source: `docs/en/chapters/`; Chinese original: `docs/chapters/`) |
| 🌐 **New translations** | Add a language directory like `docs/en/`, register it in VitePress and README |
| 🎮 **Interactive demos** | Add or improve HTML/CSS/JS demos under `docs/public/demos/` |
| 🐛 **Site and scripts** | Fix build, PDF generation, mobile layout, or accessibility issues |
| 📦 **Release automation** | Improve GitHub Actions, PDF typesetting, and release flow |

The Chinese edition is the source of truth; English and other translations follow it. Mention the matching chapter in translation PRs.

## 📄 License

Licensed under the [Apache License 2.0](../../LICENSE). See [`LICENSE`](../../LICENSE).

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Finkyky/AI-Gateway-Cookbook&type=Date)](https://star-history.com/#Finkyky/AI-Gateway-Cookbook&Date)
