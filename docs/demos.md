# 互动演示

这里的演示都是纯 HTML/CSS/JS 的独立页面，不需要后端。你可以直接在当前页面操作，也可以点右上角“新窗口打开演示”单独查看。

## 1. 一个请求的网关之旅

看看一次模型请求如何经过鉴权、限流、路由、号池选 Key、协议转换、上游模型和计费日志；切换场景还能看到 429 限流、Key 失效和上游 5xx 时网关怎么自动重试。

<DemoFrame src="/demos/gateway-journey.html" title="演示：一个请求的网关之旅" height="720px" />

## 2. 同一句话，三种协议

同一个问题，在 OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 和 Gemini 接口里分别长什么样。改一改输入框里的内容，请求体会实时变化。

<DemoFrame src="/demos/protocol-adapter.html" title="演示：协议适配器" height="640px" />

## 3. 号池调度器

三个 Key、两种调度策略、几种故障场景。按下“发送请求”，观察网关如何轮询、跳过冷却中的 Key、重试并记录失败。

<DemoFrame src="/demos/key-pool.html" title="演示：号池调度器" height="680px" />
