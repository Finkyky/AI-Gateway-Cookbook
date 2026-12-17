---
title: 第 6 章 认证、授权与多租户
seoTitle: "AI 网关如何管理用户权限与租户隔离"
description: "从一次请求区分身份认证和资源授权，了解多租户系统如何限定模型访问范围、分开记录用量。"
---

# 第 6 章 认证、授权与多租户

凌晨三点，安全告警响了：有人在一个公开仓库里翻到了一把上游 Key，已经刷了小半天的额度。

排查时才发现，这把 Key 被三个服务共用，其中一个还是外包同事的测试脚本；服务日志里又坦坦荡荡地打印了完整的 `Authorization` 头；想吊销它，还得挨个问一遍谁在用它。

网关把 Key 收拢之后，这类事才好管。但前提是：认证、授权、多租户隔离三件事得分开设计。

**认证**解决“你是谁”，**授权**解决“你能干什么”，**多租户**解决“你别看到别人的东西”。

<DemoFrame src="/demos/auth-rbac.html" title="互动演示 · 第 6 章" height="620px" />

## 给调用方的 Key，不是给上游的 Key

网关发给用户的叫客户端令牌，比如 `sk-...`；网关自己藏着的是上游真 Key。两者绝不能混用。客户端令牌建议：

- 创建时只展示一次明文，库里存哈希和前缀；
- 绑定用户、分组、过期时间、额度、允许的模型和 IP；
- 可以随时禁用、轮换；
- 校验时先按前缀找记录，再比对哈希，热点路径加一层短期缓存。

上游 Key 则加密存储，界面最多显示 `sk-...abcd` 这样的指纹，任何时候都不返给调用方。

## 令牌上该挂什么

| 字段 | 做什么用 |
| --- | --- |
| `user_id` / `group` | 归属与分组，决定费率和可用模型 |
| `key_prefix` / `key_hash` | 定位与校验 |
| `expires_at` | 过期时间 |
| `quota_limit` / `used_quota` | 额度上限与已用量 |
| `allowed_models` | 模型白名单，可以支持通配 |
| `allowed_ips` | IP/CIDR 限制 |
| `rpm_limit` / `tpm_limit` | 令牌级限流 |
| `status` | 启用、禁用、过期 |

如果落到表里，大概长这样：

```sql
CREATE TABLE api_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  group_name TEXT NOT NULL DEFAULT 'default',
  status TEXT NOT NULL DEFAULT 'active',
  expires_at TIMESTAMPTZ,
  quota_limit BIGINT,
  used_quota BIGINT NOT NULL DEFAULT 0,
  allowed_models JSONB,
  allowed_ips JSONB,
  rpm_limit INT,
  tpm_limit INT
);
```

原则是：鉴权只做查表和缓存，别在每次请求里跑一堆复杂规则。

## 角色、分组和企业登录

后台不要把管理员全做成超级用户。至少拆开“看日志”“改渠道”“管用户”三类权限，免得出一次事故连带一片。

分组比角色更偏业务：决定这个用户能用哪些模型、走哪些渠道、按什么倍率收费。企业客户还会要 OIDC、SAML SSO、SCIM 同步、2FA/Passkey。记住 SCIM 是同步成员用的，不是登录协议；多节点部署时，会话和加密密钥必须共享，不然换台机器 Cookie 就失效。

## 多租户最容易忘的地方

多租户不只是“表里加个 tenant_id”。下面这些地方，漏一个就可能串数据：

- **缓存**：缓存键只用 Prompt，不区分租户——A 租户的问题命中了 B 租户的答案。
- **限流**：全站共用一个计数器，一个租户把所有人的额度吃光。
- **日志**：所有租户混在一张表里，后台查询不做权限过滤。
- **亲和**：一个租户的会话粘到了另一个租户的 Key 上。
- **工具权限**：任何令牌都能调用所有 MCP 工具。
- **配置**：租户管理员改到了全局渠道。

做隔离时记住一个笨办法：凡是有 key 的地方（缓存键、限流键、锁、日志查询条件），都问一句“这里面带租户了吗？”

## 留两个问题

1. 为什么数据库里不要直接存明文令牌？如果上游 Key 必须可逆读取，加密应该怎么设计？
2. 给一个令牌设计策略：只允许 gpt 系列模型、每天 1 万 token、最多 10 个 IP。

::: details 想再往下挖一层：认证的几个细节

认证缓存能显著降低数据库压力，但吊销令牌时必须主动清缓存或者递增版本号，不然禁用了还能用几分钟。上游凭据失效（上游返 401）和客户端令牌无效（网关返 401）是两回事，前者应该返回 502 并标记 Key 禁用，别让用户以为自己的 Key 坏了。多节点还要统一加密密钥和会话密钥，TOTP、Cookie、加密凭据才能互通。
:::
