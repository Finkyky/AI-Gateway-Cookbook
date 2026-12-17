---
title: "Capítulo 3: Dentro de um gateway de IA — Arquitetura"
seoTitle: "Arquitetura de um gateway: plano de controle e de dados"
description: "Acompanhe uma mudança de configuração e uma requisição para distinguir as funções do gateway, do banco de dados e do Redis."
---

# Capítulo 3: Dentro de um gateway de IA — Arquitetura

Pense em um gateway de IA como um centro de triagem de encomendas.

Todos os dias chegam muitos pacotes (requisições). A etiqueta é conferida, o peso medido, o tamanho testado, decide-se por qual portão sair, troca-se o número de rastreio e envia-se para o destino. Quando o volume cresce, abrem-se mais janelas, mas cada janela não pode ter sua própria agenda: vira bagunça.

O gateway é igual. Tem duas camadas: o **plano de controle** decide como regras e configuração mudam; o **plano de dados** carrega o fluxo de requisições em alta velocidade.

O plano de controle é a consola, o banco e o gerenciamento de configuração: canais, chaves, mapeamento de modelos, usuários, preços e regras. O plano de dados é a parte que atende tráfego: autenticação, limites, roteamento, repasse, streaming, reserva e logs. Separar permite que configurar seja lento e que o plano de dados escale horizontalmente quase sem estado. O estado fica no banco e no Redis, não na memória do processo.

<DemoFrame src="/demos/architecture-map.html" title="Demo interativa · Capítulo 3" height="620px" />

## O caminho de uma requisição

```text
POST /v1/chat/completions
  → parsear requisição
  → validar token do cliente (quem, quais modelos)
  → limites (RPM / TPM / concorrência / cota)
  → mapeamento de modelo e roteamento (grupo → prioridade → peso)
  → escolher chave do pool
  → adaptação de protocolo
  → reserva de cota
  → chamar upstream e repassar o stream
  → liquidar / reembolsar
  → logs, métricas e auditoria
```

Num protótipo cabe em uma função. Em produção, cada etapa precisa de plano para “e se der timeout, falhar ou o cliente desconectar?”.

## Oito partes, cada uma com uma função

| Parte | Pergunta que responde | Resultado |
|---|---|---|
| Acesso e tradução | Como o cliente fala vs o upstream | Requisição/resposta unificada |
| Auth e permissões | Quem chama e o que pode usar | Usuário/token/grupo |
| Limites e cota | Quantas requisições, tokens, concorrência | Passar ou 429 |
| Roteamento | Qual modelo e canal | Canal alvo |
| Pool de chaves | Qual chave usar | Credencial utilizável e retry |
| Cobrança | Quanto usou e quanto cobrar | Reserva, liquidação, reembolso |
| Observabilidade | O que aconteceu e quanto custou | Logs, métricas, traces |
| Guardrails | Há abuso ou vazamento | Bloquear, mascarar, auditar |

Os projetos usam nomes diferentes: New API fala de canais/tokens/cobrança; Sub2API de contas/grupos/slots de concorrência; Rainway separa API de controle, BFE de dados e EPP de agendamento. Nomes diferentes, mesmo trabalho.

## Onde colocá-lo

O mais comum é um proxy reverso independente: um processo ou contêiner e os apps só trocam a base URL. Variantes: sidecar junto ao app, entrada Kubernetes Gateway/Ingress, nó de borda em CDN, ou plugin em Kong/APISIX/Higress.

Se a empresa já usa um gateway de API unificado, plugins costumam ser o caminho mais curto; mas podem ficar atrás em cobrança por token, pools complexos e streaming.

## Modelo de dados

Seis peças: Provider, Channel, Key, Ability/Model Mapping (`(grupo, modelo)` → canais), Client Token e Usage Log. Lendo qualquer projeto, as tabelas giram em torno dessas seis.

## Se o gateway cair

Pelo menos duas instâncias de dados atrás de um balanceador. Limites, slots de concorrência, cache e afinidade no Redis; configuração e logs no banco. Todos os nós compartilham `SESSION_SECRET` e chaves de criptografia, ou sessões e dados cifrados falham ao trocar de nó. Mudanças de configuração têm versão e hot reload. Tenha plano de degradação e rollback.

## Qual linguagem?

- **Go**: alta concorrência, binário único, deploy simples. New API, Sub2API, VoAPI, Bifrost.
- **Python**: ecossistema rico e rápido de escrever; LiteLLM, MLflow Gateway; cuidado com concorrência.
- **Rust**: desempenho e segurança de memória, custo de desenvolvimento maior. AISIX.
- **Lua/plugins**: reaproveita APISIX ou Kong; lógica complexa limitada pelo host.
- **C++/Envoy**: desempenho e nuvem nativa com curva alta. Rainway sobre BFE, Agent Router sobre Envoy.

## Resumo

O plano de controle muda a configuração; o plano de dados roda o pipeline. A requisição passa por auth, limites, rota, pool, tradução, cobrança e logs. Deploy e linguagem têm trocas.

## Para pensar

1. Desenhe seu caminho atual e marque qual lógica deveria migrar para o gateway.
2. Se o Redis cair, o que quebra? Projete uma degradação mínima.
3. O que você prioriza ao escolher a linguagem: desempenho, ecossistema ou o que o time já usa?

::: details Uma camada a mais: orçamento de latência do plano de dados

A latência extra vem de TLS (reuse conexões), cache de auth, RTT do Redis para limites, cálculo de rota, reserva e escrita de logs. Mantenha configuração estática em memória e atualize por versão; não consulte o banco no caminho quente. Reserva e logs podem ser assíncronos ou em lote, mas o débito de saldo precisa de consistência (Redis Lua ou transação DB). Meça p99 e tempo total, não só repasse; em streaming separe TTFT do tempo antes do primeiro byte.
:::
