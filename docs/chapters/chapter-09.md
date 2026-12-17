---
title: 第 9 章 号池与密钥池深入
seoTitle: "密钥池调度：轮询、权重与健康状态"
description: "网关选好渠道后，如何在可用密钥间分配请求？比较轮询、加权选择和暂时停用后的恢复机制。"
---

# 第 9 章 号池与密钥池深入

“号池”这个词听起来挺黑话。拆开其实很朴素：手里有一堆上游 Key 或账号，不能谁先抢到算谁的，得有人按规矩分配，坏了还要自动换下一个。

先别急着写算法，想象一个很常见的早晨：你有三把 Key，第一把昨晚触顶限流了，第二把还有额度，第三把刚充值但需要验证。十个人同时来调模型，网关得在几十毫秒内挑出一把能用的，还不能把正在冷却的那把又发出去。

下面这个演示就是这段逻辑的迷你版：切轮询/加权/最少使用，再切“第一个 Key 返回 429”，看看网关怎么跳过坏 Key。

<DemoFrame src="/demos/key-pool.html" title="演示：号池调度器" height="680px" />

## 几个词先分清

| 概念 | 是什么 |
| --- | --- |
| 渠道 Channel | 一条上游配置：供应商类型、地址、模型、分组、优先级 |
| Key / 号源 | 上游凭据：API Key、OAuth 账号、订阅账号 |
| 密钥池 | 一个渠道下的多把 API Key |
| 账号池 / 号池 | 更宽泛：账号、订阅额度、会话、Cookie/OAuth Token 都在里面 |
| 能力 Ability | `(分组, 模型)` 到渠道的映射 |

## 为什么要搞这么复杂

认真想一下，池化其实是被现实逼出来的：单把 Key 有 RPM、TPM 和并发上限，一个团队根本不够用；Key 会过期、被封、额度用完；不同账号的价格、区域、模型权限还不一样。你不做状态管理，就只能等出事了人工去换。

## 表怎么设计

最核心是三张表：

```sql
CREATE TABLE channels (
  id BIGSERIAL PRIMARY KEY,
  name TEXT, provider TEXT, base_url TEXT,
  group_name TEXT, priority INT DEFAULT 0, weight INT DEFAULT 1,
  status TEXT DEFAULT 'enabled'
);

CREATE TABLE channel_keys (
  id BIGSERIAL PRIMARY KEY,
  channel_id BIGINT REFERENCES channels(id),
  key_cipher BYTEA NOT NULL,
  key_fingerprint TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active|cooling|disabled
  cooldown_until TIMESTAMPTZ,
  used_requests BIGINT DEFAULT 0,
  fail_count INT DEFAULT 0
);

CREATE TABLE abilities (
  group_name TEXT, model TEXT, channel_id BIGINT,
  enabled BOOLEAN DEFAULT true,
  priority INT, weight INT,
  PRIMARY KEY (group_name, model, channel_id)
);
```

选渠道查 abilities，选 Key 查 channel_keys。Key 的密文存在 `key_cipher`，界面只展示指纹；状态和冷却时间都在表里，网关重启也不会忘。

## 挑 Key 的几种思路

轮询最公平，维护一个下标挨个轮；随机简单，适合同质 Key；加权随机适合容量不一样的 Key；最少使用会挑当前用量最少的；生产里更常见的是健康分——把失败率、延迟、剩余额度混在一起打分；再加一层优先级，先主后备。

但比算法更重要的是**过滤**：状态不是 active、冷却没到、额度用完、并发占满的，全都要先踢掉。否则算法再漂亮，也会把请求发给一把正在冷却的 Key。

## 每把 Key 自己的约束

除了全局限流，还得管单 Key 的 RPM/TPM、并发和在途请求。并发槽放 Redis，带租约过期，进程崩了也能自动回收：

```lua
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local lease = tonumber(ARGV[2])
local n = redis.call('INCR', key)
if n == 1 then redis.call('EXPIRE', key, lease) end
if n > limit then
  redis.call('DECR', key)
  return 0
end
return 1
```

请求结束释放槽位。释放逻辑最好幂等，别因为重试把计数扣成负数。

## 一把 Key 的一生

```text
导入 → 加密入库 → 测试连通 → active
active --429/超时--> cooling（到 cooldown_until）
active --401/403/连续失败--> disabled（等人工或定时探测）
disabled --探测成功--> active
```

冷却时间优先听上游的 `Retry-After`，拿不到就指数退避。收到 401/403 不要急着永久删掉，先禁用；冷却到期先进入半开状态，放一点点流量，成功再全开。还要注意：400/422 是请求本身的问题，不该把 Key 状态改掉。

## 粘性会话的必要性

多轮对话、工具调用、Prompt 缓存的请求，频繁换 Key 会丢掉上游缓存和上下文。做法是用 `session_id` 或用户 ID 作为亲和键，存 Redis 带 TTL。粘住的 Key 失败时，立刻删掉亲和重选，并告诉客户端可以重试。

还有一个安全底线：粘性映射必须带租户维度，不能把 A 租户的会话粘到 B 租户的 Key 上。

## 不同项目的实现，对照着看

- **New API**：Ability 索引 + 优先级/权重 + 多 Key 轮询或随机 + 渠道亲和 + 失败重试 + 渠道自动禁用。
- **Sub2API**：OAuth/API Key 多账号池 + 粘性会话 + 按用户和账号并发槽 + 401/403/429 分类处理 + 账号测试。
- **壬远 AI 网关**：控制面配置下发到 BFE/EPP，多集群多 API-Key 加权路由，模型定价与 RMB 配额，路由 fallback。

## 必须说清楚的合规边界

合法的情况是企业用自己的多把 API Key 做负载均衡和容灾，或者通过官方授权的渠道分发。

但如果号池来自共享/转售的订阅账号、盗用的凭据，或者是为了绕开上游风控，那就可能违反服务条款甚至法律。Sub2API 的 README 自己都写了这种风险提示。写教材、做产品，都得把这条线画清楚，别把技术书写成灰产手册。

## 留给你的问题

1. 画出 `channel_keys` 的状态机，再补一个“半开探测”状态。
2. 多轮对话粘住的 Key 返回 429，客户端应该收到什么？服务端要删掉什么？
3. 小团队只有三把 Key，用轮询就够了吗？什么时候需要加权或健康分？

::: details 想再往下挖一层：调度器伪代码

```text
pick(channel, request):
  candidates = keys(channel).filter(k =>
    k.status == active and
    rpm_ok(k) and tpm_ok(k) and concurrency_ok(k))
  if empty: return None
  if affinity(request) exists and in candidates: return affinity key
  key = strategy(candidates)
  acquire_slot(key)
  return key
```

每次失败都要把错误分类写回 Key/渠道状态，调度器下一次才会自动避开；别指望业务层帮你收拾残局。
:::

## 动手实验：写一个会冷却和禁用的 Key 池

配套代码在 labs/key-pool。先跑测试，再加 priority（先选高优先级、同层按权重）和半开探测；最后补一个“三把 Key 全 429”的测试。

~~~bash
node labs/key-pool/test.mjs
~~~

提示：调度器的价值在失败分类；400/422 不应该把 Key 打入冷却。

代码：[labs/key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool)
