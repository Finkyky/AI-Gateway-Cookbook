---
title: 第 7 章 限流、配額與預算
seoTitle: "RPM 和 TPM 限流：如何設定配額和預算"
description: "為什麼請求次數沒超限也會收到 429？對照每分鐘請求數、Token 用量和預算，理解不同限制的作用。"
---

# 第 7 章 限流、配額與預算

凌晨兩點，告警把你叫醒。有人在壓測環境發了一條請求，上下文塞了十萬 token，還把輸出上限拉滿；一分鐘不到，一把 Key 的額度去了一大截。

如果你只做了“每分鐘最多 60 次請求”的限流，這個請求完全合規——它只算一次。問題在於，大模型呼叫的成本是按 token 跑的，請求次數根本攔不住它。

所以 AI 閘道器至少要同時看幾個維度：每分鐘請求數（RPM）、每秒請求數（RPS）、每分鐘 token 數（TPM）、同時進行的請求數（併發）、日/月額度，以及錢的上限（預算）。還要能按渠道、按單把 Key 單獨限額，防止把某個上游號源打爆。

<DemoFrame src="/demos/rate-limit.html" title="互動示範 · 第 7 章" height="620px" />

## 常用演算法，挑合適的就行

固定視窗最簡單，但視窗交界處可能瞬間通過雙倍流量；滑動視窗更準一些，佔用的記憶體也多；令牌桶允許一定突發、平均速率可控；漏桶輸出恆定，適合保護慢下游；併發訊號量專門限制同時在途的請求，流式長連線最需要它；配額賬戶則是累計扣減 token 或金額，用於套餐和預算。

別一上來就追求“最平滑的演算法”。小流量、單節點，固定視窗或滑動視窗足夠用；真正需要認真處理的是多節點共享計數。

## 多節點限流要原子

多個閘道器例項各自在記憶體裡計數，實際額度會被放大成 N 倍。常見做法是把計數放 Redis，用 Lua 保證原子：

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

幾個細節：限流鍵要帶上租戶、令牌、渠道、模型等作用域；Redis 掛了要提前想好是放行（fail-open）還是拒絕（fail-closed），按業務定，不要臨場猜；TPM 一般是請求前估算、結束時按真實 usage 多退少補。

## 配額和預算是兩本賬

配額按 token、次數算，預算按錢算，混在一起容易把人繞暈。層級上可以有使用者餘額、令牌上限、分組套餐、模型單獨限額，以及管理員設的每日/每月總花費上限。

扣減最好分兩步：請求前檢查並預扣，完成後按實際用量結算，失敗的退款。併發請求同時來的時候，預扣必須是原子的，否則餘額會被扣成負數。

## 超限了好歹說句人話

返回標準的 `429 Too Many Requests`，帶 `Retry-After` 或 `X-RateLimit-*`：

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 0
Content-Type: application/json

{"error":{"type":"rate_limit_exceeded","message":"TPM limit exceeded, retry after 12s"}}
```

別把“請求太快”“額度用盡”“併發佔滿”“餘額不足”全混成一個錯誤，客戶端要能據此決定是退避重試、充值，還是放棄。

## 兩個問題

1. 你的請求平均輸入 2 萬 token，RPM=60、TPM=10 萬，哪個會先觸發？
2. Redis 不可用的時候，你選 fail-open 還是 fail-closed？按具體業務說說理由。

::: details 想再往下挖一層：併發槽和流式請求

併發槽在請求開始時佔用，流關閉或取消時釋放，最好帶超時自動回收，避免程序崩了槽位洩漏。WebSocket 這類長連線按會話週期算，斷開和心跳超時都要清理。預扣額度時用“最大輸出 token × 單價 + 輸入 token”保守估算，結算時再按真實值退補。還有一個常見錯誤：把限流失敗（429）和餘額不足（402/403）混成一個錯誤，排查的時候會很痛苦。
:::

## 動手實驗：讓限流器真的拒絕請求

配套程式碼在 labs/rate-limit。先跑 Node 版本，再看 Redis Lua 版本；把滑動視窗改成回傳剩餘額度，或替令牌桶加上 Retry-After。

~~~bash
node labs/rate-limit/test.mjs
~~~

提示：用兩個不同 key 測試隔離，再考慮「Redis 掛了」時應該 fail-open 還是 fail-closed。

程式碼：[labs/rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit)
