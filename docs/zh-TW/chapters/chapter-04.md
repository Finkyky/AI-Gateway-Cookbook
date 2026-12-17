---
title: 第 4 章 術語表與生態地圖
seoTitle: "AI 閘道器術語與開源專案地圖"
description: "對照模型、管道、供應商和權杖的含義，再看開源代理、閘道器平臺和代管服務分別適合什麼場景。"
---

# 第 4 章 術語表與生態地圖

第一次開啟一個開源閘道器的 README，很容易被滿屏的英文詞砸暈：channel、key、ability、token、quota、fallback、affinity……都認識，連在一起就不知道在說啥。

先把幾個最常撞見的詞翻譯一下：

| 詞 | 人話 |
| --- | --- |
| Provider / 供應商 | 提供模型 API 的廠商，如 OpenAI、Anthropic、Gemini、DeepSeek |
| Channel / 渠道 | 閘道器裡的一條上游配置：地址、認證、能提供的模型、分組、權重 |
| Upstream Key / 號源 | 上游發給你的憑據，可能是一把 API Key，也可能是一個 OAuth 賬號 |
| Key Pool / 號池 | 一組能輪換使用的 Key 或賬號，帶排程、限流、停用和恢復 |
| Model Alias / 模型別名 | 對外暴露的統一模型名，內部對映到不同供應商的真實模型 |
| Ability / 能力 | `(分組, 模型)` 到渠道的對映，用來篩出候選渠道 |
| Client Token / 令牌 | 閘道器發給呼叫方的虛擬金鑰，常見字首 `sk-` |
| Quota / 配額 | 一個賬戶或令牌能用的額度，可以是錢、token 或次數 |
| RPM / TPM | 每分鐘請求數 / 每分鐘 token 數 |
| Fallback / 回退 | 主渠道失敗後自動換備用渠道或模型 |
| Affinity / 親和 | 讓某個使用者或會話固定落在同一個渠道/Key 上，也叫粘性會話 |
| MCP | 讓模型呼叫外部工具和資料的協議 |

<DemoFrame src="/demos/ecosystem-map.html" title="互動示範 · 第 4 章" height="620px" />

## 市面上的專案，其實分幾派

很多人拿一個表格把 LiteLLM、New API、Cloudflare 放在一起比，比完更迷糊，因為它們根本不是同一種東西。

**第一派：多供應商代理。** 目標是“一個介面接一百家模型”。代表是 Python 的 LiteLLM（虛擬 Key、預算、成本追蹤），Go 的 Bifrost（主打低延遲和 MCP），TypeScript 的 Portkey Gateway。它們適合想自己拿回控制權的技術團隊。

**第二派：從傳統 API 閘道器長出來的。** Apache APISIX、Kong、Higress，以及 Envoy 系改名後的 Agent Router。它們本來就有流量治理的底子，AI 功能是以外掛形式補上去的。已有這些閘道器的團隊接起來最順。

**第三派：企業流量閘道器。** AISIX（API7 的 Rust 閘道器，帶語義路由/快取、護欄、MCP），以及壬遠 AI 閘道器（Rainway，基於 BFE，控制面和資料面分開，靠 EPP 做多叢集排程，Log Reader 接 Kafka 做觀測）。這類專案思考的不只是“轉發”，還有大規模部署和治理。

**第四派：國內的中轉與號池平臺。** 這一派跟“收費、髮卡、運營”貼得最近：

- **One API**：Go 寫的經典極簡中轉，MIT 協議，渠道、令牌、兌換碼、分組倍率都有，單二進位制就能跑。現在版本停在 v0.6.10，更多是拿來當基線看。
- **New API**：在 One API 上繼續演進，Go + Gin + React 19，核心是 RelayKit 四協議互轉、渠道優先順序和權重、多 Key 池、渠道親和、訂閱/階梯計費，還能接 ClickHouse 存日誌。許可證是 AGPLv3，帶附加署名條款。
- **Sub2API**：Go + Gin + Ent、Vue 3、PostgreSQL、Redis，把 Claude/OpenAI/Gemini/Grok 的訂閱賬號變成 API 給多人用。賬號池、粘性會話、按使用者/賬號的併發控制都做得比較細。它的 README 專門提示了可能違反上游服務條款的風險，這一點教材裡也必須反覆講清楚。
- **VoAPI**：Go + MySQL/Redis，帶規則引擎、多貨幣、渠道和單 Key 的 RPM/TPM、熔斷、日誌分表，偏“閘道器 + 運營後臺”一體。

這五個專案正好各代表一面：One API 是極簡樣板，New API 看完整中轉和計費，Sub2API 看賬號池排程，Rainway 看架構分離，VoAPI 看運營擴充套件。後面原始碼導讀會逐個過一遍。

**第五派：SaaS 和模型路由器。** Cloudflare AI Gateway 在邊緣做快取和限流，Vercel AI Gateway 做預算和預算 API，OpenRouter 把幾百個模型聚到一個賬號下，Requesty 主打延遲路由和歐盟資料駐留，TrueFoundry 走企業治理。它們省心，但流量要經過對方網路。

## 2026 年的幾條八卦

這個圈子變臉很快。Portkey 被 Palo Alto Networks 收了；Helicone 被 Mintlify 收購後進了維護模式；TensorZero 關停了；archgw 被 DigitalOcean 收購後改名 Plano；OpenRouter 也傳出了被 Stripe 收購的訊息。挑專案時別隻看 star，許可證、維護活躍度和金主靠不靠譜都得看一眼，引用本文件裡的功能前也最好核對官方倉庫的最新版本。

## 拿到一個倉庫，怎麼讀

別從最早的檔案一行行啃。先跑起來，用 Docker Compose 起個最小例項發請求；再從 HTTP 路由入口順著中介軟體、控制器、service 一路畫到上游介面卡；然後翻資料庫表，看看渠道、Key、令牌、日誌分別存了什麼；最後故意製造一次 429 或餘額不足，觀察狀態怎麼變。四步走完，框架就熟了一半。

## 留幾個問題

1. 如果有人問你“渠道、Key、模型能力有什麼區別”，你能不打磕巴地講清楚嗎？
2. New API、Sub2API、Rainway 三者最大的不同是什麼？
3. 只能選一個專案讀原始碼的話，你會選誰，想從它身上學什麼？
