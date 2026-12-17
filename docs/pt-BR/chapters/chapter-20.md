---
title: "Capítulo 20: Guia de leitura de código-fonte"
seoTitle: "Como ler o código de um gateway de IA de código aberto"
description: "Siga uma requisição pelos módulos de roteamento, conversão e cobrança e compare as implementações de diferentes projetos."
---

# Capítulo 20: Guia de leitura de código-fonte

A primeira vez que você abre New API ou LiteLLM, milhares de arquivos assustam e dá vontade de fechar.

Não leia do arquivo mais antigo. Rode, envie uma requisição e veja os logs. Siga da rota HTTP por middleware, controller e service até o adaptador upstream. Depois abra as tabelas: canais, chaves, tokens, logs. Por último force um 429 ou saldo insuficiente e observe o estado. Em quatro passos, metade fica familiar.

<DemoFrame src="/demos/source-map.html" title="Demo interativa · Capítulo 20" height="620px" />

## One API: amostra mínima

Go em binário único com frontend embutido; módulos pequenos: `router/`, `controller/`, `middleware/`, `model/`, `relay/`. Canal, token, multiplicadores e retry. As releases pararam na v0.6.10; para a evolução veja New API.

## New API: relay e cobrança completos

Backend Go + Gin, frontend React 19. Veja `middleware/distributor.go` (despacho, token/modelo/grupo), `service/channel_select.go` e `model/channel_cache.go` / `channel_constraint.go` (seleção, prioridade, peso, múltiplas chaves, afinidade, filtros), `relay/` e `relaykit/` (quatro protocolos), `service/billing_session.go` / `tiered_settle.go` / `pkg/billingexpr` (reserva, liquidação, escalonado), `plugins/tasks/` (tarefas JS), `service/channel_affinity.go`.

A camada de dados usa a tabela Ability para indexar `(group, model)` a canais com cache em memória. Deploy com SQLite/MySQL/PostgreSQL + Redis + ClickHouse opcional.

## Sub2API: pool de contas e concorrência

Go + Gin + Ent, Vue 3, PostgreSQL 15+, Redis 7+, LGPL-3.0. Veja `backend/internal/{config,model,service,handler,gateway}`. `gateway/` repassa e escolhe conta; `service/` tem auth, cache de cobrança, agendamento, concorrência, OAuth e uso. O agendamento usa sessões pegajosas e carga; `ConcurrencyService` cuida de slots por usuário e conta. Suporta Claude, OpenAI, Gemini, Antigravity e Grok com contas OAuth e API key. Também tem `RunModeStandard` (com cobrança) e `RunModeSimple` (interno).

Excelente para estudar pools, sticky sessions e slots. Seu README é para aprendizado técnico e avisa do risco de ToS upstream.

## Rainway AI Gateway: plano de controle e dados separados

| Componente | Papel |
|---|---|
| AI Gateway API | Plano de controle: políticas/config, armazenamento, distribuição, Dashboard |
| BFE | Plano de dados: repasse e controle de acesso |
| Conf Agent | Busca config e dispara hot reload |
| EPP | Scheduler (llm-d-router) para seleção multicluster |
| Log Reader | Leva logs do BFE para Kafka |
| Observabilidade | Kafka + Doris + Grafana (perfil Compose opcional) |

Fluxo: Dashboard → API de controle → Conf Agent → hot reload do BFE. Roteamento ponderado de chaves, preço/RMB quota e fallback.

## Outros, rápido

**LiteLLM**: proxy Python; entrada → router escolhe deployment do grupo → adaptador. Bom para cobertura e `config.yaml`; meça você a concorrência.

**Bifrost**: Go, baixa latência e MCP; veja adaptadores, fallback, MCP gateway e usage stream.

**APISIX AI**: plugins Lua; veja `ai-proxy`, `ai-proxy-multi` e como limites/moderação se penduram nas rotas. **Higress**: Envoy + Istio, plugins Wasm e roteamento nativo em K8s.

**VoAPI**: Go + MySQL/Redis; motor JS, RPM/TPM, circuit breaker, proxy, particionamento de logs e operação.

## Comparação

| Projeto | Linguagem | Arquitetura | Agendamento/pool | Cobrança | Protocolos/plugins |
|---|---|---|---|---|---|
| One API | Go | Binário único | Grupos, retry | Ratios, resgate | Compatível OpenAI |
| New API | Go+React | Gin + RelayKit | Prioridade, peso, afinidade, multi-chave | Planos, escalonado, cache | Quatro protocolos |
| Sub2API | Go+Vue | Gin + Ent | Pool de contas, sticky, slots | Tokens, pagamentos | Claude/OpenAI/Gemini/Grok |
| Rainway | Go+BFE | Controle/dados | EPP multicluster, pesos | Preço, RMB quota | Multiprovedor |
| LiteLLM | Python | Proxy + SDK | Roteamento, fallback | Orçamento, spend | 100+ provedores |
| VoAPI | Go | Monolito + ops | RPM/TPM, breaker | Multimoeda, escalonado | Motor de regras |

## Para pensar

1. No New API, após um 429, quais arquivos e estados são tocados?
2. O que há em comum entre a sessão pegajosa do Sub2API e a afinidade do New API?
3. O que a separação do Rainway resolve?
