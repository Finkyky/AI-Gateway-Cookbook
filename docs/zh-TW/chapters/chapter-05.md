---
title: 第 5 章 統一接入與協議轉換
seoTitle: "如何統一不同模型的 API 協定"
description: "比較 OpenAI、Anthropic 和 Gemini 的請求與回應格式，理解訊息、工具呼叫和串流事件的轉換邊界。"
---

# 第 5 章 統一接入與協議轉換

你可能遇到過這種對話：

“我們把模型從 A 換成 B 吧，價格便宜一半。”
“行，我改一下……等等，欄位名不一樣，系統提示詞位置不一樣，流式事件格式也不一樣，工具呼叫結構還是兩套。給我兩天。”

這就是協議差異帶來的真實成本。AI 閘道器存在的一大意義，就是把這種差異關進一個地方，讓業務程式碼不再跟著供應商一起改。

<DemoFrame src="/demos/protocol-adapter.html" title="互動示範 · 第 5 章" height="620px" />

## 給每家供應商配個翻譯官

閘道器內部通常維護一套自己的統一請求格式，然後為每家供應商寫一個介面卡：

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

業務只管把統一格式交給閘道器；執行時看渠道是哪個 Provider，就取對應的介面卡翻譯成上游要的樣子。要加新供應商，寫一個新的介面卡就行，不用在幾十個 if 裡翻找。

## 翻譯時到底在翻什麼

拿最常見的幾個欄位對比一下：

| 統一概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| 系統提示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 對話內容 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大輸出 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 流式 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| 工具 | `tools[].function` | `tools` | `tools`（input_schema） | `tools`（functionDeclarations） |

原則不復雜：能對上的就對，能降級的降級並記下來，實在做不到的就明確報錯。最怕的是上游不支援圖片輸入，你卻把欄位一刪照樣發過去，使用者只看到一句莫名其妙的失敗。

## 流式轉換才是真功夫

非流式返回轉換相對輕鬆，流式就麻煩多了。上游吐過來的是 SSE 事件，你要按行、按空行分幀，處理一個事件跨兩個網路包的情況，再把 `text_delta`、`reasoning_delta`、`tool_call_delta`、`usage`、`finish` 這些事件歸一化，最後按客戶端要的協議重新編碼成 SSE。

這裡有兩個容易忽略的點：

- 工具呼叫的引數是 JSON 字串碎片，可能跨三四個事件，必須拼接後再解析。
- 客戶端斷開了要取消上游請求，別讓人走了你還繼續扣費；但要注意有些上游斷開後仍會計費。

還記得第 2 章那個“同一句話，四種協議”的演示嗎？改改提示詞就能看到轉換前後的樣子。實際寫介面卡時，拿它當對照表挺方便。

## 錯誤為什麼要統一

上游的報錯五花八門。閘道器最好統一成 `{ error: { type, code, message, upstream_status } }`，同時決定“這個錯要不要換渠道重試”：

| 上游狀態 | 歸類 | 要不要重試 |
| --- | --- | --- |
| 401 / 403 | 憑據或許可權問題 | 換渠道或 Key 重試，標記問題鑰匙 |
| 429 | 限流 | 冷卻這把 Key，換一把 |
| 400 / 422 | 請求本身有問題 | 不重試，直接返給客戶端 |
| 404 | 模型或路徑不存在 | 看情況；渠道缺模型就換，模型本身沒有就停 |
| 408 / 504 / 5xx | 上游出錯 | 換渠道或降級 |
| 流中途斷了 | 流式錯誤 | 已經輸出內容時要特別小心 |

## 接新模型時的清單

- 支援流式嗎？上下文多長？最大輸出多少？
- 支援工具呼叫、圖片/音訊、推理欄位嗎？
- 返回裡有沒有 usage 和快取 token？
- 錯誤碼和限流響應頭長什麼樣？
- 哪些欄位需要轉換、丟棄或降級？
- 併發和重試下會不會出怪事？

## 留兩個問題

1. 設計一個 `UnifiedRequest`，至少能表達文本、圖片和工具呼叫三種內容。
2. 客戶端傳了 `temperature`，上游不支援，你選擇報錯還是忽略？分別適合什麼場景？

::: details 想再往下挖一層：轉換不是魔法

不同廠商的能力並不對等：Responses 的 `previous_response_id`、推理項，Anthropic 的 `cache_control`，Gemini 的 `safetySettings`，跨協議時都很難一對一翻譯。與其寫一堆“盡力而為”的隱式轉換，不如維護一張能力矩陣，把透傳、轉換、降級、報錯四類行為寫清楚，再為每條規則配測試。流式解析器也別想著一次性把整條流讀完再處理，邊收邊轉、同時非同步累計 usage，TTFT 才不會被閘道器拖慢。
:::

## 動手實驗：把四種協定映射出來

配套程式碼在 labs/protocol-adapter。先跑測試，再替四種協定都加上 maxTokens，並實作把上游回應正規化成 { text, usage } 的函式。

~~~bash
node labs/protocol-adapter/test.mjs
~~~

提示：先改測試，再改實作；讓測試失敗一次，比只看程式碼更有感覺。

程式碼：[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
