---
title: 第 2 章 大模型呼叫的基礎知識
seoTitle: "大型語言模型 API 入門：訊息、Token 與串流回應"
description: "讀懂一次模型 API 呼叫裡的訊息、上下文、Token 用量和串流輸出，再看不同供應商如何表示同一段對話。"
---

# 第 2 章 大模型呼叫的基礎知識

先別管閘道器。開啟終端，敲一行最普通的請求：

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [
      { "role": "system", "content": "你是一個簡潔的助手。" },
      { "role": "user", "content": "用一句話解釋什麼是 AI 閘道器。" }
    ],
    "stream": true
  }'
```

這一行背後，其實發生了一長串事情：請求發到供應商，驗 Key、查餘額、查限流，然後進推理佇列；模型一個 token 一個 token 往外吐，伺服器用一條長連線把結果流回來；最後你可能還會拿到一串數字——用了多少輸入 token、輸出 token。

閘道器要插手的，幾乎全在這條線上：**哪些請求能進、走哪個上游、怎麼流式轉發、用了多少、花多少錢。**

## 響應有兩種長相

如果不加 `stream: true`，響應一般是一個完整的 JSON：

```json
{
  "id": "chatcmpl-demo",
  "choices": [
    {
      "message": { "role": "assistant", "content": "AI 閘道器是統一管理模型呼叫的中間層。" },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 24,
    "completion_tokens": 18,
    "total_tokens": 42
  }
}
```

加了流式，伺服器返回的就不再是一個 JSON，而是一串 SSE 事件：

```text
data: {"choices":[{"delta":{"content":"AI"}}]}
data: {"choices":[{"delta":{"content":" 閘道器"}}]}
data: {"choices":[{"delta":{"content":"是統一管理"}}]}
data: {"choices":[{"delta":{"content":"模型呼叫的中間層。"}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

寫閘道器時，幾件小事會反覆折磨你：事件之間用空行分隔；網路包的分段不等於事件的分段，一個事件可能被拆成兩半；`usage` 經常在最後一條甚至流結束後才出現；有的供應商用 `[DONE]` 結束，有的直接關連線。還有個即時語音/雙向對話的場景會用 WebSocket，閘道器得處理連線升級和會話時長。

## Token 不是字數

Token 是模型處理文本的最小單位，不同的模型分詞器不一樣。大概可以這樣估：英文四個字元左右一個 token，中文一個漢字可能零點幾到一點幾 token，程式碼和生僻符號更費。

更要命的是 token 還分好幾種，價格完全不同：

| 型別 | 是什麼 | 怎麼算錢 |
| --- | --- | --- |
| 輸入 token | 你發過去的提示詞和上下文 | 標準輸入價 |
| 輸出 token | 模型生成的內容 | 通常比輸入貴幾倍 |
| 快取讀 token | 命中上游提示詞快取的部分 | 一般打折 |
| 快取寫 token | 寫進上游快取的部分 | 部分供應商收費 |
| 推理 token | 推理模型的內部思考 | 按輸出或單獨計費 |
| 圖片/音訊 token | 多模態輸入 | 按解析度、秒數或 token 數 |

上下文視窗是模型單次能處理的最大 token 數。超了要麼截斷要麼直接報錯，閘道器最好在發出去之前就心裡有數。

## 四家協議，長得像，脾氣不同

2026 年閘道器最常打交道的四套文本介面，欄位其實都對不太上：

| 協議 | 典型路徑 | 對話欄位 | 系統提示詞放哪 | 流式開關 |
| --- | --- | --- | --- | --- |
| OpenAI Chat | `/v1/chat/completions` | `messages` | `messages` 裡的 `system` 角色 | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | 頂層 `system` | `stream: true` |
| Google Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | 路徑決定，SSE 加 `alt=sse` |

連最大輸出長度的欄位名都各叫各的：`max_tokens`、`max_output_tokens`、`maxOutputTokens`。工具呼叫、多模態的格式也五花八門。所謂“協議轉換”，很大一部分工作就是把這些看起來像但其實不一樣的欄位一條條對齊。

改一改下面演示裡的提示詞，同一句話在四種協議下的請求體會立刻變出來。

<DemoFrame src="/demos/protocol-adapter.html" title="演示：同一句話，四種協議" height="640px" />

## 工具呼叫不是一步完事

模型自己不能查天氣、讀資料庫。工具呼叫是這樣的迴圈：你先把工具清單給它；模型覺得該查天氣，就返回一個“要呼叫 get_weather”的請求，而不是最終回答；你的程式去執行，把結果發回去；模型接著往下想，可能再調工具，直到給出最後的回答。

```json
{
  "role": "assistant",
  "content": null,
  "tool_calls": [
    {
      "id": "call_weather_1",
      "type": "function",
      "function": { "name": "get_weather", "arguments": "{\"city\":\"Shanghai\"}" }
    }
  ]
}
```

閘道器在這一步很容易踩坑：流式返回裡，工具名和引數 JSON 是一小段一小段吐出來的，必須跨事件拼起來；做協議轉換時也不能把 `tool_calls` 丟了。圖片、音訊這類多模態輸入同理，各家放在 `content` 數組裡的格式並不一樣。

## 幾個容易想當然的地方

**Token 不是字數。** 別用 `len(text)` 去算賬，只能粗估，正式計費要麼用權威 tokenizer，要麼信上游返回的 usage。

**流式請求中途也會出錯。** HTTP 狀態碼 200 只代表連線建立了，錯誤事件可能出現在流的中間。

**usage 不一定先到。** 很多供應商最後才給，所以計費常常是“先估著扣，最後多退少補”。

**工具呼叫是多輪互動。** 不是調一次介面就完了，上下文和工具欄位都得保留。

**不是什麼錯都能重試。** 盲目重試可能重複扣費、重複生成，得按錯誤型別判斷。

## 留給你的小練習

1. 把上面的 `curl` 去掉 `stream`，再加一個 `max_tokens`。
2. 照著表，寫出“系統提示 + 一句使用者問題”在四種協議裡的請求體。
3. 設想一條 SSE 事件在 `data:` 中間被網路切斷了，你的解析器怎麼才能不出錯？

::: details 想再往下挖一層：流式解析和轉換的邊界

SSE 解析器最好寫成狀態機：按塊讀、按行分幀、維護跨塊緩衝，別指望一次 `split('\n\n')` 搞定。流結束時把各事件的用量累加，注意有些欄位是增量、有些是總量，還要處理缺 usage 的兜底估算。

跨協議轉換不可能無損。Responses 的 `previous_response_id`、推理項，Anthropic 的 `cache_control`，Gemini 的 `safetySettings`，並不是換個名字就能對上的。所以介面卡需要一張能力矩陣：哪些透傳、哪些轉換、哪些明確降級或報錯。客戶端斷開時還要取消上游請求，但有些上游斷了也照常計費。
:::
