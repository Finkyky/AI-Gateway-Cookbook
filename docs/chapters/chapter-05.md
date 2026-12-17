---
title: 第 5 章 统一接入与协议转换
seoTitle: "如何统一不同模型的 API 协议"
description: "比较 OpenAI、Anthropic 和 Gemini 的请求与响应格式，理解消息、工具调用和流式事件的转换边界。"
---

# 第 5 章 统一接入与协议转换

你可能遇到过这种对话：

“我们把模型从 A 换成 B 吧，价格便宜一半。”
“行，我改一下……等等，字段名不一样，系统提示词位置不一样，流式事件格式也不一样，工具调用结构还是两套。给我两天。”

这就是协议差异带来的真实成本。AI 网关存在的一大意义，就是把这种差异关进一个地方，让业务代码不再跟着供应商一起改。

<DemoFrame src="/demos/protocol-adapter.html" title="互动演示 · 第 5 章" height="620px" />

## 给每家供应商配个翻译官

网关内部通常维护一套自己的统一请求格式，然后为每家供应商写一个适配器：

```go
type Adapter interface {
  Name() string
  BuildRequest(ctx context.Context, req UnifiedRequest, key Credential) (*http.Request, error)
  ParseResponse(resp *http.Response, emit func(Chunk) error) (*Usage, error)
  NormalizeError(status int, body []byte) *GatewayError
}
```

业务只管把统一格式交给网关；运行时看渠道是哪个 Provider，就取对应的适配器翻译成上游要的样子。要加新供应商，写一个新的适配器就行，不用在几十个 if 里翻找。

## 翻译时到底在翻什么

拿最常见的几个字段对比一下：

| 统一概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| 系统提示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 对话内容 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大输出 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 流式 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` |
| 工具 | `tools[].function` | `tools` | `tools`（input_schema） | `tools`（functionDeclarations） |

原则不复杂：能对上的就对，能降级的降级并记下来，实在做不到的就明确报错。最怕的是上游不支持图片输入，你却把字段一删照样发过去，用户只看到一句莫名其妙的失败。

## 流式转换才是真功夫

非流式返回转换相对轻松，流式就麻烦多了。上游吐过来的是 SSE 事件，你要按行、按空行分帧，处理一个事件跨两个网络包的情况，再把 `text_delta`、`reasoning_delta`、`tool_call_delta`、`usage`、`finish` 这些事件归一化，最后按客户端要的协议重新编码成 SSE。

这里有两个容易忽略的点：

- 工具调用的参数是 JSON 字符串碎片，可能跨三四个事件，必须拼接后再解析。
- 客户端断开了要取消上游请求，别让人走了你还继续扣费；但要注意有些上游断开后仍会计费。

还记得第 2 章那个“同一句话，四种协议”的演示吗？改改提示词就能看到转换前后的样子。实际写适配器时，拿它当对照表挺方便。

## 错误为什么要统一

上游的报错五花八门。网关最好统一成 `{ error: { type, code, message, upstream_status } }`，同时决定“这个错要不要换渠道重试”：

| 上游状态 | 归类 | 要不要重试 |
| --- | --- | --- |
| 401 / 403 | 凭据或权限问题 | 换渠道或 Key 重试，标记问题钥匙 |
| 429 | 限流 | 冷却这把 Key，换一把 |
| 400 / 422 | 请求本身有问题 | 不重试，直接返给客户端 |
| 404 | 模型或路径不存在 | 看情况；渠道缺模型就换，模型本身没有就停 |
| 408 / 504 / 5xx | 上游出错 | 换渠道或降级 |
| 流中途断了 | 流式错误 | 已经输出内容时要特别小心 |

## 接新模型时的清单

- 支持流式吗？上下文多长？最大输出多少？
- 支持工具调用、图片/音频、推理字段吗？
- 返回里有没有 usage 和缓存 token？
- 错误码和限流响应头长什么样？
- 哪些字段需要转换、丢弃或降级？
- 并发和重试下会不会出怪事？

## 留两个问题

1. 设计一个 `UnifiedRequest`，至少能表达文本、图片和工具调用三种内容。
2. 客户端传了 `temperature`，上游不支持，你选择报错还是忽略？分别适合什么场景？

::: details 想再往下挖一层：转换不是魔法

不同厂商的能力并不对等：Responses 的 `previous_response_id`、推理项，Anthropic 的 `cache_control`，Gemini 的 `safetySettings`，跨协议时都很难一对一翻译。与其写一堆“尽力而为”的隐式转换，不如维护一张能力矩阵，把透传、转换、降级、报错四类行为写清楚，再为每条规则配测试。流式解析器也别想着一次性把整条流读完再处理，边收边转、同时异步累计 usage，TTFT 才不会被网关拖慢。
:::

## 动手实验：把四种协议映射出来

配套代码在 labs/protocol-adapter。先跑测试，再给四种协议都加上 maxTokens，并实现一个把上游响应归一成 { text, usage } 的函数。

~~~bash
node labs/protocol-adapter/test.mjs
~~~

提示：先改测试，再改实现；让测试失败一次，比只看代码更有感觉。

代码：[labs/protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter)
