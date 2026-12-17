---
title: 第 8 章 路由与负载均衡
description: 同一个模型挂着三家供应商，流量该先给谁？这是一本交通调度手册。
---

# 第 8 章 路由与负载均衡

假设同一个模型接了三家供应商：A 最便宜但偶尔排队，B 最稳但贵，C 是新签的备用渠道。现在来了一个请求，网关得在几毫秒内决定：用哪个模型、走哪条渠道、拿哪把 Key？

这就是路由。它不玄乎，本质上是给每个请求找一个“尽量便宜、尽量快、尽量不出错”的落点。

<DemoFrame src="/demos/routing.html" title="互动演示 · 第 8 章" height="620px" />

## 先对齐名字

客户嘴里说 `my-chat`，背后可能是 OpenAI 的某个模型，也可能是 Anthropic 的另一个。对外暴露稳定的模型别名，内部维护映射表：

```json
{
  "my-chat": [
    { "provider": "openai", "model": "gpt-4.1-mini", "channel_group": "default" },
    { "provider": "anthropic", "model": "claude-sonnet-4-5", "channel_group": "backup" }
  ]
}
```

好处很实际：客户端不用感知供应商变更，你想换默认模型、做灰度或者降级，改表就行。

## 先选优先级，再在层内抽签

New API 的 Ability 模型是个很经典的实现：每个 `(分组, 模型)` 对应多个渠道，每个渠道有 `priority` 和 `weight`。先只在最高优先级层里挑；这一层全挂了或被禁用了，才掉到下一层。同一层内部，按权重随机：

```go
func pickWeighted(channels []Channel) Channel {
  total := 0
  for _, c := range channels { total += c.Weight }
  roll := rand.Intn(total)
  for _, c := range channels {
    roll -= c.Weight
    if roll < 0 { return c }
  }
  return channels[len(channels)-1]
}
```

优先级决定“主备关系”，权重决定“同一层里流量怎么分”。理解这两件事，路由表就不难看了。

## 有些请求不能随便换人

多轮对话、工具调用、带 Prompt 缓存的请求，最好固定落在同一个渠道或 Key 上。原因很朴素：频繁换号，上游的缓存命中不了，上下文也可能丢。

常见做法是从 `session_id` 请求头或用户标识里抽一个亲和键，在 Redis 里记“这个会话 → 哪个渠道”，带 TTL，成功后刷新。New API 做了渠道亲和；Sub2API 做的是粘性会话，还特意提到 Nginx 默认会丢掉带下划线的头（比如 `session_id`），要开 `underscores_in_headers on`。

还有个坑：粘住的那把 Key 或渠道突然挂了，亲和映射必须马上删掉并重选，不能一直把流量往坏路上送。

## 自动分组和跨组回退

如果令牌属于 `auto` 分组，网关可以按授权顺序逐个分组尝试：先把第一个分组所有优先级耗尽，再切到下一个。适合套餐降级、跨团队共享池位、主备容量。

## 按价格、延迟和能力选

- 便宜优先：简单请求给便宜模型，失败或复杂度高再升级。
- 延迟优先：根据最近一段时间的 p95 和 TTFT，给快的渠道更高权重。
- 能力优先：带图片的只去支持视觉的模型，要工具调用或长上下文的同理。
- 语义路由：先用分类或向量判断问题难易，再决定大小模型。这个思路很好听，但误判不少，先离线评估、灰度放量。

## 失败了怎么退

错误要分类处理：401/403 禁用 Key，429 冷却，5xx/超时降级渠道，400/422 直接返给客户端不重试。重试还要有总次数和总超时预算，别把一次故障放大成流量风暴。连续失败的渠道自动摘除，过段时间用少量流量探测，好了再放回去。

## 三家项目的做法，放在一起看

New API 靠能力表加优先级分层、权重随机、多 Key 轮询/随机、渠道亲和、失败重试和自动禁用。Sub2API 更像账号调度器：粘性会话，按用户和账号限制并发，401 暂时移出调度，403 当权限失败，429 冷却。壬远 AI 网关把调度放进 EPP 和控制面配置，支持多集群、多 API-Key 加权路由、模型定价/RMB 配额和路由 fallback。

## 深挖 HiRoute：从“选渠道”走到“选模型阶段”

前面几节都在回答同一个模型下的问题：走哪条渠道、拿哪把 Key、挂了怎么退。HiRoute 把问题又往上推了一层：**同一个长任务里，不同阶段值不值得用更贵的主力模型？**

HiRoute 是 [higress-group/HiRoute](https://github.com/higress-group/HiRoute) 开源的本地智能路由引擎（Apache-2.0，Rust 实现）。它夹在你的 Agent（Codex、Claude Code、Qoder、Pi、OpenCode 等）和模型服务之间，不改变你熟悉的工作方式，只决定当前这一段工作交给“常规/经济模型组”还是“主力模型组”。下面结合它的官方指南和源码，拆开看它的实现原理、边界和可借鉴的细节。

### 1. 先把问题换掉：传统路由 vs 阶段选模

传统网关路由的输入是“渠道健康、优先级、权重、价格、延迟”，输出是“这次请求走哪个渠道/Key”。HiRoute 的输入是“任务时间线”，输出是“这一段工作用哪个模型组”。

它最典型的分工是：**大量资料整理交给经济模型，少数关键判断交给主力模型**。官方公开的 Astra × Qwen 案例里，同一验收标准下，整单 API 等价成本从 $1.95–$1.99 降到 $0.15–$0.16（约 90% 的下降；这是单个案例的估算，不是普遍承诺）。另一个长任务案例中，Qwen 做到一半被判定不胜任，自动交给 Astra 完成上下文交接与实现，最终通过 343 项验收。

这给网关设计者的启发是：**路由不一定是“把同一个模型分给不同供应商”，也可以是“把一个任务的不同阶段分给不同能力的模型”。** 两者不是替代关系：HiRoute 负责选模型组，模型组内部仍然可以接传统网关去做渠道、Key、限流、计费和故障切换。

### 2. 四种路由模式，先分清产品语义

源码用 `MaterializedRouteV1` 把路由拆成四种模式（[`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)）：

| 模式 | 怎么选 | 适合什么 |
|---|---|---|
| 固定模型（Fixed / Custom） | 按配置的候选顺序尝试，跳过能力不满足或暂时不可用的候选 | 需要可预测的固定顺序，或同一个模型不同订阅/API 来源 |
| 按难度分流（SmartSaving / Difficulty routing） | 用决策模型或本地启发式规则判断当前任务难度，选常规组或主力组 | 大量简单工作 + 少量复杂判断 |
| 自定义分支（Custom branches） | 先按任务条件判断类别（如写作/审阅），再在该分支内选常规/主力 | 不同任务类型需要不同模型组合 |
| 免费优先（FreeFirst） | 先按固定顺序尝试免费候选，耗尽后可停或回退到主力组 | 想尽量白嫖免费额度，又不想彻底失去兜底 |

这些模式只决定“候选组怎么选”；组内具体先试哪个模型，由下面会讲的 `GroupPolicyV1` 和确定性 Planner 决定。

### 3. 三问决策：把“难不难”拆成任务时间线

按难度分流（以及自定义分支）可以接决策模型。每条新用户消息到来时，决策模型在**一次请求里独立回答三个问题**：

1. **上一步做得怎么样？（competence score）**：对上一条实际执行阶段打分，默认用 0 / 0.5 / 1 三个锚点；同时进入模型表现报告和信任度建议。
2. **这一步有多难？（simple probability）**：判断当前用户任务需要多少推理和不确定性；它是“任务简单概率”，不是“模型答对的概率”。
3. **上一步的问题会带进下一步吗？（earlier problem relevance）**：如果上一步低于胜任下限、且问题仍与接下来的工作相关，就触发“低分保护”让主力接手；问题不再相关就解除保护。

第一轮没有上一步，只看难度。决策模型**只负责回答三个问题**，阈值、选组、执行都在 HiRoute 里，所以你可以调路由策略而不用改提示词。

决策模型看到一个经过约束的请求上下文：当前用户内容 + 允许的执行历史（用户内容、已接受的助手文本、有序工具名和粗粒度结果）；**不包含 system/developer 提示词、工具参数、工具结果正文和执行模型的凭据**。连接测试只发固定合成输入来检查协议字段和连通性，不能证明它在你真实任务上的判断准确率。

### 4. 选组公式：边界比“看起来差不多”重要

真正执行选组的代码在 [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs)。把它压成伪代码，核心逻辑大概是这样：

```text
如果分支只有一个组:
    直接选 Regular（SingleGroup）
如果本轮简单概率缺失/非法:
    选 Primary（DegreeUnavailable）
base = 简单概率 >= 阈值 ? Regular(SimpleTask) : Primary(ComplexTask)

如果上一步评分满足“新鲜、完整、可归属、同类别/同版本/同评分标准”，
且 score < 胜任下限:
    如果之前问题的相关概率 < 0.5:
        解除历史约束，返回 base            // Suppressed
    如果相关概率不可用:
        保守保留保护，返回 Primary         // RetainedUnavailable
    返回 Primary（LowCompetence）
返回 base
```

源码里真正做比较的几行很朴素（简化注释）：

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

然后才进入低分保护：它要求评分属于上一实际执行阶段、与当前类别/发布版本/评分标准一致、非 partial，且 `score < floor`。满足后如果问题仍相关，才把组改成 `Primary` 并记录 `LowCompetence`。

这些边界在 [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) 里被钉得很死：

- 简单概率 `0.8`、胜任分 `0.5` → Regular；`0.799` → Primary；`0.8` 配 `0.499` → Primary 低分保护；概率缺失 → Primary。
- 阈值设为 `0` 时，`0` 仍然算 Simple，但低分保护独立生效。
- 部分评分、跨任务类别、改过版本或评分标准不匹配的评分，不能触发保护。
- 每条新用户消息重新判断，不保留“上一轮升到主力就永远主力”的光标；单组分支直接 Regular。
- 相关概率 `< 0.5` 只解除历史约束，仍按本轮难度选组；复杂任务继续 Primary；相关概率不可用时保守保留保护。

“未评分不等于零分，旧的低分不会反复生效，主力阶段也可以触发下一次保护，但不会造出第三组。”这几句话基本概括了它的状态机。

### 5. 纯算法路径：不接决策模型也能路由

HiRoute 并不是“没有大模型就不能工作”。在按难度分流里，可以切换到**本地启发式规则（Heuristic rules）**；它不调用任何决策模型，没有额外网络延迟，也不会生成胜任分。

对应源码在 [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) 的 `ComplexityV1::decide`。它先做用户文本投影，把代码块/diff 元数据等结构信号抽出来，再按规则打分：

| 信号 | 加分 | 理由码 |
|---|---:|---|
| 命中用户自定义的复杂短语 | 直接判复杂 | `UserComplexPhrase` |
| 深度推理词（架构设计、系统设计、并发/死锁、性能优化、安全审计、根因分析、多目标权衡等） | +2 | `DeepReasoning` |
| 提到多个文件/模块，或出现“整个仓库/整个项目/跨模块”等广域词 | +2 | `MultiFileScope` |
| 至少 2 条编号/列表要求 | +1 | `MultiConstraint` |
| 实现类动作词（实现/编写/修复/调试/重构/测试/审查…） | +1 | `ImplementationAction` |
| 出现 diff 或堆栈/诊断信息 | +1 | `FailureOrDiffStructure` |
| 人类语义文本长度 500–1499（去空白字符） | +1 | `HumanLengthMedium` |
| 长度 ≥ 1500 | +2 | `HumanLengthLarge` |

阈值固定为 `3`（`COMPLEXITY_THRESHOLD`）：总分 `>= 3` 选 Primary，否则 Regular。结果里会带上 `complexity_score`、`threshold` 和 `reason_codes`，所以哪怕没有决策模型，你仍然能解释“为什么走了主力”。

几个容易忽略的细节：

- 纯续接（如“继续”“按上面做”）会被标成 `Unresolved` 并保守走主力/兜底，而不是假装自己知道上下文；如果原生证据能证明是同一任务里的工具续接，则继承已有决策。
- 它是本地、确定性、零外部调用的，适合先跑通或作为决策模型超时/不可用时的回退；但关键词和结构特征很粗，语言变化、表达方式改变都会影响命中，也**不会产生胜任度评分/低分保护/信任报告**。
- 源码里还有完整的结构特征提取（如多模块引用、代码块、diff、编号要求、非空白字符数），并用 `payload_digest` 把规则版本和关键词列表冻结进发布配置，避免“改了规则但历史决策无法追溯”。

### 6. 候选排序不是“随机抽签”，而是确定性 Planner

选完组之后，HiRoute 不是直接在候选列表里 `rand()`，而是用确定性 Planner 生成一份**冻结的候选账本（Frozen Candidate Ledger）**。Planner 的模块注释写得很直白：它没有端口，不能读凭证、运行时状态、网络、时钟、冷却或 observation；运行时只能消费它冻结出来的顺序（[`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)）。

组内排序策略有三种（`GroupPolicyV1`，见 [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)）：

| 组内策略 | 排序/排除规则 |
|---|---|
| `Manual` | 完全按配置声明的候选顺序，不做质量或价格重排 |
| `QualityFirst` | 必须有整体评分（`overall_score_tenths`），评分高优先；评分相同再看成本、亲和、成本类型（Free < Subscription < Paid < Unknown）、计算范围、声明顺序、稳定 binding |
| `CheapestWithRatingGuard` | 必须有一个带评分的质量锚点；低于“锚点分 - 允许差距”的候选直接排除，未评分也排除；通过后在合格候选里按有效成本从低到高排序，再按评分、亲和等打破平局 |

排序之前还有一层**资格过滤**：请求需要图片、工具、特定 tool choice、上下文窗口、最大输出、流式能力、特定 reasoning profile，或者候选的协议/路径/不透明状态不可移植，都会被标成不同的 `ExclusionReasonCodeV1` 排除掉。这样“选路”和“选能力”在同一份确定性账本里就完成了。

还有一个和路由很像的细节：**ContextHold（上下文保持偏好）**。如果上一轮成功的候选仍在当前首选组里，且 profile digest、reasoning profile 和当前请求资格都匹配，Planner 会把它插到候选账本最前面（`ContextModelHold`），并给有确认缓存或亲和关系的候选打上 `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak` 理由。它的目的和传统粘性会话一样：尽量复用模型上下文和提示词缓存。

### 7. 故障接力：按冻结顺序尝试，失败为什么退

候选账本冻结后，执行层只做一个有边界的游标遍历。结合 [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) 和 [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs)，规则可以记成四条：

1. **组内按序尝试**：当前候选失败，先看是否还能换同一候选上的下一把 Key；否则推进到下一个冻结候选。
2. **常规组 → 主力组**：常规候选耗尽后，可以接力到同一任务分支的主力组；直接选中主力组时只试主力，**不降级回常规**；单组分支耗尽就失败。
3. **草稿/失败不产生胜任分**：候选调用失败不是“模型不胜任”，不会生成 0 分，也不会触发下一次低分保护。
4. **提交后不换模型**：一旦开始向客户端交付回答（body commit 之后），就不再悄悄切换模型；只有 pre-commit 失败才允许接力。

`attempt_outcome` 还把失败分得很细：凭据或额度失败可以停留在同一 binding 换 Key；绑定过载/临时错误/超时可以推进下一个候选；协议错误、永久客户端错误、已提交后的失败不能乱换。这和传统网关里“401 禁用、429 冷却、5xx 降级、400 不重试”是同一套直觉，只是对象从 Key/渠道变成了“冻结候选 + 凭证”。

### 8. 切换边界：省下的钱，不会被缓存损失吃掉

HiRoute 的另一个关键取舍是**只在明确边界切换模型**：

- 同一轮里的连续工具调用，通常沿用本轮已经冻结的决策，不每步换模型；
- 用户发来新消息时重新判断；
- 上下文压缩/重建时，根据历史连续性决定是否重新判断；
- 上一轮使用的模型如果仍在新选中的同一组里可用，优先沿用，帮助复用上下文和 Prompt Cache。

官方缓存分析给出了一个直观结论：模型切换只在切换后的第一次请求丢缓存，之后的调用会重新命中；一次 40 次请求的编码任务里有 35 次沿用了已有选择。往更便宜的模型切，旧上下文重新处理一次往往仍比贵模型读缓存便宜；往更贵的模型切，是在为能力付费。不要为了“每步都最优”而在工具调用之间来回换模型。

### 9. 信任、观测和公开实验

**信任档位（Trust）**只改变路由，不改变 Agent 权限、工具审批或沙箱。源码里的 `contracts/routing/trust-levels.v1.json` 当前有四个命名档位：

| 档位 | simple probability 阈值 |
|---|---:|
| Trial（试用） | 0.9 |
| Familiar（熟悉，默认） | 0.8 |
| Trusted（信任） | 0.65 |
| Hands-off（放手） | 0.5 |

官方产品文档还列出 `Entrusted = 0`（把所有无低分保护的任务都尽量交给常规组），也支持填精确值；无论选哪档，适用的低分保护仍然独立生效。默认胜任下限是 0.5，所有阈值都以 0–1000 的整数千分位保存，避免浮点漂移。

观测记录会把“这次为什么选这个组”拆成可核对的事实：任务类别、简单概率、当次阈值、选中的组、原因、实际执行的候选和位置、后续评分及其覆盖范围/完整性。模型表现报告汇总阶段评分、常规组承担比例和费用估算；有足够证据时给上调/下调建议，并支持在最近 7 天活跃版本上回放。**已发布的计划、连接版本和评分标准是冻结的，草稿或后来的评分不会改写历史选组记录。**

公开实验的结果也很有参考价值：三问组合比“完整策略单问”更符合既定路由策略——工程场景 Jev 1.14 从 67.31% 提升到 96.15%，OpenAI Decisions 从 50.00% 到 91.35%；数学依赖场景 Jev 从 54.86% 到 100%，OpenAI Decisions 从 65.97% 到 88.89%。但要注意它的口径：这是**事后复核子集**的“选组准确率”，不是任务完成率或实际节省；Jev 和 OpenAI 的调用也不是同一时间；OpenAI 结果来自研究适配器，不代表内置连接的表现。读任何路由 benchmark 都要先看“测的到底是什么”。

### 10. 读源码的路线

想自己继续挖，可以按这个顺序看：

| 文件 | 看什么 |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | 官方代码地图：决策、路由、观察分别归谁管 |
| [`apps/website/content/guides/model-routing.zh.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.zh.md) | 产品行为、客户端限制、低分保护、失败接力的完整说明 |
| [`crates/gateway/src/core_runtime/classification/group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) | 选组、边界、低分保护、相关性、观察字段 |
| [`crates/gateway/src/core_runtime/classification/group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | 最值钱的边界测试 |
| [`crates/gateway/src/planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) | 确定性 Planner、`select_groups`、`apply_context_hold`、原因账本 |
| [`crates/gateway/src/planning/ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | Manual / QualityFirst / CheapestWithRatingGuard 排序 |
| [`crates/gateway/src/planning/complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | 纯本地启发式规则、词表、结构特征、阈值 3 |
| [`crates/gateway/src/runtime/driver/selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs)、[`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | 候选游标、失败分类、pre-commit 接力、换 Key |
| [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | 信任档位阈值 |
| [`news/2026-10-04-astra-qwen.zh-CN.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.zh-CN.md)、[`news/2026-10-14-routing-cache-cost.zh-CN.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.zh-CN.md) | 真实成本案例与缓存分析 |

### 11. 什么时候别用它

- **任务很短、每轮只有一两次调用**：切模型带来的收益有限，直接用固定模型更简单；缓存也来不及摊薄。
- **决策模型本身不可靠**：误判“简单/复杂”会让你在需要强推理时省错钱，或在不必要的地方升级；先用自己任务做离线评测。
- **把启发式规则当质量评估**：它只判断“文本像不像复杂任务”，不是胜任度；它没有低分保护和信任报告。
- **所有模型都在一个供应商、只是做渠道容灾**：传统网关的优先级、权重和 Key 池就够了。
- **涉及严格权限/审计**：HiRoute 的 Trust 不改权限、审批和沙箱，权限仍要由 Agent 和工具层自己管。

### 12. 动手实验：本地复现三问选组与纯算法规则

仓库里新增了 [`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing)，不接任何模型 API，直接把 HiRoute 的关键规则做成可运行测试：

```bash
node labs/model-routing/test.mjs
```

实验包含四个函数：`decideGroup`（阈值、低分保护、相关性、不可用）、`heuristicDecision`（本地词表 + 结构特征 + 阈值 3 + 续接回退）、`groupOrder`（常规→主力接力、主力不降级）、`nextRelayStep`（pre-commit 才允许接力、凭据/额度先换 Key）。测试覆盖了源码 `group_policy_tests.rs` 里的 0.8/0.5 边界、0.799/0.499、阈值 0、部分评分、跨类别、旧版本、相关概率 <0.5 与不可用、单组、以及纯启发式规则。

建议按这个顺序动手：

1. 先跑测试，再读 [`labs/model-routing/policy.mjs`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing)，对照 `group_policy.rs` 和 `complexity.rs` 看差异。
2. 给 `decideGroup` 加上 `Trial / Familiar / Trusted / Hands-off` 档位，补一组边界测试。
3. 把 `heuristicDecision` 的规则改成可配置，并写一个测试证明“改了规则会改变分数，但不会改写历史决策”。
4. 把 `nextRelayStep` 扩成多候选循环，记录每次尝试的 reason，模拟一次“常规组耗尽 → 主力组”的完整接力。

## 两个问题

1. 同一个模型接两家供应商，优先级相同、权重 3:1，这意味着什么？
2. 为什么多轮对话适合粘性会话？如果粘住的 Key 挂了，客户端该收到什么？

::: details 想再往下挖一层：路由和号池的分界线

路由层负责“选渠道”，号池层负责“在渠道里选 Key 并管理 Key 的状态”。分开写，逻辑会清楚很多。亲和映射要有失效策略：TTL、失败主动删、模型变更清空。健康检查别只测 TCP 握手，要发最小真实请求，只是别忘了探活本身也花钱。还有一个好习惯：把路由决策写进请求日志，不然以后查“为什么这单走了这家”会非常痛苦。
:::
