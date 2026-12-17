---
title: "Capítulo 18: Implantação, operação e atualizações"
seoTitle: "Implantação, atualização e reversão de um gateway de IA"
description: "Confira se o proxy reverso atrasa o streaming e planeje a volta à versão anterior se uma atualização falhar."
---

# Capítulo 18: Implantação, operação e atualizações

Localmente roda bem. No staging o texto não sai caractere a caractere: gira dez segundos e aparece tudo. Você olha o código e está certo. O Nginx estava fazendo buffering.

Implantar um gateway de IA costuma falhar mais em proxies, timeouts e atualizações do que no código de negócio.

<DemoFrame src="/demos/streaming-lab.html" title="Demo interativa · Capítulo 18" height="620px" />

## Docker Compose mínimo

Três serviços: gateway, postgres e redis. Gateway com imagem de tag fixa, `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `depends_on` e `restart: unless-stopped`. Postgres monta `./data/pg`, redis `./data/redis`. Em produção evite `latest`, persista volumes e guarde segredos em `.env` ou gerenciador.

## Proxy reverso e streaming

Pontos do Nginx:

```nginx
location / {
  proxy_pass http://gateway:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_buffering off;        # essencial para SSE
  proxy_cache off;
  proxy_read_timeout 3600s;
  proxy_send_timeout 3600s;
  client_max_body_size 50m;
}
```

Inclua `underscores_in_headers on;` para preservar `session_id`. TLS pode terminar no proxy ou no gateway; nos dois casos configure CIDRs confiáveis e não confie cegamente em `X-Forwarded-For`.

## Kubernetes

Pelo menos 2 réplicas com readiness/liveness; `terminationGracePeriodSeconds` cobre o stream mais longo e primeiro tira o tráfego. PodDisruptionBudget evita esvaziar tudo num upgrade. Config em ConfigMap/Secret, mas atualize com versão pelo plano de controle. Autoescala por conexões ativas ou CPU/memória.

## DB e armazenamento de logs

SQLite serve para pouco; produção e múltiplos nós usam PostgreSQL ou MySQL. Backup antes de migrar; scripts idempotentes e versionados. Se os logs crescerem, separe no ClickHouse para não estrangular o banco principal.

## Backups, recuperação e segredos

Backup diário e simulados de restauração. Se o Redis guarda limites/sessões, defina persistência e fallback. Não guarde chaves e backups no mesmo lugar. `.env` não vai para o Git; deixe `.env.example`. Em console HTTPS ative cookies seguros e origens confiáveis.

## Ordem de atualização

Fixe tags e leia release notes. Backup → staging → canary → geral. Migrações compatíveis com a versão antiga antes de limpar. Mantenha chaves de compatibilidade para mudanças grandes de protocolo ou cobrança.

## Escreva o runbook antes do incidente

Comandos de início/parada/reinício/logs; como adicionar e testar canais; o que fazer se o Redis cair ou conexões DB esgotarem; como fazer rollback de config ou imagem; como revogar chave vazada.

## Para pensar

1. Por que `proxy_buffering off` é crítico para streaming?
2. Como migrar schema sem quebrar a versão antiga?

::: details Uma camada a mais: padrões de compatibilidade

Expand–Migrate–Contract: adicione campos novos compatíveis, migre dados e depois remova os velhos. Use feature flags para mudanças de config/protocolo. Migrações precisam ser reexecutáveis a partir de qualquer estado intermediário. Fixe imagens por digest em vez de tag.
:::
