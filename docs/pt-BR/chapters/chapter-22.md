---
title: "Capítulo 22: Estudos de caso reais"
seoTitle: "Casos de arquitetura: plataforma interna e SaaS"
description: "Compare o acesso interno com um serviço para clientes. Veja como mudam o isolamento e a medição de consumo por organização."
---

# Capítulo 22: Estudos de caso reais

As mesmas peças mudam conforme o negócio. Ao ler um caso, leve três perguntas: como as requisições fluem? Onde vive o estado? Como a falha recua?

<DemoFrame src="/demos/case-studies.html" title="Demo interativa · Capítulo 22" height="620px" />

## 1. Entrada interna unificada

Cada departamento chama seu modelo e ninguém explica a fatura. O gateway centraliza, conecta SSO/OIDC, define orçamento, audita e mascara dados sensíveis. Aliases evitam decorar nomes de provedor. Importam orçamento e permissões; meça custo por pessoa, uso, erros e TTFT.

## 2. Redundância multiprovedor e economia

Um modelo com dois ou três provedores: fallback automático, modelos baratos para o simples, cache para repetido. O difícil é classificar erros e orçar retentativas; se o principal falha e os retries derrubam o backup, melhor não repetir tanto. Compare qualidade e preço com tráfego real.

## 3. Plataforma de relay (New API)

Expõe muitos modelos como API compatível com OpenAI, emite tokens, cobra por uso e oferece recargas e planos. Por baixo, New API (Go + React + MySQL/PG + Redis + ClickHouse opcional). Interessam prioridade/peso, multi-chave, afinidade, multiplicadores, planos e códigos de resgate. Respeite as obrigações AGPLv3.

## 4. Pool de assinaturas (Sub2API)

Contas de assinatura Claude/OpenAI/Gemini/Grok viram API compartilhada. Go + Vue + PostgreSQL + Redis com pool de contas, sessão pegajosa, concorrência por usuário/conta e pagamentos integrados. Aprenda 401 fora do agendamento, 403 falha de permissão, 429 resfriamento, duas camadas de slots e grupos por plataforma.

Mas o próprio README avisa sobre possível violação dos termos upstream. O livro usa para ensinar agendamento, não para burlar controles; use só cumprindo leis e termos locais.

## 5. Gateway corporativo (Rainway)

Kubernetes multicluster com controle/dados separados, agendamento e observabilidade. API de controle + Dashboard, BFE de dados, Conf Agent com hot reload, EPP multicluster, Log Reader → Kafka → Doris → Grafana. Observe latência de configuração, sucesso entre clusters e completude da observabilidade. Tem roteamento ponderado de chaves, preço/RMB quota e fallback.

## 6. Aplicações de alta concorrência

Suporte, busca e agentes com muito tráfego, streams longos e picos. Réplicas sem estado, Redis para limites e slots, pools de conexão, cache aquecido e canais de reserva. Escale por conexões ativas, separe TTFT do total, aplique backpressure a clientes lentos e cancele o upstream ao desconectar.

## 7. Cluster privado de LLM

GPUs próprias com vLLM ou Ollama e uma entrada com cotas. Na frente auth e cobrança; atrás vários endpoints escolhidos por GPU ou modelo (algo como EPP). Cuide de saúde da inferência, filas e timeouts, roteamento, cobrança interna e auditoria privada. Métricas: espera na fila, uso de GPU, TTFT, memória e concorrência.

## 8. SaaS multi-inquilino

Cada cliente com funcionários, permissões, orçamento e logs. `tenant_id` atravessa o modelo de dados e tudo carrega tenant: auth, limites, cobrança, cache, logs e permissões de ferramentas. Separe admin de plataforma e admin de tenant. O mais temido: dashboard que esquece de filtrar por tenant.

## Mais cinco produtos reais: de proxy a operação

Os oito cenários acima tratavam de como construir. Esta seção olha para cinco produtos já publicados e o que viraram capacidade de produto. Tudo muda rápido; confirme os detalhes na documentação oficial.

### 9. Cloudflare AI Gateway: um plano de controle de IA na borda

A Cloudflare coloca o AI Gateway na rede de borda: normalmente basta trocar um endpoint para alcançar vários provedores, e a lista oficial inclui cache, limites, retries, fallback de modelo, analytics/logs e guardrails. Serve para quem já usa Cloudflare e quer entrada unificada e observabilidade rápido; o custo é o tráfego passar por uma borda de terceiros.

**Aprendizado**: Observabilidade, cache, limites e fallback pertencem a um mesmo plano de controle, não espalhados pelo código da aplicação.

Referências：[1](https://developers.cloudflare.com/ai-gateway/features/)

### 10. Vercel AI Gateway: acesso a modelos junto do deploy

O Vercel AI Gateway conecta roteamento multiprovedor, observabilidade e o AI SDK para times frontend/full-stack chamarem modelos por um endpoint e verem requisições, latência, erros e custo na plataforma. Encaixa em apps já na Vercel; se os dados precisam ficar no seu data center, avalie o limite antes.

**Aprendizado**: Um gateway não é middleware isolado: conectado ao SDK, console e cobrança, a experiência do desenvolvedor melhora muito.

Referências：[1](https://vercel.com/i/vercel-ai-gateway-vs-openrouter)

### 11. OpenRouter: transformar escolha de provedor em roteamento vivo

O OpenRouter atende um mercado em que um modelo é oferecido por muitos provedores: combina preço, throughput, latência, confiabilidade e disponibilidade no roteamento, e permite ordenar por preço/throughput/latência, restringir provedores e usar fallback. O valor não é só agregar modelos: é transformar o custo de roteamento em decisão contínua.

**Aprendizado**: Não roteie só por preço unitário: inclua retries, espera e falhas. Mantenha a decisão explicável e permita voltar atrás manualmente.

Referências：[1](https://openrouter.ai/docs/guides/routing/provider-selection)

### 12. Alibaba Cloud AI Gateway: um hub de tráfego de IA do cloud

O Alibaba Cloud AI Gateway reúne acesso unificado, limites por token/requisição/concorrência, cache exato com Redis e semântico com DashVector, filtragem de dados sensíveis e auditoria em uma camada. Encaixa em quem já está na Alibaba Cloud e quer chamadas de modelo sob governança corporativa.

**Aprendizado**: Cache, limites, segurança de conteúdo e auditoria podem dividir uma entrada; documente como o cache semântico acerta e invalida.

Referências：[1](https://www.aliyun.com/product/api-gateway/ai-gateway) · [2](https://help.aliyun.com/zh/api-gateway/ai-gateway/user-guide/ai-cache-1)

### 13. Tencent Cloud AI Gateway: serviços de modelo como recursos com ciclo de vida

O Tencent Cloud AI Gateway cobre acesso empresarial multimodelo: gestão de serviços, entrada unificada, roteamento, failover, chaves, cota e estado de saúde. Encaixa em quem já usa Tencent Cloud ou uma base cloud-native e quer chamadas de IA dentro da governança do gateway atual.

**Aprendizado**: Um serviço de modelo não é uma tabela de URLs: é um recurso com saúde, cota, timeout e estado de chave.

Referências：[1](https://cloud.tencent.com/document/product/1826/134801)

### Cinco perguntas para compará-los

1. Ele resolve mais “entrar” ou “operar”?
2. A fatura pode ser dividida por token, modelo, tenant e canal?
3. Cache e limites são globais ou configuráveis por tenant/modelo/chave?
4. Se o roteamento falhar, ele explica a escolha e permite voltar manualmente?
5. Se os dados passam por terceiros, logs, mascaramento e retenção estão claros?

## Para pensar

1. Escolha um caso e desenhe a rota e o armazenamento de estado.
2. Escreva um aviso de conformidade para o caso 4.
3. Projete a matriz de testes de carga para o caso 6.

::: details Uma camada a mais: o que um caso precisa ter

Diagrama, configuração-chave (canais/rotas/limites/cobrança), capacidade e métricas, plano de falhas, armadilhas e notas de conformidade. Só um diagrama não é um caso: o leitor quer saber “por que assim” e “o que houve no incidente”.
:::
