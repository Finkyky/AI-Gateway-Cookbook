---
title: "Capítulo 24: Conciliação financeira e otimização de custos"
seoTitle: "Calculadora de custo de LLMs: tokens e cache"
description: "Estime o gasto mensal com preços de entrada e saída, volume e acertos de cache. Compare a estimativa com a fatura do provedor."
---

# Capítulo 24: Conciliação financeira e otimização de custos

O chefe pergunta quanto gastamos com IA neste mês. Você abre o painel do provedor e vê um total; quando pergunta qual produto gastou, não há resposta.

O gateway deixa registro de cada chamada. Mas ver a fatura é só o passo um: a conciliação garante que as contas fecham, a atribuição diz quem gastou e roteamento, cache e remoção de desperdício economizam de verdade.

<DemoFrame src="/demos/cost-calculator.html" title="Demo interativa · Capítulo 24" height="620px" />

## Calcule o custo de uma requisição

- Custo por requisição = tokens de entrada × preço + saída × preço + cache/ferramentas.
- Custo por função = custo total / volume da função (sessão de suporte, busca).
- Custo por cliente e margem = receita − custo direto de modelo − infraestrutura.

Exemplo: 2000 de entrada e 500 de saída a $2/1M e $8/1M: `2000*2e-6 + 500*8e-6 = $0.008`. Menos de um centavo por chamada; um milhão são 8000 dólares.

## Conciliar gateway e provedor

Alinhe definições (entrada/saída/cache/raciocínio, imagem/áudio, UTC ou local, impostos). Exporte detalhe: ID, canal, chave, modelo, tokens, custo, request ID upstream. Agregue por canal, modelo e data; compare absoluto e percentual. Causas: logs faltando, deriva de estimativa, preços velhos, cobrança dupla por retry, aumento do provedor não aplicado. Alerte acima do limite e feche com ajuste.

## As três alavancas de economia

**Roteamento**: modelos pequenos para o simples, canais baratos para lotes, reserva para desastres. Nem tudo merece o modelo caro.

**Cache**: exato, semântico e prompt cache upstream; prefixos estáveis para mais acertos. Perguntas repetidas economizam muito.

**Matar desperdício**: tirar duplicados, limitar contexto, reduzir turnos de agente sem sentido e colocar timeouts. Muitas vezes o problema não é o preço unitário, são chamadas estranhas.

## Atribuir uso a times, clientes e funções

Carregue metadados: `tenant_id`, `team_id`, `project_id`, `feature`, `customer_id`. O gateway grava nos logs e agrega relatórios. Como vêm de tokens ou cabeçalhos, aplique allowlist e limite de tamanho para não explodir a cardinalidade.

## Orçamento antes de estourar

Aviso suave (80%) e teto duro (100%) que rejeita ou pede aprovação; janelas diária/mensal e por modelo/time. Orçamento é dinheiro; cota é tokens/requisições. Não misture livros.

## Um caso pequeno

Uma empresa de 50 pessoas só via um bloco de gasto AI na nuvem. Depois do gateway fez três coisas: etiquetar requisições com departamento e função, revisar o ranking mensal e ativar cache para suporte repetido. Meses depois o custo se dividia em cinco departamentos, perguntas repetidas caíram ~30% das chamadas upstream e descobriram um time usando o modelo mais caro para tradução; trocar reduziu a fatura.

## Para pensar

1. Calcule o custo de uma requisição típica do seu produto.
2. Se o gateway difere 5% do provedor, que ordem de investigação você segue?
3. Projete um orçamento mensal: aviso aos 80%, bloqueio aos 100%.

::: details Uma camada a mais: relatórios e atribuição

Particione relatórios por tempo para evitar varredura completa; em alto volume separe agregados e detalhe. Trate etiquetas de atribuição como não confiáveis: allowlist e tamanho. A checagem perto do limite deve ser atômica (desconto atômico ou lock). Preço ao cliente e custo interno são livros distintos.
:::
