---
title: 第 7 章 限流、配额与预算
seoTitle: "RPM 和 TPM 限流：如何设置配额和预算"
description: "为什么请求次数没超限也会收到 429？对照每分钟请求数、Token 用量和预算，理解不同限制的作用。"
---

# 第 7 章 限流、配额与预算

凌晨两点，告警把你叫醒。有人在压测环境发了一条请求，上下文塞了十万 token，还把输出上限拉满；一分钟不到，一把 Key 的额度去了一大截。

如果你只做了“每分钟最多 60 次请求”的限流，这个请求完全合规——它只算一次。问题在于，大模型调用的成本是按 token 跑的，请求次数根本拦不住它。

所以 AI 网关至少要同时看几个维度：每分钟请求数（RPM）、每秒请求数（RPS）、每分钟 token 数（TPM）、同时进行的请求数（并发）、日/月额度，以及钱的上限（预算）。还要能按渠道、按单把 Key 单独限额，防止把某个上游号源打爆。

<DemoFrame src="/demos/rate-limit.html" title="互动演示 · 第 7 章" height="620px" />

## 常用算法，挑合适的就行

固定窗口最简单，但窗口交界处可能瞬间通过双倍流量；滑动窗口更准一些，占用的内存也多；令牌桶允许一定突发、平均速率可控；漏桶输出恒定，适合保护慢下游；并发信号量专门限制同时在途的请求，流式长连接最需要它；配额账户则是累计扣减 token 或金额，用于套餐和预算。

别一上来就追求“最平滑的算法”。小流量、单节点，固定窗口或滑动窗口足够用；真正需要认真处理的是多节点共享计数。

## 多节点限流要原子

多个网关实例各自在内存里计数，实际额度会被放大成 N 倍。常见做法是把计数放 Redis，用 Lua 保证原子：

```lua
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local current = redis.call('INCR', key)
if current == 1 then
  redis.call('EXPIRE', key, window)
end
if current > limit then
  return 0
end
return 1
```

几个细节：限流键要带上租户、令牌、渠道、模型等作用域；Redis 挂了要提前想好是放行（fail-open）还是拒绝（fail-closed），按业务定，不要临场猜；TPM 一般是请求前估算、结束时按真实 usage 多退少补。

## 配额和预算是两本账

配额按 token、次数算，预算按钱算，混在一起容易把人绕晕。层级上可以有用户余额、令牌上限、分组套餐、模型单独限额，以及管理员设的每日/每月总花费上限。

扣减最好分两步：请求前检查并预扣，完成后按实际用量结算，失败的退款。并发请求同时来的时候，预扣必须是原子的，否则余额会被扣成负数。

## 超限了好歹说句人话

返回标准的 `429 Too Many Requests`，带 `Retry-After` 或 `X-RateLimit-*`：

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 0
Content-Type: application/json

{"error":{"type":"rate_limit_exceeded","message":"TPM limit exceeded, retry after 12s"}}
```

别把“请求太快”“额度用尽”“并发占满”“余额不足”全混成一个错误，客户端要能据此决定是退避重试、充值，还是放弃。

## 两个问题

1. 你的请求平均输入 2 万 token，RPM=60、TPM=10 万，哪个会先触发？
2. Redis 不可用的时候，你选 fail-open 还是 fail-closed？按具体业务说说理由。

::: details 想再往下挖一层：并发槽和流式请求

并发槽在请求开始时占用，流关闭或取消时释放，最好带超时自动回收，避免进程崩了槽位泄漏。WebSocket 这类长连接按会话周期算，断开和心跳超时都要清理。预扣额度时用“最大输出 token × 单价 + 输入 token”保守估算，结算时再按真实值退补。还有一个常见错误：把限流失败（429）和余额不足（402/403）混成一个错误，排查的时候会很痛苦。
:::

## 动手实验：让限流器真的拒绝请求

配套代码在 labs/rate-limit。先跑 Node 版本，再看 Redis Lua 版本；把滑动窗口改成返回剩余额度，或给令牌桶增加 Retry-After。

~~~bash
node labs/rate-limit/test.mjs
~~~

提示：用两个不同 key 测试隔离，再考虑“Redis 挂了”时应该 fail-open 还是 fail-closed。

代码：[labs/rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit)
