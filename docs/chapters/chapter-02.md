---
title: 第 2 章 大模型调用的基础知识
seoTitle: "大模型 API 入门：消息、Token 与流式响应"
description: "读懂一次模型 API 调用里的消息、上下文、Token 用量和流式输出，再看不同供应商如何表示同一段对话。"
---

# 第 2 章 大模型调用的基础知识

先别管网关。打开终端，敲一行最普通的请求：

```bash
curl https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "your-model",
    "messages": [
      { "role": "system", "content": "你是一个简洁的助手。" },
      { "role": "user", "content": "用一句话解释什么是 AI 网关。" }
    ],
    "stream": true
  }'
```

这一行背后，其实发生了一长串事情：请求发到供应商，验 Key、查余额、查限流，然后进推理队列；模型一个 token 一个 token 往外吐，服务器用一条长连接把结果流回来；最后你可能还会拿到一串数字——用了多少输入 token、输出 token。

网关要插手的，几乎全在这条线上：**哪些请求能进、走哪个上游、怎么流式转发、用了多少、花多少钱。**

## 响应有两种长相

如果不加 `stream: true`，响应一般是一个完整的 JSON：

```json
{
  "id": "chatcmpl-demo",
  "choices": [
    {
      "message": { "role": "assistant", "content": "AI 网关是统一管理模型调用的中间层。" },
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

加了流式，服务器返回的就不再是一个 JSON，而是一串 SSE 事件：

```text
data: {"choices":[{"delta":{"content":"AI"}}]}
data: {"choices":[{"delta":{"content":" 网关"}}]}
data: {"choices":[{"delta":{"content":"是统一管理"}}]}
data: {"choices":[{"delta":{"content":"模型调用的中间层。"}}]}
data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":24,"completion_tokens":18,"total_tokens":42}}
data: [DONE]
```

写网关时，几件小事会反复折磨你：事件之间用空行分隔；网络包的分段不等于事件的分段，一个事件可能被拆成两半；`usage` 经常在最后一条甚至流结束后才出现；有的供应商用 `[DONE]` 结束，有的直接关连接。还有个实时语音/双向对话的场景会用 WebSocket，网关得处理连接升级和会话时长。

## Token 不是字数

Token 是模型处理文本的最小单位，不同的模型分词器不一样。大概可以这样估：英文四个字符左右一个 token，中文一个汉字可能零点几到一点几 token，代码和生僻符号更费。

更要命的是 token 还分好几种，价格完全不同：

| 类型 | 是什么 | 怎么算钱 |
| --- | --- | --- |
| 输入 token | 你发过去的提示词和上下文 | 标准输入价 |
| 输出 token | 模型生成的内容 | 通常比输入贵几倍 |
| 缓存读 token | 命中上游提示词缓存的部分 | 一般打折 |
| 缓存写 token | 写进上游缓存的部分 | 部分供应商收费 |
| 推理 token | 推理模型的内部思考 | 按输出或单独计费 |
| 图片/音频 token | 多模态输入 | 按分辨率、秒数或 token 数 |

上下文窗口是模型单次能处理的最大 token 数。超了要么截断要么直接报错，网关最好在发出去之前就心里有数。

## 四家协议，长得像，脾气不同

2026 年网关最常打交道的四套文本接口，字段其实都对不太上：

| 协议 | 典型路径 | 对话字段 | 系统提示词放哪 | 流式开关 |
| --- | --- | --- | --- | --- |
| OpenAI Chat | `/v1/chat/completions` | `messages` | `messages` 里的 `system` 角色 | `stream: true` |
| OpenAI Responses | `/v1/responses` | `input` | `instructions` | `stream: true` |
| Anthropic Messages | `/v1/messages` | `messages` | 顶层 `system` | `stream: true` |
| Google Gemini | `/v1beta/models/{model}:generateContent` | `contents[].parts` | `systemInstruction` | 路径决定，SSE 加 `alt=sse` |

连最大输出长度的字段名都各叫各的：`max_tokens`、`max_output_tokens`、`maxOutputTokens`。工具调用、多模态的格式也五花八门。所谓“协议转换”，很大一部分工作就是把这些看起来像但其实不一样的字段一条条对齐。

改一改下面演示里的提示词，同一句话在四种协议下的请求体会立刻变出来。

<DemoFrame src="/demos/protocol-adapter.html" title="演示：同一句话，四种协议" height="640px" />

## 工具调用不是一步完事

模型自己不能查天气、读数据库。工具调用是这样的循环：你先把工具清单给它；模型觉得该查天气，就返回一个“要调用 get_weather”的请求，而不是最终回答；你的程序去执行，把结果发回去；模型接着往下想，可能再调工具，直到给出最后的回答。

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

网关在这一步很容易踩坑：流式返回里，工具名和参数 JSON 是一小段一小段吐出来的，必须跨事件拼起来；做协议转换时也不能把 `tool_calls` 丢了。图片、音频这类多模态输入同理，各家放在 `content` 数组里的格式并不一样。

## 几个容易想当然的地方

**Token 不是字数。** 别用 `len(text)` 去算账，只能粗估，正式计费要么用权威 tokenizer，要么信上游返回的 usage。

**流式请求中途也会出错。** HTTP 状态码 200 只代表连接建立了，错误事件可能出现在流的中间。

**usage 不一定先到。** 很多供应商最后才给，所以计费常常是“先估着扣，最后多退少补”。

**工具调用是多轮交互。** 不是调一次接口就完了，上下文和工具字段都得保留。

**不是什么错都能重试。** 盲目重试可能重复扣费、重复生成，得按错误类型判断。

## 留给你的小练习

1. 把上面的 `curl` 去掉 `stream`，再加一个 `max_tokens`。
2. 照着表，写出“系统提示 + 一句用户问题”在四种协议里的请求体。
3. 设想一条 SSE 事件在 `data:` 中间被网络切断了，你的解析器怎么才能不出错？

::: details 想再往下挖一层：流式解析和转换的边界

SSE 解析器最好写成状态机：按块读、按行分帧、维护跨块缓冲，别指望一次 `split('\n\n')` 搞定。流结束时把各事件的用量累加，注意有些字段是增量、有些是总量，还要处理缺 usage 的兜底估算。

跨协议转换不可能无损。Responses 的 `previous_response_id`、推理项，Anthropic 的 `cache_control`，Gemini 的 `safetySettings`，并不是换个名字就能对上的。所以适配器需要一张能力矩阵：哪些透传、哪些转换、哪些明确降级或报错。客户端断开时还要取消上游请求，但有些上游断了也照常计费。
:::
