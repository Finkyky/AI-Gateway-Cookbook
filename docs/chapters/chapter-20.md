---
title: 第 20 章 源码导读：主流项目怎么写的
seoTitle: "开源 AI 网关源码导读：跟踪一次请求"
description: "沿着一次请求找到入口、路由、协议适配和计费模块，比较不同开源网关的实现方式。"
---

# 第 20 章 源码导读：主流项目怎么写的

第一次打开 New API 或者 LiteLLM 的仓库，几千个文件扑面而来，很容易看两眼就想关掉。

读源码别从最早的文件一行行啃。先跑起来，发一次请求，看日志；然后从 HTTP 路由入口顺着中间件、控制器、service 一路摸到上游适配器；再翻数据库表，看看渠道、Key、令牌、日志存在哪；最后故意制造一次 429 或余额不足，看状态怎么变。四步下来，框架就熟了一大半。

下面挑几个有代表性的项目，说说去哪儿看。

<DemoFrame src="/demos/source-map.html" title="互动演示 · 第 20 章" height="620px" />

## One API：极简样板

Go 单二进制，前端嵌在里面，模块少而直：`router/`、`controller/`、`middleware/`、`model/`、`relay/`。核心就是渠道、令牌、分组倍率和失败重试。适合先看“一个小中转站最简单能长什么样”。注意它版本停在 v0.6.10，更多演进要看 New API。

## New API：把中转和计费做到完整

后端 Go + Gin，前端 React 19。重点看这几个位置：

- `middleware/distributor.go`：请求分配，提取令牌、模型、分组。
- `service/channel_select.go`、`model/channel_cache.go`、`model/channel_constraint.go`：渠道选择、优先级、加权随机、多 Key、亲和和约束过滤。
- `relay/` 和 `relaykit/`：四协议互转和上游适配。
- `service/billing_session.go`、`service/tiered_settle.go`、`pkg/billingexpr`：预扣、结算、阶梯表达式。
- `plugins/tasks/`：JS 异步任务插件。
- `service/channel_affinity.go` 和对应设置：渠道亲和。

数据层用 Ability 表把 `(group, model)` 索引到渠道，进程内存里再缓一层。部署可以是 SQLite/MySQL/PostgreSQL + Redis + 可选 ClickHouse 日志。

## Sub2API：账号池和并发控制

Go + Gin + Ent，前端 Vue 3，数据库 PostgreSQL 15+，缓存 Redis 7+，LGPL-3.0。目录看 `backend/internal/{config,model,service,handler,gateway}`。

主要看 `gateway/` 的转发和账号选择，`service/` 里的认证、计费缓存、调度、并发、OAuth 和用量记录。调度里有粘性会话和负载感知，`ConcurrencyService` 管按用户和按账号的并发槽。平台适配覆盖 Claude、OpenAI、Gemini、Antigravity、Grok，账号既有 OAuth 也有 API Key。它还有 `RunModeStandard`（正常计费）和 `RunModeSimple`（内部简化）。

这个项目特别适合对照学习“账号池 + 粘性会话 + 并发槽”。同时记住：它的 README 明说只面向技术学习研究，并提示了上游 ToS 风险。

## 壬远 AI 网关（Rainway）：控制面和数据面分开

它的组件拆得很清楚，适合学企业级架构：

| 组件 | 干什么 |
| --- | --- |
| AI Gateway API | 控制面：策略/配置变更、存储、下发，带 Dashboard |
| BFE | 数据面：流量转发和接入控制 |
| Conf Agent | 拉配置、触发热加载 |
| EPP | 调度器（基于 llm-d-router），多集群 endpoint 选择 |
| Log Reader | 读 BFE 访问日志发 Kafka |
| 可观测栈 | Kafka + Doris + Grafana（Compose 可选 profile） |

链路是：Dashboard 改配置 → 控制面 API → Conf Agent → BFE 热加载。功能上有集群多 API-Key 加权路由、模型定价/RMB 配额和路由 fallback。

## 其他几个，快速扫一眼

**LiteLLM**：Python 代理，核心看 proxy 入口 → router 按模型组选 deployment → 各 provider adapter。它的供应商覆盖和 `config.yaml` 风格很值得学，高并发性能要自己测。

**Bifrost**：Go，主打低延迟和 MCP。看 provider adapter、fallback、MCP gateway、usage stream。

**APISIX AI**：Lua 插件式，重点看 `ai-proxy`、`ai-proxy-multi`，以及限流、审核插件怎么挂到路由上。

**Higress**：Envoy + Istio，看 Wasm 插件和 K8s 原生模型路由配置。

**VoAPI**：Go + MySQL/Redis，看 JS 规则引擎、渠道 RPM/TPM、熔断、代理配置、日志分表和运营模块，适合学“网关 + 运营后台”一体化的设计。

## 横向放在一起看

| 项目 | 语言 | 架构 | 调度 / 号池 | 计费 | 协议 / 插件 |
| --- | --- | --- | --- | --- | --- |
| One API | Go | 单二进制 | 渠道分组、重试 | 倍率、兑换码 | OpenAI 兼容 |
| New API | Go + React | Gin + RelayKit | 优先级、权重、亲和、多 Key | 套餐、阶梯、缓存 | 四协议 |
| Sub2API | Go + Vue | Gin + Ent | 账号池、粘性、并发槽 | Token 计费、支付 | Claude/OpenAI/Gemini/Grok |
| Rainway | Go + BFE | 控制/数据面分离 | EPP 多集群、多 Key 加权 | 定价、RMB 配额 | 多供应商路由 |
| LiteLLM | Python | Proxy + SDK | 路由、fallback | 预算、spend | 100+ 供应商 |
| VoAPI | Go | 单体 + 运营 | RPM/TPM、熔断 | 多货币、阶梯 | 规则引擎 |

## 留三个问题

1. 在 New API 里，一次 429 之后会经过哪些文件和状态变化？
2. Sub2API 的粘性会话和 New API 的渠道亲和，相同点和不同点是什么？
3. Rainway 把控制面和数据面分开，解决了什么问题？
