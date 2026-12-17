# Lab 5: 计费 / Billing

对应第 11 章。用整数 micros 表示金额，演示预备、结算、退款和幂等状态。真实系统还要把状态写进数据库，并用 request_id 做唯一约束。

```bash
node labs/billing/test.mjs
```

练习：

1. 给 `reserve` 加一个并发测试：两个 session 同时扣同一个余额，如何保证不超扣？
2. 给 `settle` 增加“实际超出预扣”时的补扣逻辑，并失败时回滚。
3. 加一个 `BillingLedger`，记录 reserve / settle / refund 三条流水，测试幂等重放。
4. 把 micros 换成书中提到的 quota 整数单位，写一个换算函数。
