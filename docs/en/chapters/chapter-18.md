---
title: "Chapter 18: Deployment, Operations, and Upgrades"
seoTitle: "Deploying and upgrading an AI gateway"
description: "Check a reverse proxy for response buffering and plan how to roll back a gateway upgrade or configuration change."
---

# Chapter 18: Deployment, Operations, and Upgrades

The code works locally. Deploy to staging and the frontend stops receiving characters one by one—it spins for ten seconds and then dumps the whole block. You check the code; nothing wrong. Nginx was buffering the response.

Deploying an AI gateway often goes wrong not in business code but in the “minor ops details”: proxies, timeouts, upgrades.

<DemoFrame src="/demos/streaming-lab.html" title="Interactive demo · Chapter 18" height="620px" />

## The simplest Docker Compose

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

For production, pin image versions (avoid blind `latest`), persist volumes, keep secrets in `.env` or a secret manager, and add health checks.

## Reverse proxy and streaming

These Nginx lines matter:

```nginx
server {
  listen 443 ssl;
  server_name gateway.example.com;
  underscores_in_headers on;   # keep headers like session_id

  location / {
    proxy_pass http://gateway:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_buffering off;        # critical for SSE
    proxy_cache off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
    client_max_body_size 50m;
  }
}
```

TLS can terminate at the proxy or at the gateway. Either way, configure trusted proxy CIDRs; blindly trusting `X-Forwarded-For` breaks IP allowlists and audit.

## Kubernetes notes

At least two replicas with readiness/liveness probes; `terminationGracePeriodSeconds` covers the longest stream, remove from service before closing connections; PodDisruptionBudget stops upgrades from draining every replica at once. Config goes in ConfigMap/Secret, but prefer versioned control-plane reloads over restarting on ConfigMap edits. Autoscale on active connections or CPU/memory, not QPS alone.

## Database and log store

SQLite is fine at small scale; PostgreSQL/MySQL for multi-node production. Back up before migrations; make scripts idempotent and versioned. When logs grow, move them out—analytics stores like ClickHouse handle billions of rows without strangling the primary database.

## Backups, recovery, and secrets

- Daily full backups and regular restore drills; an untested backup is not a backup.
- If Redis holds limits/sessions, decide its persistence policy and its outage fallback.
- Never store keys/config in the same place as DB backups.
- `.env` never enters Git; keep `.env.example` in the repo; all nodes share session and encryption keys.
- For HTTPS consoles, enable secure cookies and trusted-origin checks.

## Upgrade order

Pin tags and read release/upgrade notes. Normal order: backup → staging → canary → full rollout. Make DB migrations compatible with the old version first, then clean up. Keep compatibility switches for major protocol or billing changes so one upgrade does not break old clients.

## Write the runbook before the incident

Everyday commands (start, stop, restart, logs); how to add and test channels; what to do when Redis is down or DB connections are exhausted; how to roll back the latest config or image; how to revoke a leaked key. Writing this down means the on-call engineer does not have to wake people at 3 a.m.

## Two questions

1. Why is `proxy_buffering off` critical for streaming APIs?
2. How do you migrate a DB schema without breaking the old app version?

::: details One layer deeper: common upgrade compatibility patterns

Expand–migrate–contract: add new fields and make both old and new code read/write them, run data migration, then drop old fields. Use feature flags to canary config/protocol changes. Migration scripts must be safe to rerun at any intermediate state—do not assume single execution. Pin images by digest instead of tag; at minimum, never treat `latest` as a production version.
:::
