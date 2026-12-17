---
title: 附錄
description: 術語表、協議與錯誤碼速查、配置模板、專案清單、參考答案、實驗環境與教學建議。
---

# 附錄

## 附錄 A 術語表

| 術語 | 英文 | 解釋 |
| --- | --- | --- |
| 渠道 | Channel | 一條上游配置，含 URL、認證、模型、分組、優先順序 |
| 上游 Key | Upstream Key | 供應商頒發的憑據 |
| 號池 | Key Pool / Account Pool | 帶狀態的多 Key/多賬號池 |
| 能力 | Ability | `(分組, 模型)` 到渠道的對映 |
| 令牌 | Client Token | 閘道器發給呼叫方的虛擬金鑰 |
| 配額 | Quota | 可用額度（Token、金額或次數） |
| 倍率 | Ratio / Multiplier | 計費乘數 |
| 預扣 | Pre-consume | 請求前凍結/扣減額度 |
| 結算 | Settle | 按實際用量多退少補 |
| 回退 | Fallback | 失敗時切備用渠道/模型 |
| 親和 | Affinity | 粘性路由到同一渠道/Key |
| RPM / TPM | Requests/Tokens Per Minute | 請求/Token 限流 |
| TTFT | Time To First Token | 首字延遲 |
| MCP | Model Context Protocol | 模型呼叫工具/資料的協議 |

## 附錄 B 主流協議欄位速查

| 概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| 路徑 | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| 系統提示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 對話 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大輸出 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 流式 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| 工具 | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

> 欄位可能隨 API 版本更新，接入前以官方文件為準。

## 附錄 C 常見錯誤碼速查

| 狀態 | 含義 | 閘道器處理建議 |
| --- | --- | --- |
| 400 / 422 | 請求非法 | 直接返回，不重試 |
| 401 | 令牌/憑據無效 | 客戶端令牌返回 401；上游憑據返回 502 並停用 Key |
| 402 | 餘額不足 | 提示充值或拒單 |
| 403 | 許可權不足/被拒 | 檢查模型白名單、分組、上游許可權 |
| 404 | 模型/路徑不存在 | 檢查模型對映或渠道配置 |
| 408 / 504 | 超時 | 可換渠道重試（注意已輸出內容） |
| 429 | 限流 | 返回 429 + `Retry-After`；上游則冷卻 Key |
| 5xx | 上游錯誤 | 降級渠道並換路重試 |

## 附錄 D 配置模板集合

**渠道配置（概念示例）**

```yaml
channels:
  - name: openai-primary
    provider: openai
    base_url: https://api.example.com
    group: default
    priority: 10
    weight: 3
    keys:
      - ${OPENAI_KEY_1}
      - ${OPENAI_KEY_2}
    models: [gpt-4.1-mini, gpt-4.1]
```

**令牌配置（概念示例）**

```json
{
  "name": "team-chat",
  "group": "default",
  "quota_limit": 500000,
  "expires_at": "2027-01-01T00:00:00Z",
  "allowed_models": ["gpt-4.1-mini"],
  "rpm_limit": 60,
  "tpm_limit": 100000
}
```

**路由與回退（概念示例）**

```yaml
route:
  model: my-chat
  tiers:
    - priority: 10
      channels: [openai-primary]
    - priority: 5
      channels: [anthropic-backup]
  retry:
    max_attempts: 2
    on: [429, 500, 502, 503, 504]
```

**Docker Compose 見第 18 章。**

## 附錄 E 主流專案清單

| 專案 | 倉庫 / 連結 | 協議 | 定位 |
| --- | --- | --- | --- |
| LiteLLM | github.com/BerriAI/litellm | MIT 核心 | 多供應商代理、預算 |
| Bifrost | github.com/maximhq/bifrost | Apache-2.0（以倉庫為準） | Go 低延遲閘道器、MCP |
| Portkey Gateway | github.com/Portkey-AI/gateway | MIT | 路由/護欄/MCP |
| Agent Router（前 Envoy AI Gateway） | theagentrouter.ai | Apache-2.0 | Envoy 系 AI 路由 |
| Apache APISIX AI Gateway | apisix.apache.org/ai-gateway | Apache-2.0 | 外掛式 AI 閘道器 |
| Kong AI Gateway | developer.konghq.com | 開源 + 商業 | API 閘道器 AI 能力 |
| Higress | higress.ai | Apache-2.0 | 雲原生 AI 閘道器 |
| AISIX | github.com/api7/aisix | Apache-2.0 | Rust AI 閘道器 |
| One API | github.com/songquanpeng/one-api | MIT | 經典中轉 |
| New API | github.com/QuantumNous/new-api | AGPLv3 | 四協議互轉 + 計費運營 |
| Sub2API | github.com/Wei-Shaw/sub2api | LGPL-3.0 | 訂閱賬號池（注意 ToS） |
| 壬遠 AI 閘道器 | github.com/rainway-ai-gateway/ai-gateway | Apache-2.0 | BFE 控制面/資料面架構 |
| VoAPI | github.com/VoAPI/VoAPI | 見倉庫 | 規則引擎 + 運營 |
| Cloudflare AI Gateway | cloudflare.com/products/ai-gateway | 託管 | 邊緣快取與治理 |
| Vercel AI Gateway | vercel.com/docs/ai-gateway | 託管 | 預算/BYOK |

## 附錄 F 推薦閱讀與社群

- 各專案的官方文件與 GitHub Releases（看版本、許可證、變更記錄）。
- OpenTelemetry GenAI 語義約定。
- MCP 官方規範與 A2A 相關文件。
- New API / Sub2API / Rainway 的 DeepWiki 或原始碼文件。
- 關注行業報告與專案併購動態，定期更新選型結論。

## 附錄 G 思考題參考答案（要點）

- **第 1 章**：能說出統一入口、Token 計費、多供應商與集中治理；小規模不一定需要閘道器。
- **第 2 章**：系統提示詞位置不同；Token 不等於字數；流式錯誤可能出現在 200 響應中段。
- **第 3 章**：分開畫出設定發布和請求轉送。可沿用有效快照，預算檢查失敗則暫停付費請求。
- **第 4 章**：渠道指向服務入口，Key 是呼叫憑證，能力描述模型支援的任務。
- **第 5 章**：轉換失敗要明確報錯或降級；工具呼叫引數需跨事件拼接。
- **第 6 章**：客戶端令牌不能洩露上游 Key；快取、限流、日誌、親和都要帶租戶維度。
- **第 7 章**：只計輸入時，100,000 ÷ 20,000 = 5 次。第 6 次先碰 TPM，還沒到 60 RPM。
- **第 8 章**：同層 3:1 表示獨立抽樣機率為 75% 和 25%，不是每四次的固定配額。
- **第 9 章**：粘性會話用於多輪/快取；粘住 Key 失敗要清親和並重選；排程要跳過冷卻/停用 Key。
- **第 10 章**：溫度影響取樣。先比對租戶、模型版本和取樣參數，再判斷語意相似度。
- **第 11 章**：預扣需按最大輸出保守估計，結算按真實 usage；併發要冪等和事務/Lua。
- **第 12 章**：按渠道比較同一時段的 P99、首字時間和排隊時間，再依 ID 追蹤慢請求。
- **第 13 章**：SSRF 要校驗協議、DNS 解析後的 IP 和重定向；日誌不得含明文金鑰。
- **第 14 章**：工具執行獨立授權。記錄申請人、工具、參數摘要、審核人、時間和結果。
- **第 15 章**：分開計算連線、首字、串流閒置和總逾時。模擬慢首字與不均勻分塊。
- **第 16 章**：非串流 JSON 也能按位元組轉送。累計接收量，超過 1 MiB 時停止並回傳 413。
- **第 17 章**：逐一核對各節點實際載入的版本與摘要。收到通知不代表已生效。
- **第 18 章**：緩衝會推遲首塊顯示。先加相容欄位，遷移並切換讀寫後再移除舊欄位。
- **第 19 章**：SSE 測試涵蓋跨塊字元、跨塊行、多行資料、註解心跳及缺少結束事件；斷流不算成功。
- **第 20 章**：沿入口、處理器、轉接器與計量模組追蹤同一請求。控制面分離可避免設定發布阻塞轉送。
- **第 21 章**：先篩選硬性限制，再為成本、維運與可控性加權，調整權重檢查排名。
- **第 22 章**：交叉測試輸入長度、回應模式與並行級別，逐格記錄吞吐量、P99 和錯誤率。
- **第 23 章**：訂單號和付款事件號分別去重，退款關聯原訂單。重複通知不得再次入帳。
- **第 24 章**：按預設值，月成本為 100,000 × (0.003 × 0.85 + 0.0032) = 575 美元。對帳先統一時區、價格版本和用量分類。
- **第 25 章**：上游 401 建議閘道器返回 502 並停用 Key；排錯先看 request_id 與鏈路。
- **第 26 章**：合法自有 Key 輪詢 ≠ 共享/盜用賬號；公開服務注意備案、實名、內容安全。
- **第 27 章**：把趨勢寫成可驗證假設，記錄版本、樣本、成本和延遲，下季用相同方法重測。

## 附錄 H 實驗環境搭建說明

在儲存庫根目錄用 Node.js 22 執行六個本機實驗，不需真實模型金鑰。第 16 章使用模擬上游。

```bash
npm run test:labs
```

- [第 5 章 · protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter) · `node labs/protocol-adapter/test.mjs`
- [第 7 章 · rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit) · `node labs/rate-limit/test.mjs`
- [第 8 章 · model-routing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) · `node labs/model-routing/test.mjs`
- [第 9 章 · key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool) · `node labs/key-pool/test.mjs`
- [第 11 章 · billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing) · `node labs/billing/test.mjs`
- [第 16 章 · minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway) · `node labs/minimal-gateway/test.mjs`

- 基礎工具：Node.js 20+、Go 1.22+、Docker + Docker Compose、curl。
- 本書站點：倉庫根目錄執行 `npm install`、`npm run dev`，開啟 `http://localhost:5173`。
- 最小閘道器實驗：按第 16 章建立 `server.mjs`，用環境變數配置上游地址與 Key。
- 真實專案實驗：選一個專案按官方 Compose 啟動，例如 New API 或 Rainway，再用 curl/SDK 驗證。

## 附錄 I 教學建議

| 課時 | 內容 | 作業 |
| --- | --- | --- |
| 1-2 | 第 1-2 章 + 演示 | 解釋閘道器價值；觀察 SSE 與協議 |
| 3-4 | 第 3-4 章 | 畫架構圖；整理專案生態地圖 |
| 5-8 | 第 5-6 章 | 實現一個介面卡；設計令牌表 |
| 9-12 | 第 7-9 章 | 實現 Redis 限流器和多 Key 排程器 |
| 13-15 | 第 10-12 章 | 加快取、計費與日誌看板 |
| 16-18 | 第 13-15 章 | 安全測試、壓測、故障演練 |
| 19-20 | 第 16-17 章 | 搭建最小閘道器並生產化 |
| 21-24 | 第 18-21 章 | 部署、測試、選型報告 |
| 25-26 | 第 22-27 章 + 附錄 | 案例復盤、合規方案設計 |
