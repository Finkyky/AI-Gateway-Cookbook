---
title: "Capítulo 22: Estudos de caso reais"
description: "Não admire o diagrama bonito. Veja como as requisições fluem, onde está o estado e como a falha recua."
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

## Para pensar

1. Escolha um caso e desenhe a rota e o armazenamento de estado.
2. Escreva um aviso de conformidade para o caso 4.
3. Projete a matriz de testes de carga para o caso 6.

::: details Uma camada a mais: o que um caso precisa ter

Diagrama, configuração-chave (canais/rotas/limites/cobrança), capacidade e métricas, plano de falhas, armadilhas e notas de conformidade. Só um diagrama não é um caso: o leitor quer saber “por que assim” e “o que houve no incidente”.
:::
