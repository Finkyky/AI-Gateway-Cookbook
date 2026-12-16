---
title: 附录
description: 术语表、协议与错误码速查、配置模板、项目清单、参考答案、实验环境与教学建议。
---

# 附录

## 附录 A 术语表

| 术语 | 英文 | 解释 |
| --- | --- | --- |
| 渠道 | Channel | 一条上游配置，含 URL、认证、模型、分组、优先级 |
| 上游 Key | Upstream Key | 供应商颁发的凭据 |
| 号池 | Key Pool / Account Pool | 带状态的多 Key/多账号池 |
| 能力 | Ability | `(分组, 模型)` 到渠道的映射 |
| 令牌 | Client Token | 网关发给调用方的虚拟密钥 |
| 配额 | Quota | 可用额度（Token、金额或次数） |
| 倍率 | Ratio / Multiplier | 计费乘数 |
| 预扣 | Pre-consume | 请求前冻结/扣减额度 |
| 结算 | Settle | 按实际用量多退少补 |
| 回退 | Fallback | 失败时切备用渠道/模型 |
| 亲和 | Affinity | 粘性路由到同一渠道/Key |
| RPM / TPM | Requests/Tokens Per Minute | 请求/Token 限流 |
| TTFT | Time To First Token | 首字延迟 |
| MCP | Model Context Protocol | 模型调用工具/数据的协议 |

## 附录 B 主流协议字段速查

| 概念 | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
| --- | --- | --- | --- | --- |
| 路径 | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| 系统提示 | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| 对话 | `messages` | `input` | `messages` | `contents[].parts` |
| 最大输出 | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| 流式 | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| 工具 | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

> 字段可能随 API 版本更新，接入前以官方文档为准。

## 附录 C 常见错误码速查

| 状态 | 含义 | 网关处理建议 |
| --- | --- | --- |
| 400 / 422 | 请求非法 | 直接返回，不重试 |
| 401 | 令牌/凭据无效 | 客户端令牌返回 401；上游凭据返回 502 并禁用 Key |
| 402 | 余额不足 | 提示充值或拒单 |
| 403 | 权限不足/被拒 | 检查模型白名单、分组、上游权限 |
| 404 | 模型/路径不存在 | 检查模型映射或渠道配置 |
| 408 / 504 | 超时 | 可换渠道重试（注意已输出内容） |
| 429 | 限流 | 返回 429 + `Retry-After`；上游则冷却 Key |
| 5xx | 上游错误 | 降级渠道并换路重试 |

## 附录 D 配置模板集合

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

**路由与回退（概念示例）**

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

**Docker Compose 见第 18 章。**

## 附录 E 主流项目清单

| 项目 | 仓库 / 链接 | 协议 | 定位 |
| --- | --- | --- | --- |
| LiteLLM | github.com/BerriAI/litellm | MIT 核心 | 多供应商代理、预算 |
| Bifrost | github.com/maximhq/bifrost | Apache-2.0（以仓库为准） | Go 低延迟网关、MCP |
| Portkey Gateway | github.com/Portkey-AI/gateway | MIT | 路由/护栏/MCP |
| Agent Router（前 Envoy AI Gateway） | theagentrouter.ai | Apache-2.0 | Envoy 系 AI 路由 |
| Apache APISIX AI Gateway | apisix.apache.org/ai-gateway | Apache-2.0 | 插件式 AI 网关 |
| Kong AI Gateway | developer.konghq.com | 开源 + 商业 | API 网关 AI 能力 |
| Higress | higress.ai | Apache-2.0 | 云原生 AI 网关 |
| AISIX | github.com/api7/aisix | Apache-2.0 | Rust AI 网关 |
| One API | github.com/songquanpeng/one-api | MIT | 经典中转 |
| New API | github.com/QuantumNous/new-api | AGPLv3 | 四协议互转 + 计费运营 |
| Sub2API | github.com/Wei-Shaw/sub2api | LGPL-3.0 | 订阅账号池（注意 ToS） |
| 壬远 AI 网关 | github.com/rainway-ai-gateway/ai-gateway | Apache-2.0 | BFE 控制面/数据面架构 |
| VoAPI | github.com/VoAPI/VoAPI | 见仓库 | 规则引擎 + 运营 |
| Cloudflare AI Gateway | cloudflare.com/products/ai-gateway | 托管 | 边缘缓存与治理 |
| Vercel AI Gateway | vercel.com/docs/ai-gateway | 托管 | 预算/BYOK |

## 附录 F 推荐阅读与社区

- 各项目的官方文档与 GitHub Releases（看版本、许可证、变更记录）。
- OpenTelemetry GenAI 语义约定。
- MCP 官方规范与 A2A 相关文档。
- New API / Sub2API / Rainway 的 DeepWiki 或源码文档。
- 关注行业报告与项目并购动态，定期更新选型结论。

## 附录 G 思考题参考答案（要点）

- **第 1 章**：能说出统一入口、Token 计费、多供应商与集中治理；小规模不一定需要网关。
- **第 2 章**：系统提示词位置不同；Token 不等于字数；流式错误可能出现在 200 响应中段。
- **第 5 章**：转换失败要明确报错或降级；工具调用参数需跨事件拼接。
- **第 6 章**：客户端令牌不能泄露上游 Key；缓存、限流、日志、亲和都要带租户维度。
- **第 8/9 章**：粘性会话用于多轮/缓存；粘住 Key 失败要清亲和并重选；调度要跳过冷却/禁用 Key。
- **第 11 章**：预扣需按最大输出保守估计，结算按真实 usage；并发要幂等和事务/Lua。
- **第 13 章**：SSRF 要校验协议、DNS 解析后的 IP 和重定向；日志不得含明文密钥。
- **第 25 章**：上游 401 建议网关返回 502 并禁用 Key；排错先看 request_id 与链路。
- **第 26 章**：合法自有 Key 轮询 ≠ 共享/盗用账号；公开服务注意备案、实名、内容安全。

## 附录 H 实验环境搭建说明

- 基础工具：Node.js 20+、Go 1.22+、Docker + Docker Compose、curl。
- 本书站点：仓库根目录执行 `npm install`、`npm run dev`，打开 `http://localhost:5173`。
- 最小网关实验：按第 16 章创建 `server.mjs`，用环境变量配置上游地址与 Key。
- 真实项目实验：选一个项目按官方 Compose 启动，例如 New API 或 Rainway，再用 curl/SDK 验证。

## 附录 I 教学建议

| 课时 | 内容 | 作业 |
| --- | --- | --- |
| 1-2 | 第 1-2 章 + 演示 | 解释网关价值；观察 SSE 与协议 |
| 3-4 | 第 3-4 章 | 画架构图；整理项目生态地图 |
| 5-8 | 第 5-6 章 | 实现一个适配器；设计令牌表 |
| 9-12 | 第 7-9 章 | 实现 Redis 限流器和多 Key 调度器 |
| 13-15 | 第 10-12 章 | 加缓存、计费与日志看板 |
| 16-18 | 第 13-15 章 | 安全测试、压测、故障演练 |
| 19-20 | 第 16-17 章 | 搭建最小网关并生产化 |
| 21-24 | 第 18-21 章 | 部署、测试、选型报告 |
| 25-26 | 第 22-27 章 + 附录 | 案例复盘、合规方案设计 |
