# AI Gateway Cookbook

![AI Gateway Cookbook 预览图](docs/public/og.png)

[![PDF](https://img.shields.io/badge/PDF-7%20languages-success)](#-电子书) [![在线阅读](https://img.shields.io/badge/%F0%9F%8C%90_在线阅读-finkyky.github.io-blue)](https://finkyky.github.io/AI-Gateway-Cookbook/) [![GitHub stars](https://img.shields.io/github/stars/Finkyky/AI-Gateway-Cookbook?style=social)](https://github.com/Finkyky/AI-Gateway-Cookbook) [![Release](https://img.shields.io/github/v/release/Finkyky/AI-Gateway-Cookbook)](https://github.com/Finkyky/AI-Gateway-Cookbook/releases) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE) [![Languages](https://img.shields.io/badge/languages-7%20%28zh%20%2F%20en%20%2F%20zh--TW%20%2F%20ja%20%2F%20ko%20%2F%20es%20%2F%20pt--BR%29-informational)](#-多语言)

**中文** ← 当前 · [English](docs/en/README.md) · [繁體中文](docs/zh-TW/README.md) · [日本語](docs/ja/README.md) · [한국어](docs/ko/README.md) · [Español](docs/es/README.md) · [Português (Brasil)](docs/pt-BR/README.md) · [在线阅读](https://finkyky.github.io/AI-Gateway-Cookbook/) · [新手指引](https://finkyky.github.io/AI-Gateway-Cookbook/guide)

> 第一次来？打开 **[新手指引](https://finkyky.github.io/AI-Gateway-Cookbook/guide)**，让小关助教按你的目标推荐最短阅读路线和配套互动演示。

**关键词**：AI 网关 · LLM 网关 · AI Gateway · LLM Gateway · Key Pool · 号池 · 多模型路由 · OpenAI 兼容 · Anthropic · Gemini · New API · Sub2API · LiteLLM · 限流 · 计费对账 · 可观测性 · 源码导读

> 📥 **[下载 PDF](#-电子书)**（推荐）— 各语言版本都已打包成 PDF，离线阅读或打印都方便；也可以 **[在线阅读](https://finkyky.github.io/AI-Gateway-Cookbook/)**（支持 7 种语言切换、章节侧边栏、全文搜索，每章都有对应的多语言互动演示）。
>
> **AI 网关 = 统一接入 + 路由与号池 + 计费与可观测**。本书围绕这个核心，用 27 章加附录把 AI 网关从原理讲到生产：协议转换、认证多租户、限流配额、路由与号池、缓存、计费对账、可观测性、安全合规、源码导读和实战案例。写给工程师，也尽量让刚入门的人读得下去；小白能看懂，老手能查到源码级细节。
>
> 全书正文、附录、25 个多语言互动演示和 PDF 生成脚本全部开源，欢迎亲手把演示和最小网关跑一遍。

| 📚 **27 章** 正文 + 附录 A–I | 🎮 **25 个** 多语言互动演示（每章至少 1 个） | 🌐 **7 种** 语言：简体中文 / English / 繁體中文 / 日本語 / 한국어 / Español / Português (Brasil) | 📄 **7 份** PDF |
|---|---|---|---|

## 🎯 这本书适合谁

- **刚入门**：想弄明白「AI 网关到底干什么」，并用一百行代码跑通第一个网关的开发者。
- **后端 / 平台工程师**：正在做多模型接入、协议转换、号池调度、限流、计费对账与可观测性的团队。
- **技术负责人 / 架构师**：需要做选型评估、成本估算、安全合规和上线验收的读者。
- **源码爱好者**：想系统读 New API、One API、Sub2API、Rainway、LiteLLM 等真实项目的人。

## 📖 电子书

> 📥 **离线下载**（推荐，全书正文，开源免费）。以下链接始终指向 latest Release；固定版本见 [Releases](https://github.com/Finkyky/AI-Gateway-Cookbook/releases)：

- **中文（原版）**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh.pdf) · [站点下载页](https://finkyky.github.io/AI-Gateway-Cookbook/download)
- **English**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-en.pdf) · [Download page](https://finkyky.github.io/AI-Gateway-Cookbook/en/download)
- **繁體中文**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh-TW.pdf) · [線上閱讀](https://finkyky.github.io/AI-Gateway-Cookbook/zh-TW/)
- **日本語**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ja.pdf) · [オンライン版](https://finkyky.github.io/AI-Gateway-Cookbook/ja/)
- **한국어**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ko.pdf) · [온라인판](https://finkyky.github.io/AI-Gateway-Cookbook/ko/)
- **Español**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-es.pdf) · [Leer online](https://finkyky.github.io/AI-Gateway-Cookbook/es/)
- **Português (Brasil)**：[PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-pt-BR.pdf) · [Ler online](https://finkyky.github.io/AI-Gateway-Cookbook/pt-BR/)

> 🌐 也可 **[在线阅读](https://finkyky.github.io/AI-Gateway-Cookbook/)**（[English](https://finkyky.github.io/AI-Gateway-Cookbook/en/)）——支持多语言切换、深色模式、本地搜索、章节导航和互动演示，每次 push 到 `main` 自动重新构建。
>
> 当前版本：[v1.8.0](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/tag/v1.8.0)（变更见 [CHANGELOG.md](CHANGELOG.md)）。

七种语言的正文源码分别在 `docs/chapters/`、`docs/en/chapters/`、`docs/zh-TW/chapters/`、`docs/ja/chapters/`、`docs/ko/chapters/`、`docs/es/chapters/`、`docs/pt-BR/chapters/`；每章都嵌入了对应的互动演示（[完整演示目录](https://finkyky.github.io/AI-Gateway-Cookbook/demos)），演示源码在 [`docs/public/demos/`](docs/public/demos)。

## 📑 内容速览（第 1–27 章 + 附录）

全书分为四篇：先从全局看 AI 网关是什么，再把核心模块逐个讲透，然后动手从零搭到生产，最后看场景、运营、排错、合规和趋势。

| 章 | 主题 | 一句话核心 | 正文 | 演示 |
|---|---|---|---|---|
| 1 | 🚀 **AI 网关到底是什么** | 从真实烂摊子讲起：为什么需要网关、它管什么、什么时候别折腾 | [读](docs/chapters/chapter-01.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/gateway-journey.html) |
| 2 | 🧱 **大模型调用的基础知识** | 一行 curl 背后发生了什么：HTTP、SSE、Token 与四家协议 | [读](docs/chapters/chapter-02.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/protocol-adapter.html) |
| 3 | 🏗️ **总体架构** | 控制面改配置，数据面跑流水线；一次请求的完整旅程 | [读](docs/chapters/chapter-03.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/architecture-map.html) |
| 4 | 🗺️ **术语表与生态地图** | 把黑话翻译成人话，再看清开源、中转、号池各条赛道 | [读](docs/chapters/chapter-04.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/ecosystem-map.html) |
| 5 | 🔄 **统一接入与协议转换** | 适配器模式、流式转换、错误归一，以及不能无损转换的边界 | [读](docs/chapters/chapter-05.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/protocol-adapter.html) |
| 6 | 🔐 **认证、授权与多租户** | 客户端令牌与上游 Key 隔离，RBAC、企业登录与隔离陷阱 | [读](docs/chapters/chapter-06.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/auth-rbac.html) |
| 7 | 🚦 **限流、配额与预算** | 限流、配额、预算是三件事；RPM/TPM/并发与 Redis 原子脚本 | [读](docs/chapters/chapter-07.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/rate-limit.html) |
| 8 | 🧭 **路由与负载均衡** | 优先级分层、加权随机、粘性亲和、智能路由与失败回退 | [读](docs/chapters/chapter-08.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/routing.html) |
| 9 | 🔑 **号池与密钥池深入** | Key 的状态机、调度算法、冷却禁用、三种开源实现与合规边界 | [读](docs/chapters/chapter-09.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/key-pool.html) |
| 10 | 💾 **缓存：让重复的问题不再花钱** | 精确缓存、语义缓存、上游 Prompt 缓存，以及隐私底线 | [读](docs/chapters/chapter-10.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/cache.html) |
| 11 | 🧾 **计费与账务系统** | 整数 quota、预扣/结算/退款、流式计费、幂等与对账 | [读](docs/chapters/chapter-11.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/billing.html) |
| 12 | 📊 **可观测性与运维** | 日志、指标、链路追踪、ClickHouse 与成本归因 | [读](docs/chapters/chapter-12.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/observability.html) |
| 13 | 🛡️ **安全、风控与合规** | 威胁模型、密钥安全、SSRF、内容审核和滥用防护 | [读](docs/chapters/chapter-13.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/security-ssrf.html) |
| 14 | 🤖 **MCP 与 Agent 网关** | 模型长出手之后：工具级权限、Agent 身份与审批审计 | [读](docs/chapters/chapter-14.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/mcp-tools.html) |
| 15 | ⚡ **高可用、性能与扩展** | 延迟预算、流式背压、超时、多节点一致性、压测与故障演练 | [读](docs/chapters/chapter-15.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/streaming-lab.html) |
| 16 | 🧪 **60 分钟搭一个最小可用网关** | 一百行 Node.js 跑通鉴权 + 流式转发，先摸到骨架 | [读](docs/chapters/chapter-16.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/minimal-gateway.html) |
| 17 | 🏭 **把玩具变成产品** | 用户令牌、号池、计费、后台热加载、插件与多节点路线图 | [读](docs/chapters/chapter-17.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/production-checklist.html) |
| 18 | 🚢 **部署、运维与升级** | Docker/K8s、Nginx 流式配置、备份、密钥与升级顺序 | [读](docs/chapters/chapter-18.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/streaming-lab.html) |
| 19 | ✅ **测试、压测与验收** | 协议矩阵、计费黄金用例、故障注入、安全测试与上线清单 | [读](docs/chapters/chapter-19.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/test-matrix.html) |
| 20 | 📖 **源码导读** | 从入口画调用链：One API、New API、Sub2API、Rainway、LiteLLM 等 | [读](docs/chapters/chapter-20.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/source-map.html) |
| 21 | ⚖️ **选型指南** | 自建、买服务还是改造现有网关：TCO、许可证与验收剧本 | [读](docs/chapters/chapter-21.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/selection-scorecard.html) |
| 22 | 🧩 **实战案例合集** | 企业入口、多供应商容灾、API 中转、订阅账号池、多租户 SaaS 等 | [读](docs/chapters/chapter-22.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/case-studies.html) |
| 23 | 🛍️ **运营后台与用户体系** | 注册登录、令牌自助、套餐支付、工单通知与运营数据 | [读](docs/chapters/chapter-23.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/ops-console.html) |
| 24 | 💰 **财务对账与成本优化** | 单位经济学、账单对账、用量归因、预算封顶与省钱三板斧 | [读](docs/chapters/chapter-24.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/cost-calculator.html) |
| 25 | 🧯 **故障排查手册** | 401/403、429、超时断流、上游 5xx、计费异常与号池故障 | [读](docs/chapters/chapter-25.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/troubleshooter.html) |
| 26 | ⚖️ **合规、法律与伦理** | 凭据合法来源、上游 ToS、数据隐私、内容安全与号池红线 | [读](docs/chapters/chapter-26.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/compliance-check.html) |
| 27 | 🔮 **未来趋势** | 从代理到控制面、语义路由、Agent/MCP 网关与生态并购 | [读](docs/chapters/chapter-27.md) | [互动演示](https://finkyky.github.io/AI-Gateway-Cookbook/demos/trend-radar.html) |
| 附录 | 📎 **附录 A–I** | 术语表、协议/错误码速查、配置模板、项目清单、参考答案、教学建议 | [读](docs/appendix/index.md) | — |

## 🌐 多语言

| 语言 | 正文源码 | 在线阅读 | PDF |
|---|---|---|---|
| 简体中文 | [`docs/chapters/`](docs/chapters) · 附录 [`docs/appendix/`](docs/appendix) | [在线阅读](https://finkyky.github.io/AI-Gateway-Cookbook/) | [下载 PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh.pdf) |
| English | [docs/en/chapters/](docs/en/chapters) · appendix [docs/en/appendix/](docs/en/appendix) | [Read online](https://finkyky.github.io/AI-Gateway-Cookbook/en/) | [Download PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-en.pdf) |
| 繁體中文 | [docs/zh-TW/chapters/](docs/zh-TW/chapters) · [docs/zh-TW/appendix/](docs/zh-TW/appendix) | [線上閱讀](https://finkyky.github.io/AI-Gateway-Cookbook/zh-TW/) | [下載 PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-zh-TW.pdf) |
| 日本語 | [docs/ja/chapters/](docs/ja/chapters) · [docs/ja/appendix/](docs/ja/appendix) | [オンライン](https://finkyky.github.io/AI-Gateway-Cookbook/ja/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ja.pdf) |
| 한국어 | [docs/ko/chapters/](docs/ko/chapters) · [docs/ko/appendix/](docs/ko/appendix) | [온라인](https://finkyky.github.io/AI-Gateway-Cookbook/ko/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-ko.pdf) |
| Español | [docs/es/chapters/](docs/es/chapters) · [docs/es/appendix/](docs/es/appendix) | [Leer online](https://finkyky.github.io/AI-Gateway-Cookbook/es/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-es.pdf) |
| Português (Brasil) | [docs/pt-BR/chapters/](docs/pt-BR/chapters) · [docs/pt-BR/appendix/](docs/pt-BR/appendix) | [Ler online](https://finkyky.github.io/AI-Gateway-Cookbook/pt-BR/) | [PDF](https://github.com/Finkyky/AI-Gateway-Cookbook/releases/latest/download/ai-gateway-cookbook-pt-BR.pdf) |

七种语言版本结构逐章对应。想贡献其他语言？按 `docs/en/` 的组织方式新增目录（例如 `docs/ru/chapters/`），并在 VitePress 配置和本 README 里登记即可；也欢迎先开 Issue 讨论。`npm run check:i18n` 会检查七种语言的章节文件是否一一对应。

## 🧪 动手实验室

仓库里的 [`labs/`](labs) 提供 6 个不需要真实模型 Key 的 Node.js 实验，对应书里的核心机制。每个目录都有独立 README 和自动化测试：

```bash
npm run test:labs
```

| 实验 | 对应章节 | 你会亲手实现 |
|---|---|---|
| [`labs/minimal-gateway/`](labs/minimal-gateway) | 第 16 章 | 鉴权、流式转发、超时、客户端断开取消 |
| [`labs/protocol-adapter/`](labs/protocol-adapter) | 第 5 章 | 四种协议的统一请求映射 |
| [`labs/rate-limit/`](labs/rate-limit) | 第 7 章 | 滑动窗口、令牌桶和 Redis Lua |
| [`labs/key-pool/`](labs/key-pool) | 第 9 章 | Key 状态机、加权选择、冷却和禁用 |
| [`labs/billing/`](labs/billing) | 第 11 章 | 预扣、结算、退款和幂等 |
| [`labs/model-routing/`](labs/model-routing) | 第 8 章 | HiRoute 风格的三问选组、纯启发式规则、低分保护与候选接力 |

## 💻 本地运行与构建

```bash
git clone https://github.com/Finkyky/AI-Gateway-Cookbook.git
cd AI-Gateway-Cookbook
npm install
npm run dev
```

默认打开 `http://localhost:5173`。需要 Node.js 20+。

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动本地阅读站点 |
| `npm run build` | 构建生产版本静态站点（`docs/.vitepress/dist`） |
| `npm run preview` | 预览构建产物 |
| `npm run pdf` | 重新生成七种语言 PDF 到 `docs/public/downloads/`（需要本机 Chrome/Edge，可用 `CHROME_PATH` 指定） |
| `npm run check:i18n` | 检查七种语言目录、章节、附录和每章演示是否齐全 |
| `npm run check:demos` | 用本机 Chrome/Edge 验证演示的七语切换、窄屏布局及关键交互（可指定 `CHROME_PATH`） |
| `npm run test:labs` | 跑 6 个动手实验室的 Node.js 测试 |

```text
docs/
  chapters/              # 中文正文（27 章）
  en/ zh-TW/ ja/ ko/ es/ pt-BR/   # 其余 6 种语言版本（各 27 章 + 附录）
  appendix/              # 中文附录 A–I
  public/demos/          # 25 个纯 HTML/CSS/JS 互动演示（支持 7 种语言）
  public/downloads/      # 7 种语言 PDF
  public/og.png          # 社交分享预览图
  public/robots.txt      # 搜索引擎抓取规则
  .vitepress/            # VitePress 配置与主题（sitemap / hreflang / SEO）
scripts/
  build-pdf.mjs          # PDF 生成脚本
  check-i18n.mjs         # 多语言一致性与每章演示覆盖检查
labs/
  minimal-gateway/       # 第 16 章：可运行网关 + Mock 上游
  protocol-adapter/      # 第 5 章：四种协议映射
  rate-limit/            # 第 7 章：滑动窗口、令牌桶、Redis Lua
  key-pool/              # 第 9 章：Key 状态机与加权调度
  billing/               # 第 11 章：预扣、结算、退款
```

## 🚀 发布与部署

- **内容发现和 SEO**：[部署与收录检查](SEO.md)。七个语言版本均提供按问题找章节、术语速查、选型指南及 25 个工具页。
- **在线阅读站**：push 到 `main` 后，`.github/workflows/deploy.yml` 自动构建并发布到 GitHub Pages：<https://finkyky.github.io/AI-Gateway-Cookbook/>
- **PDF 下载**：当前 PDF 随仓库提交，也发布在 [Releases](https://github.com/Finkyky/AI-Gateway-Cookbook/releases)。打版本标签（例如 `git tag v1.1.0 && git push origin v1.1.0`）会触发 `Release PDFs` workflow，自动重新生成 PDF 并挂到对应的 GitHub Release。
- **PDF 里的演示链接**默认指向 `https://finkyky.github.io/AI-Gateway-Cookbook`，换域名或用户名时可用 `SITE_URL` 重新生成。

## 🔑 怎么读这本书

- **刚接触 AI 网关**：第 1–4 章 → 打开互动演示 → 第 16 章动手搭最小网关 → 第 25 章排错手册。
- **后端工程师**：第 2–15 章核心模块 → 第 16–20 章动手和源码导读。
- **架构 / 运维**：第 3 章 → 第 8–15 章 → 第 18、21、24、26 章。
- **想选型或评估**：第 4、21、26 章 + 附录 E 项目清单。

## ❓ 常见问题

**Q：有 PDF 吗？需要自己编译吗？**
不需要。上面「电子书」一节已经给出中英文 PDF 的 Release 下载链接，也可以从[下载页](https://finkyky.github.io/AI-Gateway-Cookbook/download)获取。只有想修改内容后重新排版时才需要运行 `npm run pdf`。 EPUB 暂未提供，欢迎贡献构建脚本。

**Q：阅读需要什么基础？**
大部分章节只需要能看懂 JSON、HTTP 和后端代码；第 2 章会补齐 Token、SSE 和四家协议的基础。源码导读和号池章节会深入到 Go/Python 项目的结构，但都先用大白话解释。

**Q：互动演示能直接玩吗？**
可以，25 个演示都是纯 HTML/CSS/JS，不需要后端。每个演示都有七语练习提示，其中 6 个还可跳转到配套 Node.js 实验。在线站点和 PDF 里都有入口，源码在 `docs/public/demos/`。

**Q：内容里的项目、价格、协议信息会过时吗？**
会。AI 网关生态变化很快，书中会标注 2026 年的生态现状；使用具体项目前请核对官方仓库、许可证和最新文档。

**Q：怎么反馈问题或提改进？**
发现勘误、坏链接或表述不清，直接开 [Issue](https://github.com/Finkyky/AI-Gateway-Cookbook/issues) 或提 PR；注明章节和原文句子最好。也欢迎补充新的实战案例、互动演示和翻译。

**Q：书里的号池内容是在教人绕过上游风控吗？**
不是。第 9、13、26 章反复强调合法多 Key 轮询与滥用式号池的边界，使用任何上游凭据都要遵守服务条款和当地法规。

## 🤝 贡献

本书和站点全部开源，欢迎通过 Pull Request 参与共建：

| 类型 | 说明 |
|---|---|
| 📝 **内容改进** | 勘误、补充案例、更清晰的表述（中文正本在 `docs/chapters/`） |
| 🌐 **新语言翻译** | 参照 `docs/en/` 的结构新增语言目录，并登记到 VitePress 配置与 README |
| 🎮 **互动演示** | 新增或改进 `docs/public/demos/` 里的 HTML/CSS/JS 演示 |
| 🐛 **站点与脚本** | 修复构建、PDF 生成、移动端样式或可访问性问题 |
| 📦 **发布与自动化** | 改进 GitHub Actions、PDF 排版与 Release 流程 |

中文版是正本，英文及其他语言版本跟随中文同步；提翻译 PR 时建议在说明里写清对应章节。

## 📄 许可证

本项目采用 [Apache License 2.0](LICENSE) 开源许可证，详见 [`LICENSE`](LICENSE)。

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Finkyky/AI-Gateway-Cookbook&type=Date)](https://star-history.com/#Finkyky/AI-Gateway-Cookbook&Date)
