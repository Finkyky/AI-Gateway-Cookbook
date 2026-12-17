# Lab 6: HiRoute 风格的三问选组 / Stage model routing

对应第 8 章的 HiRoute 深挖。把“简单概率阈值 + 胜任分下限 + 低分保护 + 问题相关性 + 纯本地启发式规则 + 候选接力”做成一个不依赖网络的本地策略实验。

```bash
node labs/model-routing/test.mjs
```

测试用例对照了 HiRoute 源码 `group_policy_tests.rs` 的关键边界：

- 0.8 / 0.5 的“刚刚好”边界：`>=` 进常规组，`<` 触发保护；
- 缺失复杂度结果 → 主力组（`degree_unavailable`）；
- 部分评分、跨任务类别、旧计划版本不能触发保护；
- 之前问题的相关概率 `< 0.5` 时解除历史约束；不可用时保守保留；
- 直接选中主力组时，候选耗尽也不能降级回常规组；
- 响应提交后不再切换模型；
- 纯启发式规则：深度词 + 多文件范围、编号约束、实现动作、diff/堆栈、长度阈值 3、用户复杂短语直接命中、续接回退。对应 `crates/gateway/src/planning/complexity.rs` 的 `ComplexityV1::decide`。

练习：

1. 加上 `trust` 档位：Trial 0.9 / Familiar 0.8 / Trusted 0.65 / Hands-off 0.5。
2. 给 `groupOrder` 增加自定义分支的单组情况。
3. 把 `nextRelayStep` 扩展成真正按候选列表尝试，并把每次尝试记录成 reason ledger。
4. 对照源文件 `crates/gateway/src/core_runtime/classification/group_policy.rs`，找出本实验刻意省略的 observation / applicability 细节，并补一条测试。
5. 对照 `complexity.rs` 把 `heuristicDecision` 的词表和阈值做成可配置，并验证修改规则不会改写历史决策。
