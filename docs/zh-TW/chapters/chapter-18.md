---
title: 第 18 章 部署、運維與升級
seoTitle: "部署與升級 AI 閘道器：代理設定和回復"
description: "在反向代理後部署 AI 閘道器，檢查串流回應是否被緩衝，並為設定變更和版本升級準備回復方案。"
---

# 第 18 章 部署、運維與升級

程式碼在本地跑得挺好，一部署到測試環境，前端就不再一個字一個字往外蹦，而是轉圈十秒後整段刷出來。查了半天程式碼，沒問題——是 Nginx 把響應緩衝了。

部署 AI 閘道器，坑經常不在業務程式碼，而在代理、超時、升級這些“運維小事”上。

<DemoFrame src="/demos/streaming-lab.html" title="互動示範 · 第 18 章" height="620px" />

## 最簡單的 Docker Compose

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

生產環境注意固定映象版本，別盲用 `latest`；資料卷持久化；金鑰交給 `.env` 或 secret 管理；加健康檢查。

## 反向代理和流式

Nginx 這幾行是重點：

```nginx
server {
  listen 443 ssl;
  server_name gateway.example.com;
  underscores_in_headers on;   # 保留 session_id 這類帶下劃線的頭

  location / {
    proxy_pass http://gateway:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_buffering off;        # SSE 關鍵
    proxy_cache off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
    client_max_body_size 50m;
  }
}
```

TLS 可以在反代終止，也可以閘道器自己處理。不管哪種，可信代理 CIDR 要配置好，別盲信 `X-Forwarded-For`，不然 IP 白名單和審計都會失效。

## Kubernetes 上的幾個要點

至少兩個副本，配 readiness/liveness 探針；`terminationGracePeriodSeconds` 要覆蓋最長的流式請求，先摘流量再關連線；PodDisruptionBudget 防止升級把副本一次清空；配置用 ConfigMap/Secret，但熱更新最好走控制面版本，不要改完 ConfigMap 全靠滾動重啟；自動伸縮按活躍連線數或 CPU/記憶體指標，別隻看 QPS。

## 資料庫和日誌庫

小規模用 SQLite 沒問題；多節點和生產用 PostgreSQL 或 MySQL。遷移前備份，指令碼可重複執行、有版本表。日誌量大了就拆出去，ClickHouse 這類分析庫更適合，別讓幾十億行日誌拖死主庫。

## 備份、恢復和金鑰

- 每天全量備份，定期演練恢復，不演練的備份等於沒有備份。
- Redis 如果承擔限流/會話，評估持久化策略，同時準備好它掛了怎麼降級。
- 金鑰和配置不要跟資料庫備份放同一個地方。
- `.env` 不進 Git，倉庫裡給 `.env.example`；多節點共享會話金鑰和加密金鑰。
- 控制台走 HTTPS 時記得開安全 Cookie 和可信來源校驗。

## 升級順序

固定 tag，先讀 release notes 和升級說明。正常順序是：備份 → 預發驗證 → 灰度 → 全量。資料庫遷移儘量先相容舊版本，再清理舊欄位。重大協議或計費變更留相容開關，別讓一次升級把所有老客戶端打掛。

## Runbook 別等出事才寫

日常命令（啟動、停止、重啟、看日誌）；怎麼加渠道、怎麼做渠道測試；Redis 掛了怎麼辦、資料庫連線滿了怎麼辦；怎麼回滾最近一次配置或映象；Key 洩露怎麼吊銷。這些寫下來，值班的人半夜不用在群裡喊人。

## 留兩個問題

1. 為什麼 `proxy_buffering off` 對流式 API 這麼關鍵？
2. 升級資料庫 schema 時，怎麼保證舊版本程式不崩？

::: details 想再往下挖一層：升級相容的常用套路

擴充套件-遷移-收縮：先加新欄位並讓新舊程式碼都能讀寫，再跑資料遷移，最後刪舊欄位。配置和協議變更用 feature flag 灰度。資料庫遷移指令碼要能在任意中間狀態安全重跑，別假設只執行一次。容器映象用 digest 固定比 tag 更穩，至少別把 `latest` 當生產版本。
:::
