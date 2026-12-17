---
title: "Capítulo 11: Cobrança e contabilidade"
seoTitle: "Cobrança de API: reserva, acerto e estorno"
description: "Acompanhe o valor da estimativa inicial até a cobrança final. Veja por que repetir o acerto não pode reduzir o saldo de novo."
---

# Capítulo 11: Cobrança e contabilidade

“Só usei 3000 tokens, por que cobraram tanto?”
Todo negócio de IA recebe esse ticket. Se as contas são borradas, o usuário não escuta a arquitetura: acha que foi enganado.

O gateway fica na entrada e vê modelo, entrada, saída e canal, então é a praça de pedágio natural. O importante não é cobrar, é calcular certo.

<DemoFrame src="/demos/billing.html" title="Demo interativa · Capítulo 11" height="620px" />

## Fixe as unidades

Não guarde dinheiro em float: um erro decimal deixa o suporte ocupado a tarde toda. O comum é um `quota` inteiro interno e converter para moeda só na exibição.

No New API, 1 USD = 500 mil quota (0,000002 USD por unidade). Há ratio base do modelo, completion ratio para saída, cache ratio para cache e multiplicadores de grupo e token. O complexo pode ser uma expressão escalonada. Os modos de preço são ratio por token, preço fixo por chamada e expressões escalonadas.

## Uma requisição pode usar vários tipos de token

Entrada, saída, leitura/escrita de cache, imagem, áudio e raciocínio com preços distintos. Leia cada campo de `usage`; não some tudo e multiplique por uma tarifa. Se faltar `usage`, estime com tokenizer e marque como estimado.

## Reservar, executar, liquidar

```text
1) pre-consume: checar saldo → reservar pelo custo máximo
2) execute: chamar upstream e coletar usage
3) settle: cobrar/ajustar pelo uso real
   se falhar ou cancelar → refund da reserva
```

A reserva precisa ser atômica e a liquidação/reembolso idempotentes. Em streaming o `usage` chega no fim; sem reservar pela saída máxima, a concorrência deixa saldo negativo. WebSocket reserva por janela de sessão.

## Não cobrar duas vezes em concorrência

Cada requisição leva um `request_id` único como chave de idempotência. Desconte com transação/bloqueio ou Lua no Redis. Estado `pending → settled / refunded`; a compensação tenta de novo só o que precisa.

## Conciliação: fatura do gateway vs do provedor

Alinhe definições (entrada/saída/cache/raciocínio, imagem/áudio, janela de tempo, impostos), exporte detalhe com ID, canal, modelo, tokens, custo e request ID upstream, agregue por dia e alerte se a diferença passar do limite. Causas: logs faltando, erro de estimativa, tabela de preço velha ou cobrança dupla por retry.

## Para pensar

1. Por que reservar pela saída máxima? O que acontece se estimar pela média?
2. A fatura do provedor é 8% maior. Em que ordem você investiga?

::: details Uma camada a mais: snapshot de preço e compensação

O preço muda; requisições antigas usam o preço do início, então guarde um snapshot no log. A reserva pode usar Redis + escrita assíncrona ou transação DB. Ao acumular usage em streaming diferencie incremento de total. Liquidações falhas vão para dead-letter queue com retentativas de compensação.
:::

## Laboratório: pré-cobrança, liquidação e reembolso

O código está em labs/billing. Rode os testes e adicione débitos concorrentes, cobrança/rollback quando o custo real supera a reserva e idempotência do livro.

~~~bash
node labs/billing/test.mjs
~~~

Dica: use valores inteiros e responda sempre “o que acontece se isso rodar duas vezes?”.

Código:[labs/billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing)
