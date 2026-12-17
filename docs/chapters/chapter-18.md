---
title: 第 18 章 部署、运维与升级
seoTitle: "部署与升级 AI 网关：代理配置和回滚"
description: "在反向代理后部署 AI 网关，检查流式响应是否被缓冲，并为配置变更和版本升级准备回滚方案。"
---

# 第 18 章 部署、运维与升级

代码在本地跑得挺好，一部署到测试环境，前端就不再一个字一个字往外蹦，而是转圈十秒后整段刷出来。查了半天代码，没问题——是 Nginx 把响应缓冲了。

部署 AI 网关，坑经常不在业务代码，而在代理、超时、升级这些“运维小事”上。

<DemoFrame src="/demos/streaming-lab.html" title="互动演示 · 第 18 章" height="620px" />

## 最简单的 Docker Compose

```yaml
services:
  gateway:
    image: your-org/ai-gateway:1.2.0
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: postgres://gw:secret@postgres:5432/gateway
      REDIS_URL: redis://redis:6379/0
      SESSION_SECRET: ${SESSION_SECRET}
    depends_on: [postgres, redis]
    restart: unless-stopped
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: gw
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: gateway
    volumes: ["./data/pg:/var/lib/postgresql/data"]
  redis:
    image: redis:7
    volumes: ["./data/redis:/data"]
```

生产环境注意固定镜像版本，别盲用 `latest`；数据卷持久化；密钥交给 `.env` 或 secret 管理；加健康检查。

## 反向代理和流式

Nginx 这几行是重点：

```nginx
server {
  listen 443 ssl;
  server_name gateway.example.com;
  underscores_in_headers on;   # 保留 session_id 这类带下划线的头

  location / {
    proxy_pass http://gateway:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_buffering off;        # SSE 关键
    proxy_cache off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
    client_max_body_size 50m;
  }
}
```

TLS 可以在反代终止，也可以网关自己处理。不管哪种，可信代理 CIDR 要配置好，别盲信 `X-Forwarded-For`，不然 IP 白名单和审计都会失效。

## Kubernetes 上的几个要点

至少两个副本，配 readiness/liveness 探针；`terminationGracePeriodSeconds` 要覆盖最长的流式请求，先摘流量再关连接；PodDisruptionBudget 防止升级把副本一次清空；配置用 ConfigMap/Secret，但热更新最好走控制面版本，不要改完 ConfigMap 全靠滚动重启；自动伸缩按活跃连接数或 CPU/内存指标，别只看 QPS。

## 数据库和日志库

小规模用 SQLite 没问题；多节点和生产用 PostgreSQL 或 MySQL。迁移前备份，脚本可重复执行、有版本表。日志量大了就拆出去，ClickHouse 这类分析库更适合，别让几十亿行日志拖死主库。

## 备份、恢复和密钥

- 每天全量备份，定期演练恢复，不演练的备份等于没有备份。
- Redis 如果承担限流/会话，评估持久化策略，同时准备好它挂了怎么降级。
- 密钥和配置不要跟数据库备份放同一个地方。
- `.env` 不进 Git，仓库里给 `.env.example`；多节点共享会话密钥和加密密钥。
- 控制台走 HTTPS 时记得开安全 Cookie 和可信来源校验。

## 升级顺序

固定 tag，先读 release notes 和升级说明。正常顺序是：备份 → 预发验证 → 灰度 → 全量。数据库迁移尽量先兼容旧版本，再清理旧字段。重大协议或计费变更留兼容开关，别让一次升级把所有老客户端打挂。

## Runbook 别等出事才写

日常命令（启动、停止、重启、看日志）；怎么加渠道、怎么做渠道测试；Redis 挂了怎么办、数据库连接满了怎么办；怎么回滚最近一次配置或镜像；Key 泄露怎么吊销。这些写下来，值班的人半夜不用在群里喊人。

## 留两个问题

1. 为什么 `proxy_buffering off` 对流式 API 这么关键？
2. 升级数据库 schema 时，怎么保证旧版本程序不崩？

::: details 想再往下挖一层：升级兼容的常用套路

扩展-迁移-收缩：先加新字段并让新旧代码都能读写，再跑数据迁移，最后删旧字段。配置和协议变更用 feature flag 灰度。数据库迁移脚本要能在任意中间状态安全重跑，别假设只执行一次。容器镜像用 digest 固定比 tag 更稳，至少别把 `latest` 当生产版本。
:::
