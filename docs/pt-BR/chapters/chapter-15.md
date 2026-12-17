---
title: "Capítulo 15: Alta disponibilidade, desempenho e escala"
seoTitle: "Desempenho em streaming e tempo até o primeiro token"
description: "Separe a espera inicial da duração total e veja como o buffer, as conexões e a capacidade afetam a experiência."
---

# Capítulo 15: Alta disponibilidade, desempenho e escala

O tráfego explode. O lado do modelo ainda faz fila, mas o gateway cai primeiro. Os logs estão cheios de timeout ou não há nada e a tela gira.

Um gateway de alta concorrência precisa de duas coisas: um tropeço upstream não derruba o negócio, e ele não é ponto único de falha. Para isso, quebre a latência.

| Fase | Custo típico | Otimização |
|---|---|---|
| Conexão/TLS | dezenas a centenas ms | pools, keep-alive, HTTP/2 |
| Auth/limites | cache local <1ms; Redis 1-5ms | cache de config e token em processo |
| Rota | micros a ms | índice em memória |
| Reserva/logs | escrita DB 5-50ms | assíncrono, lotes, Redis |
| TTFT upstream | centenas de ms a segundos | canal rápido, cache |
| Streaming | proporcional à saída | repassar ao receber, sem buffer |

<DemoFrame src="/demos/streaming-lab.html" title="Demo interativa · Capítulo 15" height="620px" />

## O que o streaming odeia: “espera um pouco”

Cada chunk SSE é repassado ao cliente na hora; nunca espere o final. Clientes lentos precisam de backpressure; desconecte se preciso. Ao desconectar o cliente, cancele o upstream e libere o slot de concorrência.

## Não use um único timeout

Configure conexão, primeiro byte, inatividade do stream e duração total separados. Limite conexões upstream por canal. Retentativas com número e orçamento de tempo; 400/422 não repetem. Timeout e retry devem aparecer em logs e cobrança.

## Consistência entre nós

Config e logs em DB compartilhado; limites, slots, cache e afinidade no Redis; todos com mesmo `SESSION_SECRET` e chaves de criptografia. Com sharding de Redis, use o mesmo slot ou hash tag para chaves Lua. Hot reload carrega versão para evitar metade config nova e metade velha.

## Canary, hot reload e desligamento gracioso

Canary com pouco grupo/peso e observe erros e latência. Se a validação falhar, mantenha a config antiga e troque atomicamente após validar. No K8s, `terminationGracePeriodSeconds` cobre o stream mais longo: tire o tráfego primeiro e feche conexões depois.

## Teste de carga sem se enganar com mock de 10ms

Use provedores reais ou mock fiel com latência de streaming, erros aleatórios e 429. Olhe QPS, conexões ativas, p50/p95/p99, TTFT, erros, CPU/memória, RTT do Redis. Separe requisições curtas de streams longos; registre streams concorrentes por núcleo; deixe ~2x de margem.

## Simulados de falha

- Upstream principal 5xx/timeout → fallback automático; cliente sem impacto ou erro claro.
- Uma chave 429/401 → resfriar/desativar e trocar; não reutilizar a ruim.
- Redis fora → limites degradados, falhas de cache, sem avalanche, alerta.
- DB principal fora → streams vivos seguem, config nova pausa, alerta.
- Instância do gateway fora → balanceador remove e desloca tráfego; sessão e limites sobrevivem.

## Antes de trocar de linguagem

Python tem bom ecossistema mas paga GIL e dependências; Go é mais confortável em concorrência; Rust tem menor latência mas desenvolvimento lento. Decida por p99 e custo de operação. Otimize cache, pools, logs assíncronos e índices antes de reescrever.

## Para pensar

1. Por que um único timeout de 60s não serve para tudo?
2. Por que não usar um mock que sempre responde em 10ms?

::: details Uma camada a mais: definição de métricas

TTFT e duração total são medidos separados; duração total serve pouco para capacidade em streaming. Overhead do gateway = total − upstream, medido na entrada/saída; não culpe o gateway por upstream lento. Capacidade é por streams ativos, não só QPS. Em carga, olhe latência de cauda e taxa de timeout, não médias.
:::
