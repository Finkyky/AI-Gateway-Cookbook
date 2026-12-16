# 互動演示

這裡的演示都是純 HTML/CSS/JS 的獨立頁面，不需要後端。你可以直接在當前頁面操作，也可以點右上角“新視窗開啟演示”單獨檢視。

## 1. 一個請求的閘道器之旅

看看一次模型請求如何經過鑑權、限流、路由、號池選 Key、協議轉換、上游模型和計費日誌；切換場景還能看到 429 限流、Key 失效和上游 5xx 時閘道器怎麼自動重試。

<DemoFrame src="/demos/gateway-journey.html" title="演示：一個請求的閘道器之旅" height="720px" />

## 2. 同一句話，三種協議

同一個問題，在 OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 和 Gemini 接口裡分別長什麼樣。改一改輸入框裡的內容，請求體會即時變化。

<DemoFrame src="/demos/protocol-adapter.html" title="演示：協議介面卡" height="640px" />

## 3. 號池排程器

三個 Key、兩種排程策略、幾種故障場景。按下“傳送請求”，觀察閘道器如何輪詢、跳過冷卻中的 Key、重試並記錄失敗。

<DemoFrame src="/demos/key-pool.html" title="演示：號池排程器" height="680px" />
