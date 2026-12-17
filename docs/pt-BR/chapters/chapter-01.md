---
title: "Capítulo 1: O que é um gateway de IA?"
seoTitle: "O que é um gateway de IA e quando usar um?"
description: "Acompanhe uma requisição para ver como o gateway escolhe o modelo e calcula o custo. Compare com o acesso direto à API."
---

# Capítulo 1: O que é um gateway de IA?

Segunda-feira de manhã. Xiaowang senta e o chat do time já está pegando fogo.

O suporte diz que as respostas de IA estão lentas e dois clientes estão cobrando. O pessoal de operações pergunta: “Quem colou a API key na documentação?”. E o chefe manda uma mensagem: “Quanto gastamos com IA neste mês e qual produto gastou mais?”. Xiaowang abre quatro painéis de provedores, baixa quatro faturas e nenhuma diz qual time gastou o quê.

Não é piada. Muitos times começam com uma chave e um script. Fica fácil até surgirem mais projetos, mais pessoas e mais provedores. Aí a bagunça aparece de uma vez: chaves copiadas por todo lado, um provedor fora do ar derrubando tudo, faturas ilegíveis e nenhuma forma de rastrear uma chave roubada.

Os gateways de IA existem por causa dessa bagunça.

Pense nele como a recepção de uma empresa. Todo mundo entra pela mesma porta. A recepção confere quem você é, para qual departamento pode ir e quantas visitas ainda tem. Se o departamento A está ocupado, manda para o B; se está fechado, procura outro. E registra o que cada visita consumiu para fechar as contas no fim do mês.

Na prática, uma requisição percorre algo assim:

```text
Cliente
  ↓
[ Gateway de IA ]
  Autenticação → Limite → Roteamento → Pool de chaves → Protocolo
  ↓
  Cobrança, logs e métricas
  ↓
Provedores (OpenAI / Anthropic / Gemini / modelos próprios…)
```

A demo abaixo permite percorrer esse caminho e testar cenários de 429, chave inválida e erro 5xx do upstream.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: a jornada de uma requisição pelo gateway" height="720px" />

## Como difere de outras peças

Um gateway de API comum trata HTTP genérico, mas não entende tokens, modelos nem prompts. Um wrapper de SDK fica preso a cada aplicação: cada uma carrega sua própria chave e não há cota, auditoria nem failover central. Um roteador de modelos só escolhe qual modelo usar; é bem mais estreito.

Resumindo: **um gateway comum gerencia requisições; um gateway de IA também gerencia tokens, modelos, dinheiro e provedores.**

## Onde está o valor real

- **Entrada única**: uma API fora, vários provedores dentro; absorve diferenças de protocolo.
- **Proteção das chaves**: quem pode chamar, quais modelos, de quais IPs; a chave real não sai do gateway.
- **Controle de uso**: limites de requisições, tokens, concorrência e cota diária.
- **Escolha de rota**: selecionar modelo, canal e chave; trocar de caminho automaticamente em falha.
- **Contas em ordem**: cobrança por token, reserva, liquidação, reembolso e rastreio por requisição.
- **Rastro e defesa**: logs, métricas, auditoria, mascaramento de PII e moderação.

## Quando não complicar

Se você é uma pessoa escrevendo um script com uma chave, chamar a API oficial direto é mais simples. Se o produto está validando e o tráfego é pequeno, montar um backend de cobrança antes é exagero.

Sinais de que vale adotar um gateway: vários projetos compartilham chaves, você quer redundância entre provedores, começam a pedir custos por time, preocupa o abuso de cota ou precisa de trilha de auditoria.

## Três formas de ter um

Código aberto auto-hospedado (LiteLLM, Bifrost, New API, One API, Sub2API, Rainway AI Gateway, Higress), SaaS gerenciado (Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Portkey) e recursos de IA embutidos em plataformas existentes (Azure API Management, plugins Kong/APISIX).

A escolha depende de os dados poderem sair, de o time ter operação e de quanto de personalização é necessário.

## Duas perguntas comuns

“Colocar um gateway deixa mais lento?” Bem implementado, o custo de encaminhamento é pequeno; cache e failover costumam melhorar a estabilidade. O que pesa é colocar lógica síncrona pesada em cada requisição.

“Com um gateway já estou seguro?” Não. Ele bloqueia acesso não autorizado e abuso de cota, mas não resolve sozinho injeção de prompt, conformidade de conteúdo nem alucinações.

## Para pensar

1. Quantas chaves de modelo seu time usa hoje? Alguém consegue explicar o gasto do mês passado em cinco minutos?
2. Se o provedor principal ficar fora por quatro horas amanhã, o que acontece com o produto?
3. Escolha as duas capacidades que mais doem e pense em como você lida com elas hoje.

::: details Mais uma camada: por que um gateway de API comum não basta

O tráfego de LLM quebra gateways genéricos de quatro formas: respostas são streaming por padrão e podem durar dezenas de segundos; o custo mora nos tokens, não no número de requisições; o mesmo prompt gera saídas diferentes e precisa de moderação; e cada provedor muda campos, códigos de erro e eventos de streaming.

Por isso o ecossistema de 2026 se divide em proxies multiprovedor como LiteLLM/Bifrost/Portkey, plugins de Kong/APISIX/Higress/Envoy, sistemas de relay e pool como New API/One API/Sub2API e arquiteturas de plano de controle/dados como o Rainway sobre BFE.
:::
