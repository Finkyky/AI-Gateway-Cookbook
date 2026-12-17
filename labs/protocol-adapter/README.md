# Lab 2: 协议适配 / Protocol adapter

对应第 5 章。把同一个 `{ system, prompt }` 统一请求映射成四种真实协议。测试就是一张最小的“协议矩阵”，也演示了为什么适配层需要单独测试。

```bash
node labs/protocol-adapter/test.mjs
```

练习：

1. 给四个协议都加上 `maxTokens` 参数，并保持字段名不同。
2. 实现 `fromOpenAIResponse`，把上游响应归一成 `{ text, usage }`。
3. 给 Gemini 加上 `safetySettings`，并写一个测试确认它不会影响其他协议。
4. 增加一个“未知协议”分支，返回明确的错误，而不是静默丢字段。
