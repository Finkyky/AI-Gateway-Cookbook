---
title: 第 9 章 號池與金鑰池深入
seoTitle: "金鑰池排程：輪詢、權重與健康狀態"
description: "閘道器選好管道後，如何在可用金鑰間分配請求？比較輪詢、加權選擇和暫時停用後的恢復機制。"
---

# 第 9 章 號池與金鑰池深入

“號池”這個詞聽起來挺黑話。拆開其實很樸素：手裡有一堆上游 Key 或賬號，不能誰先搶到算誰的，得有人按規矩分配，壞了還要自動換下一個。

先別急著寫演算法，想像一個很常見的早晨：你有三把 Key，第一把昨晚觸頂限流了，第二把還有額度，第三把剛充值但需要驗證。十個人同時來調模型，閘道器得在幾十毫秒內挑出一把能用的，還不能把正在冷卻的那把又發出去。

下面這個演示就是這段邏輯的迷你版：切輪詢/加權/最少使用，再切“第一個 Key 返回 429”，看看閘道器怎麼跳過壞 Key。

<DemoFrame src="/demos/key-pool.html" title="演示：號池排程器" height="680px" />

## 幾個詞先分清

| 概念 | 是什麼 |
| --- | --- |
| 渠道 Channel | 一條上游配置：供應商型別、地址、模型、分組、優先順序 |
| Key / 號源 | 上游憑據：API Key、OAuth 賬號、訂閱賬號 |
| 金鑰池 | 一個渠道下的多把 API Key |
| 賬號池 / 號池 | 更寬泛：賬號、訂閱額度、會話、Cookie/OAuth Token 都在裡面 |
| 能力 Ability | `(分組, 模型)` 到渠道的對映 |

## 為什麼要搞這麼複雜

認真想一下，池化其實是被現實逼出來的：單把 Key 有 RPM、TPM 和併發上限，一個團隊根本不夠用；Key 會過期、被封、額度用完；不同賬號的價格、區域、模型許可權還不一樣。你不做狀態管理，就只能等出事了人工去換。

## 表怎麼設計

最核心是三張表：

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

選渠道查 abilities，選 Key 查 channel_keys。Key 的密文存在 `key_cipher`，介面只展示指紋；狀態和冷卻時間都在表裡，閘道器重啟也不會忘。

## 挑 Key 的幾種思路

輪詢最公平，維護一個下標挨個輪；隨機簡單，適合同質 Key；加權隨機適合容量不一樣的 Key；最少使用會挑當前用量最少的；生產裡更常見的是健康分——把失敗率、延遲、剩餘額度混在一起打分；再加一層優先順序，先主後備。

但比演算法更重要的是**過濾**：狀態不是 active、冷卻沒到、額度用完、併發佔滿的，全都要先踢掉。否則演算法再漂亮，也會把請求發給一把正在冷卻的 Key。

## 每把 Key 自己的約束

除了全侷限流，還得管單 Key 的 RPM/TPM、併發和在途請求。併發槽放 Redis，帶租約過期，程序崩了也能自動回收：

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

請求結束釋放槽位。釋放邏輯最好冪等，別因為重試把計數扣成負數。

## 一把 Key 的一生

```text
匯入 → 加密入庫 → 測試連通 → active
active --429/超時--> cooling（到 cooldown_until）
active --401/403/連續失敗--> disabled（等人工或定時探測）
disabled --探測成功--> active
```

冷卻時間優先聽上游的 `Retry-After`，拿不到就指數退避。收到 401/403 不要急著永久刪掉，先停用；冷卻到期先進入半開狀態，放一點點流量，成功再全開。還要注意：400/422 是請求本身的問題，不該把 Key 狀態改掉。

## 粘性會話的必要性

多輪對話、工具呼叫、Prompt 快取的請求，頻繁換 Key 會丟掉上游快取和上下文。做法是用 `session_id` 或使用者 ID 作為親和鍵，存 Redis 帶 TTL。粘住的 Key 失敗時，立刻刪掉親和重選，並告訴客戶端可以重試。

還有一個安全底線：粘性對映必須帶租戶維度，不能把 A 租戶的會話粘到 B 租戶的 Key 上。

## 不同專案的實現，對照著看

- **New API**：Ability 索引 + 優先順序/權重 + 多 Key 輪詢或隨機 + 渠道親和 + 失敗重試 + 渠道自動停用。
- **Sub2API**：OAuth/API Key 多賬號池 + 粘性會話 + 按使用者和賬號併發槽 + 401/403/429 分類處理 + 賬號測試。
- **壬遠 AI 閘道器**：控制面配置下發到 BFE/EPP，多叢集多 API-Key 加權路由，模型定價與 RMB 配額，路由 fallback。

## 必須說清楚的合規邊界

合法的情況是企業用自己的多把 API Key 做負載均衡和容災，或者通過官方授權的渠道分發。

但如果號池來自共享/轉售的訂閱賬號、盜用的憑據，或者是為了繞開上游風控，那就可能違反服務條款甚至法律。Sub2API 的 README 自己都寫了這種風險提示。寫教材、做產品，都得把這條線畫清楚，別把技術書寫成灰產手冊。

## 留給你的問題

1. 畫出 `channel_keys` 的狀態機，再補一個“半開探測”狀態。
2. 多輪對話粘住的 Key 返回 429，客戶端應該收到什麼？服務端要刪掉什麼？
3. 小團隊只有三把 Key，用輪詢就夠了嗎？什麼時候需要加權或健康分？

::: details 想再往下挖一層：排程器虛擬碼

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

每次失敗都要把錯誤分類寫回 Key/渠道狀態，排程器下一次才會自動避開；別指望業務層幫你收拾殘局。
:::

## 動手實驗：寫一個會冷卻和停用的 Key 池

配套程式碼在 labs/key-pool。先跑測試，再加 priority（先選高優先級、同層按權重）和半開探測；最後補一個「三把 Key 全 429」的測試。

~~~bash
node labs/key-pool/test.mjs
~~~

提示：調度器的價值在失敗分類；400/422 不應該把 Key 打入冷卻。

程式碼：[labs/key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool)
