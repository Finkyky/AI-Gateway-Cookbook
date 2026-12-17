---
title: "Capítulo 10: Cache — não pague duas vezes"
seoTitle: "Cache exato e semântico para respostas de IA"
description: "Quando uma pergunta reformulada pode aproveitar a mesma resposta? Compare a chave de cache, o limiar de similaridade e os falsos acertos."
---

# Capítulo 10: Cache — não pague duas vezes

Primeiro dia do sistema de suporte, a pergunta mais comum é “como faço reembolso?”. No segundo, “quero reembolsar, e agora?”. No terceiro, “me explica o processo”. A intenção é a mesma e você chama o upstream e paga de novo.

O cache existe para isso. Mas sob a palavra “cache” há três coisas bem diferentes.

| Tipo | O que guarda | Quem | Como economiza |
|---|---|---|---|
| Cache exato | Resposta completa de uma requisição idêntica | Gateway | Pula a chamada upstream |
| Cache semântico | Resposta para perguntas parecidas | Gateway + busca vetorial | Pula upstream no acerto |
| Prompt cache upstream | Cálculo de prefixos de entrada | Provedor | Desconta a parte em cache |

<DemoFrame src="/demos/cache.html" title="Demo interativa · Capítulo 10" height="620px" />

## Cache exato: defina “idêntica” com cuidado

“Idêntica” não é óbvio: mesmo texto com system prompt, temperatura ou ferramentas diferentes pode gerar outra resposta. A chave deve incluir:

`modelo + tenant/grupo + system prompt + mensagens + temperature/top_p + ferramentas + formato de saída`

```text
cache_key = sha256(tenant_id | model | sorted_params | canonical_json(messages) | tools_hash)
```

Três detalhes: o tenant precisa estar na chave ou vaza dado; normalize ordem, espaços e campos ausentes; requisições em streaming normalmente gravam só ao terminar.

## TTL e versões

O TTL depende do caso: conhecimento muda em minutos; texto fixo dura um dia. Se o modelo ou o system prompt mudar, invalide o cache: suba a versão da chave ou apague por prefixo. Defina limite de entradas para não estourar a memória.

## Cache semântico: poderoso e arriscado

A pergunta vira embedding e busca-se similaridade acima do limiar. O risco é “soa parecido, resposta diferente”: clima de São Paulo e do Rio ficam perto no vetor, mas a resposta difere. Ajuste o limiar offline, use canary, filtre por modelo, tenant e parâmetros; desligue ou exija confirmação em saúde, finanças ou execução de código; guarde exemplos de “acerto com feedback ruim” para ajustar.

## Dá para cachear streaming?

Sim, mas só respostas completas. Consulte no início; no acerto, reproduza como SSE. No erro, faça streaming normal e grave ao terminar. Nunca grave meia resposta após corte.

## O piso da privacidade

Chaves e valores não cruzam tenants. Não logue prompts crus nem conteúdo do cache; se depurar, mascare. Dados sensíveis ou pessoais não são cacheados por padrão. Não é otimização, é um piso.

## Para pensar

1. Por que `temperature=0.7` e `0.1` não devem compartilhar a chave de cache?
2. Se você desenhar cache semântico, quais filtros usaria para evitar falsos acertos?

::: details Uma camada a mais: cache e cobrança

Um acerto também registra log com marca hit, mas não cobra tokens do upstream; cobrar taxa do gateway é decisão de negócio. O resultado semântico envelhece com atualização do modelo: guarde metadados de modelo/versão. O prompt cache upstream exige prefixos estáveis (system antes, dinâmico depois), cuidado se o gateway reordenar mensagens. Olhe a taxa de acerto por tenant, modelo e tipo, ou não saberá se está ganhando dinheiro.
:::
