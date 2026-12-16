---
title: "Capítulo 8: Roteamento e balanceamento de carga"
description: "Um modelo com três provedores. Para quem vai o tráfego primeiro? Manual de trânsito."
---

# Capítulo 8: Roteamento e balanceamento de carga

Suponha que um modelo é servido por três provedores: A é o mais barato mas às vezes faz fila, B é estável mas caro, C é reserva. Chega uma requisição e o gateway tem milissegundos para decidir: qual modelo, qual canal e qual chave.

Roteamento não é mágica: é achar um destino barato, rápido e difícil de falhar para cada requisição.

<DemoFrame src="/demos/routing.html" title="Demo interativa · Capítulo 8" height="620px" />

## Alinhe os nomes

O cliente diz `my-chat`, mas por trás pode ser um modelo da OpenAI ou outro da Anthropic. Exponha um alias estável e guarde o mapa por dentro. O ganho é concreto: trocar de provedor, mudar o modelo padrão, fazer canary ou fallback é editar uma tabela.

## Primeiro a prioridade, depois o sorteio

O modelo Ability do New API é clássico: cada `(grupo, modelo)` aponta para vários canais com `priority` e `weight`. Escolhe-se primeiro na camada de maior prioridade; só desce quando toda ela falha ou é desativada. Dentro da camada, aleatório ponderado.

```go
func pickWeighted(channels []Channel) Channel {
  total := 0
  for _, c := range channels { total += c.Weight }
  roll := rand.Intn(total)
  for _, c := range channels {
    roll -= c.Weight
    if roll < 0 { return c }
  }
  return channels[len(channels)-1]
}
```

Prioridade expressa principal/reserva; peso expressa o rateio dentro da camada.

## Requisições que não convém trocar de lugar

Conversa multiturno, chamadas de ferramenta e prompt caching deveriam ficar no mesmo canal/chave. Trocar de chave perde o cache upstream e pode perder contexto.

Extraia `session_id` ou ID do usuário como chave de afinidade, guarde “sessão → canal” no Redis com TTL e renove no sucesso. New API tem afinidade de canal; Sub2API sessões pegajosas e lembra que o Nginx descarta cabeçalhos com sublinhado (`session_id`) sem `underscores_in_headers on`.

Se a chave ou canal fixado morrer, apague a afinidade e escolha novamente na hora. Não continue mandando tráfego por um caminho quebrado.

## Grupos automáticos e fallback entre grupos

Token no grupo `auto` tenta grupos autorizados em ordem: esgota todas as prioridades do primeiro antes de ir para o seguinte. Serve para degradar planos, compartilhar capacidade e reservas.

## Custo, latência, capacidade e semântica

- Custo: modelos baratos para o simples; escalar se falhar ou complicar.
- Latência: dar mais peso a canais com melhor p95 e TTFT recente.
- Capacidade: imagem só em modelos com visão; ferramentas e contexto longo idem.
- Roteamento semântico: classificar ou usar embeddings para escolher modelo. Há erros; avalie offline e use canary.

## Como recuar em falhas

Classifique erros: 401/403 desativa chave, 429 esfria, 5xx/timeout degrada canal, 400/422 volta ao cliente sem retry. Retentativas precisam de número e orçamento de tempo para não virar tempestade. Canais que falham seguido saem sozinhos e voltam com um probe pequeno.

## Três implementações

New API usa tabela de abilities, prioridades, aleatório ponderado, múltiplas chaves, afinidade, retry e desativação automática. Sub2API é mais um scheduler de contas: sessões pegajosas, concorrência por usuário/conta, 401 fora temporariamente, 403 falha de permissão, 429 resfriamento. Rainway AI Gateway leva o agendamento para EPP e configuração do plano de controle, com multicluster, roteamento ponderado de chaves, preço/RMB quota e fallback.

## Para pensar

1. Dois provedores do mesmo modelo, mesma prioridade e peso 3:1, o que significa?
2. Por que usar sessão pegajosa em multiturno? Se a chave fixada morrer, o que o cliente deve receber?

::: details Uma camada a mais: a fronteira entre roteamento e pool

O roteamento escolhe o canal; o pool escolhe a chave e gerencia seu estado. Separar organiza o código. A afinidade precisa de expiração: TTL, apagar em falha e invalidar na troca de modelo. Saúde não pode ser só TCP; envie uma requisição mínima real, lembrando que probes também custam. Guardo a decisão de rota no log ou investigar depois será doloroso.
:::
