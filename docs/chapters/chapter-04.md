---
title: 第 4 章 术语表与生态地图
seoTitle: "AI 网关术语与开源项目地图"
description: "对照模型、渠道、供应商和令牌的含义，再看开源代理、网关平台和托管服务分别适合什么场景。"
---

# 第 4 章 术语表与生态地图

第一次打开一个开源网关的 README，很容易被满屏的英文词砸晕：channel、key、ability、token、quota、fallback、affinity……都认识，连在一起就不知道在说啥。

先把几个最常撞见的词翻译一下：

| 词 | 人话 |
| --- | --- |
| Provider / 供应商 | 提供模型 API 的厂商，如 OpenAI、Anthropic、Gemini、DeepSeek |
| Channel / 渠道 | 网关里的一条上游配置：地址、认证、能提供的模型、分组、权重 |
| Upstream Key / 号源 | 上游发给你的凭据，可能是一把 API Key，也可能是一个 OAuth 账号 |
| Key Pool / 号池 | 一组能轮换使用的 Key 或账号，带调度、限流、禁用和恢复 |
| Model Alias / 模型别名 | 对外暴露的统一模型名，内部映射到不同供应商的真实模型 |
| Ability / 能力 | `(分组, 模型)` 到渠道的映射，用来筛出候选渠道 |
| Client Token / 令牌 | 网关发给调用方的虚拟密钥，常见前缀 `sk-` |
| Quota / 配额 | 一个账户或令牌能用的额度，可以是钱、token 或次数 |
| RPM / TPM | 每分钟请求数 / 每分钟 token 数 |
| Fallback / 回退 | 主渠道失败后自动换备用渠道或模型 |
| Affinity / 亲和 | 让某个用户或会话固定落在同一个渠道/Key 上，也叫粘性会话 |
| MCP | 让模型调用外部工具和数据的协议 |

<DemoFrame src="/demos/ecosystem-map.html" title="互动演示 · 第 4 章" height="620px" />

## 市面上的项目，其实分几派

很多人拿一个表格把 LiteLLM、New API、Cloudflare 放在一起比，比完更迷糊，因为它们根本不是同一种东西。

**第一派：多供应商代理。** 目标是“一个接口接一百家模型”。代表是 Python 的 LiteLLM（虚拟 Key、预算、成本追踪），Go 的 Bifrost（主打低延迟和 MCP），TypeScript 的 Portkey Gateway。它们适合想自己拿回控制权的技术团队。

**第二派：从传统 API 网关长出来的。** Apache APISIX、Kong、Higress，以及 Envoy 系改名后的 Agent Router。它们本来就有流量治理的底子，AI 功能是以插件形式补上去的。已有这些网关的团队接起来最顺。

**第三派：企业流量网关。** AISIX（API7 的 Rust 网关，带语义路由/缓存、护栏、MCP），以及壬远 AI 网关（Rainway，基于 BFE，控制面和数据面分开，靠 EPP 做多集群调度，Log Reader 接 Kafka 做观测）。这类项目思考的不只是“转发”，还有大规模部署和治理。

**第四派：国内的中转与号池平台。** 这一派跟“收费、发卡、运营”贴得最近：

- **One API**：Go 写的经典极简中转，MIT 协议，渠道、令牌、兑换码、分组倍率都有，单二进制就能跑。现在版本停在 v0.6.10，更多是拿来当基线看。
- **New API**：在 One API 上继续演进，Go + Gin + React 19，核心是 RelayKit 四协议互转、渠道优先级和权重、多 Key 池、渠道亲和、订阅/阶梯计费，还能接 ClickHouse 存日志。许可证是 AGPLv3，带附加署名条款。
- **Sub2API**：Go + Gin + Ent、Vue 3、PostgreSQL、Redis，把 Claude/OpenAI/Gemini/Grok 的订阅账号变成 API 给多人用。账号池、粘性会话、按用户/账号的并发控制都做得比较细。它的 README 专门提示了可能违反上游服务条款的风险，这一点教材里也必须反复讲清楚。
- **VoAPI**：Go + MySQL/Redis，带规则引擎、多货币、渠道和单 Key 的 RPM/TPM、熔断、日志分表，偏“网关 + 运营后台”一体。

这五个项目正好各代表一面：One API 是极简样板，New API 看完整中转和计费，Sub2API 看账号池调度，Rainway 看架构分离，VoAPI 看运营扩展。后面源码导读会逐个过一遍。

**第五派：SaaS 和模型路由器。** Cloudflare AI Gateway 在边缘做缓存和限流，Vercel AI Gateway 做预算和预算 API，OpenRouter 把几百个模型聚到一个账号下，Requesty 主打延迟路由和欧盟数据驻留，TrueFoundry 走企业治理。它们省心，但流量要经过对方网络。

## 2026 年的几条八卦

这个圈子变脸很快。Portkey 被 Palo Alto Networks 收了；Helicone 被 Mintlify 收购后进了维护模式；TensorZero 关停了；archgw 被 DigitalOcean 收购后改名 Plano；OpenRouter 也传出了被 Stripe 收购的消息。挑项目时别只看 star，许可证、维护活跃度和金主靠不靠谱都得看一眼，引用本文档里的功能前也最好核对官方仓库的最新版本。

## 拿到一个仓库，怎么读

别从最早的文件一行行啃。先跑起来，用 Docker Compose 起个最小实例发请求；再从 HTTP 路由入口顺着中间件、控制器、service 一路画到上游适配器；然后翻数据库表，看看渠道、Key、令牌、日志分别存了什么；最后故意制造一次 429 或余额不足，观察状态怎么变。四步走完，框架就熟了一半。

## 留几个问题

1. 如果有人问你“渠道、Key、模型能力有什么区别”，你能不打磕巴地讲清楚吗？
2. New API、Sub2API、Rainway 三者最大的不同是什么？
3. 只能选一个项目读源码的话，你会选谁，想从它身上学什么？
