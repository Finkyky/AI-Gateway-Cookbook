---
title: "Capítulo 12: Observabilidade e operações"
seoTitle: "Monitoramento de gateways: latência, erros e rastreamento"
description: "Cruze percentis de latência, taxas de erro e logs de requisição para saber se a demora está no gateway ou no provedor."
---

# Capítulo 12: Observabilidade e operações

“Os usuários dizem que está lento.”
O plantonista abre os logs e encontra uma linha: `200 OK`, 42 segundos. As métricas dizem 100% de sucesso. Qual upstream? Quanto o gateway levou? O stream cortou? Qual modelo? Quanto custou? Ninguém sabe.

Isso é falta de observabilidade. Um gateway precisa responder: **o que está acontecendo, por que está lento e para onde vai o dinheiro.** São necessários logs, métricas e traces.

<DemoFrame src="/demos/observability.html" title="Demo interativa · Capítulo 12" height="620px" />

## O mínimo a registrar

Requisições, sucesso, classes de erro (cliente, gateway, upstream, limite); tokens por entrada/saída/cache e por modelo/tenant/canal; latência separada em TTFT, total, upstream e gateway; custo por requisição e acumulado; saúde do pool (chaves resfriando, taxa de falha).

## Três tipos de log

| Log | Conteúdo | Uso |
|---|---|---|
| Acesso | Status, latência, rota, canal, chave, tokens, custo | Depurar e cobrar |
| Uso | Usuário, token, modelo, detalhe, valor | Faturas e relatórios |
| Auditoria | Quem mudou canal, token, preço, permissão | Segurança e conformidade |

Campos consistentes: `request_id`, `tenant_id`, `user_id`, `token_id`, `channel_id`, `key_id`, `model`, `status`, `latency_ms`, `ttft_ms`, `usage`. Um `request_id` deve permitir percorrer toda a cadeia.

## Que os logs não derrubem o banco

Em escala, logs superam dados de negócio em ordens de magnitude. Configuração e cobrança no banco principal; logs no ClickHouse (New API com `LOG_SQL_DSN`), com partição diária/semanal/mensal e retenção (VoAPI suporta particionamento). Escrita assíncrona em lotes; falha de log pode tentar de novo, mas não pode atrasar o caminho quente.

## Métricas e alertas

`gateway_requests_total{model,channel,status}`, `gateway_tokens_total{model,type}`, `gateway_request_duration_seconds{model,channel}`, `gateway_ttft_seconds{model,channel}`, `gateway_billing_quota_total{tenant,model}`.

Alertas devem mapear para ação: taxa de erro, p99, TTFT, falhas repetidas de canal, Redis/DB, gasto anormal → trocar canal, escalar, rollback, falar com o provedor.

## Traces

Um trace por requisição com spans de entrada, auth, limites, rota, upstream e liquidação. Siga as convenções GenAI do OpenTelemetry (mudam; confira). Coloque `trace_id` nos logs para pular entre logs, métricas e traces.

## Painéis e atribuição de custos

Tendências de requisições, tokens e gasto; ranking por tenant, usuário, token, modelo e canal; cache, TTFT médio e sucesso por canal. Exporte CSV/API para finanças e BI; não prenda os dados na UI do gateway.

## Privacidade nos logs

Não registre prompts e respostas completas por padrão. O modo depuração precisa de interruptor explícito, retenção e permissões. Mascare PII e chaves; audite o acesso aos logs. Permita configurar “não guardar corpo” por tenant.

## Exemplos reais

New API: painéis de uso/custo, logs de chamada e auditoria, ClickHouse opcional. Rainway: Log Reader envia logs do BFE para Kafka, Doris e Grafana com dashboards. VoAPI: particionamento de logs e relatórios multimercado.

## Para pensar

1. Para responder “por que ficou lento ontem às 3?”, quais métricas e logs você precisa?
2. Quais três campos nunca devem aparecer nos logs?

::: details Uma camada a mais: amostragem e cardinalidade

Trace completo é caro. Com muito tráfego, amostre por ratio, mas capture todos os erros e requisições lentas. Controle a cardinalidade do Prometheus; `request_id` ou ID de usuário vão em logs/traces, não em labels. Dashboards multi-inquilino filtram por permissão; A não pode ver o uso de B. Alertas de orçamento separam aviso suave e bloqueio duro.
:::
