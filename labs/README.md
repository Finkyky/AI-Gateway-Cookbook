# 动手实验室 / Hands-on Labs

这些实验不依赖真实模型 API Key，也不依赖 Redis、数据库或 Docker。只要有 Node.js 20+，就能把书里的核心机制跑起来。

These labs need no real model API key, Redis, database, or Docker. Node.js 20+ is enough.

| Lab | 对应章节 | 你会亲手实现 |
|---|---|---|
| `minimal-gateway/` | 第 16 章 | 一个带鉴权、流式转发、超时和客户端断开取消的最小网关 |
| `protocol-adapter/` | 第 5 章 | OpenAI Chat / Responses / Anthropic / Gemini 四种请求体映射 |
| `rate-limit/` | 第 7 章 | 滑动窗口和令牌桶，另附 Redis Lua 版本 |
| `key-pool/` | 第 9 章 | Key 状态机、加权选择、冷却和禁用 |
| `billing/` | 第 11 章 | 预扣、结算、退款和幂等思路 |
| `model-routing/` | 第 8 章 | HiRoute 风格的三问选组、纯启发式规则、低分保护与候选接力 |

运行方式：

```bash
node labs/minimal-gateway/test.mjs
node labs/protocol-adapter/test.mjs
node labs/rate-limit/test.mjs
node labs/key-pool/test.mjs
node labs/billing/test.mjs
node labs/model-routing/test.mjs
```

每个目录都有独立 README，先看说明，再改代码，再跑测试。
