# Lab 1: 最小网关 / Minimal gateway

对应第 16 章。实现一个能实际运行的网关骨架：客户端令牌鉴权、请求体大小限制、上游转发、流式透传、超时、客户端断开取消。

```bash
# 两个终端分别运行
node labs/minimal-gateway/mock-upstream.mjs
node labs/minimal-gateway/server.mjs

# 或者直接跑自动化测试
node labs/minimal-gateway/test.mjs
```

练习：

1. 把 `timeoutMs` 调成 5ms，观察网关如何处理上游超时。
2. 给 `createGateway` 加一个 `maxRetries`，只对 429/5xx 重试一次，并保证不重复发送已开始的流。
3. 加一个 `GET /healthz`，返回当前时间与版本号。
4. 把 `mock-upstream` 的流拆成更小的 chunk，验证客户端仍然能逐块收到。
