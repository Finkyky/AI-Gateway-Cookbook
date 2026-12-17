# Lab 4: 号池调度 / Key pool

对应第 9 章。这个实验故意不接真实上游，只把 Key 的状态机、加权选择、冷却和禁用跑出来。

```bash
node labs/key-pool/test.mjs
```

练习：

1. 加 `priority` 字段：先选最高优先级的可用 Key，同层再按权重。
2. 把 `markSuccess` 改成只在半开探测成功时调用，思考它和普通成功的区别。
3. 给每个 Key 增加 RPM/TPM 和并发槽，并让 `pick()` 先过滤再加权。
4. 写一个“三个 Key 全部 429”的测试，确认调度器不会无限重试同一个 Key。
