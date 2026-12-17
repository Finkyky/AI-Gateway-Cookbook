---
title: 第 20 章 原始碼導讀：主流專案怎麼寫的
seoTitle: "開源 AI 閘道器原始碼導讀：跟蹤一次請求"
description: "沿著一次請求找到入口、路由、協定適配和計費模組，比較不同開源閘道器的實現方式。"
---

# 第 20 章 原始碼導讀：主流專案怎麼寫的

第一次開啟 New API 或者 LiteLLM 的倉庫，幾千個檔案撲面而來，很容易看兩眼就想關掉。

讀原始碼別從最早的檔案一行行啃。先跑起來，發一次請求，看日誌；然後從 HTTP 路由入口順著中介軟體、控制器、service 一路摸到上游介面卡；再翻資料庫表，看看渠道、Key、令牌、日誌存在哪；最後故意製造一次 429 或餘額不足，看狀態怎麼變。四步下來，框架就熟了一大半。

下面挑幾個有代表性的專案，說說去哪兒看。

<DemoFrame src="/demos/source-map.html" title="互動示範 · 第 20 章" height="620px" />

## One API：極簡樣板

Go 單二進位制，前端嵌在裡面，模組少而直：`router/`、`controller/`、`middleware/`、`model/`、`relay/`。核心就是渠道、令牌、分組倍率和失敗重試。適合先看“一個小中轉站最簡單能長什麼樣”。注意它版本停在 v0.6.10，更多演進要看 New API。

## New API：把中轉和計費做到完整

後端 Go + Gin，前端 React 19。重點看這幾個位置：

- `middleware/distributor.go`：請求分配，提取令牌、模型、分組。
- `service/channel_select.go`、`model/channel_cache.go`、`model/channel_constraint.go`：渠道選擇、優先順序、加權隨機、多 Key、親和和約束過濾。
- `relay/` 和 `relaykit/`：四協議互轉和上游適配。
- `service/billing_session.go`、`service/tiered_settle.go`、`pkg/billingexpr`：預扣、結算、階梯表示式。
- `plugins/tasks/`：JS 非同步任務外掛。
- `service/channel_affinity.go` 和對應設定：渠道親和。

資料層用 Ability 表把 `(group, model)` 索引到渠道，程序記憶體裡再緩一層。部署可以是 SQLite/MySQL/PostgreSQL + Redis + 可選 ClickHouse 日誌。

## Sub2API：賬號池和併發控制

Go + Gin + Ent，前端 Vue 3，資料庫 PostgreSQL 15+，快取 Redis 7+，LGPL-3.0。目錄看 `backend/internal/{config,model,service,handler,gateway}`。

主要看 `gateway/` 的轉發和賬號選擇，`service/` 裡的認證、計費快取、排程、併發、OAuth 和用量記錄。排程裡有粘性會話和負載感知，`ConcurrencyService` 管按使用者和按賬號的併發槽。平臺適配覆蓋 Claude、OpenAI、Gemini、Antigravity、Grok，賬號既有 OAuth 也有 API Key。它還有 `RunModeStandard`（正常計費）和 `RunModeSimple`（內部簡化）。

這個專案特別適合對照學習“賬號池 + 粘性會話 + 併發槽”。同時記住：它的 README 明說只面向技術學習研究，並提示了上游 ToS 風險。

## 壬遠 AI 閘道器（Rainway）：控制面和資料面分開

它的元件拆得很清楚，適合學企業級架構：

| 元件 | 幹什麼 |
| --- | --- |
| AI Gateway API | 控制面：策略/配置變更、儲存、下發，帶 Dashboard |
| BFE | 資料面：流量轉發和接入控制 |
| Conf Agent | 拉配置、觸發熱載入 |
| EPP | 排程器（基於 llm-d-router），多叢集 endpoint 選擇 |
| Log Reader | 讀 BFE 訪問日誌發 Kafka |
| 可觀測棧 | Kafka + Doris + Grafana（Compose 可選 profile） |

鏈路是：Dashboard 改配置 → 控制面 API → Conf Agent → BFE 熱載入。功能上有叢集多 API-Key 加權路由、模型定價/RMB 配額和路由 fallback。

## 其他幾個，快速掃一眼

**LiteLLM**：Python 代理，核心看 proxy 入口 → router 按模型組選 deployment → 各 provider adapter。它的供應商覆蓋和 `config.yaml` 風格很值得學，高併發效能要自己測。

**Bifrost**：Go，主打低延遲和 MCP。看 provider adapter、fallback、MCP gateway、usage stream。

**APISIX AI**：Lua 外掛式，重點看 `ai-proxy`、`ai-proxy-multi`，以及限流、稽核外掛怎麼掛到路由上。

**Higress**：Envoy + Istio，看 Wasm 外掛和 K8s 原生模型路由配置。

**VoAPI**：Go + MySQL/Redis，看 JS 規則引擎、渠道 RPM/TPM、熔斷、代理配置、日誌分表和運營模組，適合學“閘道器 + 運營後臺”一體化的設計。

## 橫向放在一起看

| 專案 | 語言 | 架構 | 排程 / 號池 | 計費 | 協議 / 外掛 |
| --- | --- | --- | --- | --- | --- |
| One API | Go | 單二進位制 | 渠道分組、重試 | 倍率、兌換碼 | OpenAI 相容 |
| New API | Go + React | Gin + RelayKit | 優先順序、權重、親和、多 Key | 套餐、階梯、快取 | 四協議 |
| Sub2API | Go + Vue | Gin + Ent | 賬號池、粘性、併發槽 | Token 計費、支付 | Claude/OpenAI/Gemini/Grok |
| Rainway | Go + BFE | 控制/資料面分離 | EPP 多叢集、多 Key 加權 | 定價、RMB 配額 | 多供應商路由 |
| LiteLLM | Python | Proxy + SDK | 路由、fallback | 預算、spend | 100+ 供應商 |
| VoAPI | Go | 單體 + 運營 | RPM/TPM、熔斷 | 多貨幣、階梯 | 規則引擎 |

## 留三個問題

1. 在 New API 裡，一次 429 之後會經過哪些檔案和狀態變化？
2. Sub2API 的粘性會話和 New API 的渠道親和，相同點和不同點是什麼？
3. Rainway 把控制面和資料面分開，解決了什麼問題？
