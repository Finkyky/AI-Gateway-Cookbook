# Lab 3: 限流 / Rate limiting

对应第 7 章。`limiter.mjs` 提供两种纯 Node 实现，方便理解行为；`sliding-window.lua` 是生产环境放进 Redis 的原子版本。

```bash
node labs/rate-limit/test.mjs
```

Redis 版本（自身有 Redis 时）：

```bash
redis-cli --eval labs/rate-limit/sliding-window.lua limiter:tenant-a , 5 60000 1700000000000 req-1
```

练习：

1. 把滑动窗口改成“返回值带剩余额度”，并用测试覆盖。
2. 给令牌桶增加 `Retry-After` 建议值。
3. 在 Lua 里加上 TPM：同时记录请求数和 token 数，两个都满足才放行。
4. 写一个并发测试，确认两个请求不会同时越过上限（提示：真实 Redis 脚本才是原子边界）。
