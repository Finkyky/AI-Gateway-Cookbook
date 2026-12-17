---
title: "Capítulo 27: Tendências futuras"
seoTitle: "O futuro dos gateways: modelos, ferramentas e custos"
description: "Compare cenários de uso de modelos e controle de gastos. Separe o que precisa ser feito agora das hipóteses de adoção futura."
---

# Capítulo 27: Tendências futuras

Há alguns anos “gateway” soava como Nginx repassando HTTP. Hoje um gateway de IA gerencia escolha de modelo, orçamento, segurança de conteúdo, permissões de ferramentas e atribuição de custos.

Para onde vai? Sem hype, algumas linhas sólidas.

<DemoFrame src="/demos/trend-radar.html" title="Demo interativa · Capítulo 27" height="620px" />

## De camada de repasse a plano de controle

No início só entregava requisições ao modelo. O próximo passo é parecer o plano de controle de IA da empresa: qual requisição vai a qual modelo, quais ferramentas são permitidas, quanto orçamento resta por time e como parar um problema de conformidade na hora. O repasse é só uma capacidade base.

## Roteamento semântico e aprendido

O roteamento por regras já serve: nome do modelo, grupo, preço, latência. O semântico avalia intenção e dificuldade para escolher modelo grande ou pequeno. O aprendido treina políticas com dados de avaliação (Not Diamond, RouteLLM).

Mas o roteamento precisa de explicabilidade: por que foi para o modelo barato?, o usuário pode forçar?, os padrões são razoáveis? Não entregue uma tarefa crítica a um modelo mal classificado para economizar centavos.

## Gateways de agentes e MCP padrão

Gateways de modelo trarão registro de ferramentas MCP, permissões e auditoria. Identidade de agentes, tráfego A2A e aprovação humana serão novos objetos de governança. Orçamento e tracing passam de requisição para tarefa.

## Gateway na borda e residência de dados

Nós CDN com cache, moderação leve e roteamento próximo; requisitos de residência impulsionam gateways regionais e implantações privadas. Controle no centro, dados na borda será mais comum, como mostra a separação da Rainway.

## Padrões e interoperabilidade

OpenTelemetry GenAI unifica campos de tracing, MCP unifica acesso a ferramentas, A2A a comunicação entre agentes. Reduzem custo de migração, mas mudam; não transforme detalhes em religião.

## Fusões e despedidas do código aberto

2026 já viu aquisições e encerramentos: Portkey adquirido, Helicone em manutenção, TensorZero encerrou, Plano renomeado, OpenRouter com compra reportada. Além de recursos, olhe financiamento, manutenção e via comercial.

## O que vira grátis por padrão

Estas capacidades passam de diferencial a base: adaptadores multiprovedor e API compatível com OpenAI; limites e orçamentos básicos; logs e dashboards básicos; cache e roteamento simples; suporte MCP básico.

A diferenciação fica em otimização de custos, governança empresarial, conformidade, agendamento complexo de pools, observabilidade e confiabilidade.

## Conselho de longo prazo

1. Siga as release notes de um projeto principal (New API / LiteLLM / Rainway).
2. Faça revisão trimestral de custo e latência com tráfego real.
3. Atento a protocolos e padrões, sem perseguir cada palavra nova.
4. Leve segurança, conformidade e finanças para o design técnico.

## Última pergunta

Se MCP e o roteamento básico virarem padrão, o que resta para tornar seu gateway indispensável?

::: details Uma camada a mais: como julgar uma tendência

Três perguntas: resolve uma dor real ou de demo? Dá para implementar na infraestrutura atual e quem paga? Se virar padrão, seu fosso continua? Só avance quando as três tiverem resposta clara.
:::
