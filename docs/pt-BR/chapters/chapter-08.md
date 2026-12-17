---
title: "Capítulo 8: Roteamento e balanceamento de carga"
seoTitle: "Roteamento de LLMs e balanceamento de carga com HiRoute"
description: "Distribua tráfego entre provedores e veja quando trocar de modelo. Use o HiRoute para investigar uma cobrança duplicada."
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

## HiRoute: quando vale a pena pagar por um modelo mais potente?

Um cliente diz que pagou duas vezes pelo mesmo pedido. Você pede ajuda à IA em duas etapas:

1. “Monte uma tabela com as cobranças desse pedido em ordem cronológica.”
2. “O log tem dois registros. A mesma cobrança apareceu duas vezes no log ou o cliente foi cobrado duas vezes?”

Para montar a tabela, o modelo do dia a dia costuma dar conta. Já para saber quantas cobranças foram efetivadas, é preciso cruzar o extrato de pagamentos com o histórico de novas tentativas. Aí pode valer a pena gastar um pouco mais com um modelo que raciocine melhor.

O roteamento por canais escolhe o provedor para um modelo específico. Com o [HiRoute](https://github.com/higress-group/HiRoute), você também pode escolher o modelo para cada etapa.

Por exemplo, coloque os modelos de uso diário no **grupo normal** e os que se saem melhor em raciocínios complexos no **grupo principal**. A cada nova mensagem, o HiRoute escolhe um grupo conforme a dificuldade da tarefa. Quando o agente lê os logs e consulta os pagamentos no mesmo turno, em geral mantém a escolha.

### Faltou uma linha na tabela

Imagine que o modelo deixou uma cobrança de fora. Você pede: “Converta aquela tabela para CSV”. Mesmo que a conversão saia perfeita, a conta não vai fechar.

Agora troque o pedido por “Conferi outra tabela com o extrato. Converta esta aqui para CSV”. O erro anterior já não interfere no resultado.

Converter o arquivo é fácil nos dois casos. O que muda é **se você ainda depende da resposta anterior**. Em uma única chamada, o HiRoute faz três perguntas ao modelo que avalia a tarefa:

| Pergunta | No exemplo | Nome na demonstração |
|---|---|---|
| Esta etapa é fácil? | Converter para CSV é simples. | Probabilidade de tarefa simples |
| Como foi a resposta anterior? | Faltou uma cobrança, então a nota é baixa. | Competência anterior |
| O erro ainda afeta esta etapa? | Na tabela original, sim. Na conferida, não. | Relevância |

O modelo dá as notas e o HiRoute aplica as regras. No primeiro turno, só conta a dificuldade. Nos seguintes, se a nota anterior foi baixa e o erro ainda interfere na tarefa, o HiRoute escolhe o grupo principal mesmo para uma etapa fácil. É a **proteção por nota baixa**.

Trocar de modelo não traz a linha de volta. Para descobrir o que ficou de fora, o novo modelo precisa consultar o extrato original.

### Teste a proteção na demonstração

No início do capítulo, selecione “HiRoute · Três perguntas”. Deixe “Probabilidade de tarefa simples” e “Limiar” em `0.8` e teste as três opções. Para a nota ser baixa, ela precisa ficar **abaixo de** `0.5`. Para o erro ser relevante, **basta atingir** `0.5`.

| Opção | Competência anterior | Relevância | Escolha | Motivo |
|---|---:|---:|---|---|
| No limite | 0.500 | 0.500 | Grupo normal | A nota atingiu o mínimo. |
| Ativar proteção | 0.499 | 0.500 | Grupo principal | A nota é baixa e o erro ainda interfere. |
| Remover proteção | 0.499 | 0.499 | Grupo normal | O erro já não interfere e a tarefa é simples. |

Na última opção, reduza a probabilidade de `0.800` para `0.799`. O grupo principal volta a ser escolhido. Desta vez, a resposta anterior não tem nada a ver com isso. A probabilidade ficou abaixo do limiar do grupo normal.

O valor `0.8` é uma estimativa da **probabilidade de a tarefa ser simples**, não da chance de o modelo do grupo normal acertar.

::: details E se faltar algum dado?

- Ficar sem nota é diferente de tirar zero. O HiRoute também descarta avaliações incompletas ou vencidas e as que usam outra categoria de tarefa, versão do plano ou critério de avaliação.
- Se a nota baixa for válida, mas a relevância for desconhecida, a proteção continua ativa. Em “Remover proteção”, marque “Relevância desconhecida” para conferir.
- Se a probabilidade de tarefa simples estiver ausente ou for inválida, o HiRoute escolhe o grupo principal entre os dois. Se houver só um grupo, não há o que comparar.
- O nível de confiança (Trust) só ajusta o limiar do grupo normal: `Trial` 0.9, `Familiar` 0.8, `Trusted` 0.65 e `Hands-off` 0.5. Mesmo que você ajuste o limiar para `0`, a proteção continua valendo. As permissões das ferramentas e as exigências de aprovação não mudam.

O avaliador vê a mensagem atual e o histórico que pode ser compartilhado, inclusive respostas aceitas, nomes das ferramentas e resumos dos resultados. Ele não vê os argumentos nem a íntegra dos resultados. Se as cobranças só aparecem na saída completa da ferramenta, a omissão pode passar despercebida.
:::

### Escolha o grupo sem chamar outro modelo

Também dá para atribuir pontos ao texto com regras locais. O laboratório reconhece palavras-chave em inglês e chinês simplificado. Para reproduzir os resultados, use as frases em inglês:

- `Organize this log.` (“Organize este log.”) Nenhum sinal de complexidade: `0` pontos, grupo normal.
- `Fix the concurrency issue in payment processing.` (“Corrija o problema de concorrência no processamento de pagamentos.”) `concurrency` vale 2 pontos e `Fix` vale 1. Com `3` pontos, a tarefa vai para o grupo principal.

Você economiza uma chamada de rede, mas as regras só enxergam o texto. “O que é concorrência?” e “Descubra por que a concorrência está gerando cobranças duplicadas” têm uma palavra em comum e podem dar trabalhos bem diferentes. Como as regras não avaliam a resposta anterior, não há proteção por nota baixa.

::: details Como funcionam os pontos das regras locais?

| Indício no texto | Pontos |
|---|---:|
| Análise de causa raiz, concorrência, projeto de arquitetura ou algo semelhante | +2 |
| Vários arquivos, vários módulos ou o repositório inteiro | +2 |
| Pelo menos dois requisitos em lista numerada ou com marcadores | +1 |
| Pedido para implementar, corrigir, depurar ou refatorar | +1 |
| Trecho de diff ou rastreamento de pilha | +1 |
| De 500 a 1.499 caracteres, sem contar espaços em branco | +1 |
| 1.500 caracteres ou mais, sem contar espaços em branco | +2 |

Se o texto contiver uma expressão que você cadastrou como sinal de complexidade, a tarefa é classificada como complexa na hora. A palavra `continue` sozinha não dá pistas suficientes, então o laboratório escolhe o grupo principal. Em uso real, se for possível confirmar que a chamada de ferramenta dá sequência ao mesmo turno, a escolha anterior pode ser mantida.

Os `3` pontos dizem respeito ao pedido atual. Não têm relação com a nota da resposta anterior.
:::

### Confira os recursos antes de comparar preços

Imagine dois modelos no grupo normal. O mais barato só lê texto. O outro custa um pouco mais e também lê imagens. Se o cliente enviar uma captura de tela do pagamento, descarte o primeiro antes de comparar preços. Confira também o suporte a ferramentas, o tamanho da janela de contexto e a saída em streaming.

Você pode seguir a ordem configurada, priorizar os modelos mais bem avaliados ou escolher o mais barato entre os que atingem uma nota mínima. O HiRoute define a ordem das tentativas antes de começar. Por exemplo:

```text
Grupo normal A → Grupo normal B → Grupo principal C
```

Se o tempo de espera de A acabar antes de qualquer trecho da resposta chegar ao usuário, o HiRoute pode tentar B. Só depois de esgotar o grupo normal ele tenta o grupo principal da mesma ramificação. Se a tarefa já exigia o grupo principal desde o início, uma falha não a leva de volta ao normal.

**Depois que o usuário começa a receber a resposta, não troque de modelo no meio do texto.** Se A escrever “O pedido foi cobrado apenas” e B recomeçar com “Confirmamos duas cobranças”, o cliente vai receber os dois trechos emendados.

Registre as falhas de chamada separadamente da qualidade das respostas. Se o tempo se esgotou, não há resposta para avaliar. Isso não é nota zero.

::: details Qual é a diferença entre o modo de roteamento e a ordem dentro do grupo?

O modo de roteamento define onde buscar candidatos:

| Modo | Como escolhe |
|---|---|
| Fixed / Custom | Segue a ordem configurada sem avaliar a dificuldade. |
| SmartSaving | Usa um modelo avaliador ou regras locais para escolher entre o grupo normal e o principal. |
| Custom branches | Escolhe uma ramificação pelo tipo de tarefa, como redação ou revisão, e depois um grupo dentro dela. |
| FreeFirst | Tenta os modelos gratuitos primeiro. Quando acabam as opções, para ou passa ao grupo principal, conforme a configuração. |

Dentro do grupo, outra configuração define qual modelo tentar primeiro:

- `Manual`: segue a ordem configurada.
- `QualityFirst`: considera apenas os modelos com nota geral, da maior para a menor. Em caso de empate, compara custo, afinidade e outros fatores.
- `CheapestWithRatingGuard`: define uma nota de referência e uma margem. Se a referência for 90 e a margem for 5, um modelo com 85 entra na comparação de preços. Um com 84 ou sem nota fica de fora.

Aqui vale a nota geral do modelo, não a da resposta anterior. Se o último modelo que respondeu com sucesso ainda estiver no grupo preferido e atender aos requisitos de configuração, raciocínio e recursos, o `ContextHold` pode dar preferência a ele para reaproveitar o contexto.
:::

### A troca valeu a pena?

Compare o **custo total para concluir o mesmo trabalho**. O preço por milhão de tokens não mostra quanto você gastou para avaliar a dificuldade, reprocessar o histórico depois da troca ou corrigir erros.

Na conciliação de pagamentos, você encontrou todas as cobranças duplicadas? Marcou alguma cobrança legítima por engano? Quanto gastou e quanto tempo levou? Se ficou uma cobrança de fora, a conciliação não terminou, por mais barata que tenha sido cada chamada.

Se uma ou duas chamadas costumam resolver a tarefa, use um único modelo como referência. Se a ideia é apenas ter outro provedor disponível em caso de falha, a prioridade dos canais e o fallback já resolvem.

::: details O que os experimentos publicados pelo HiRoute mediram?

- **Custo**: em uma tarefa com os mesmos critérios de aceitação, a combinação de Astra e Qwen reduziu o custo estimado, em tarifas de API, de US$ 1,95–1,99 para US$ 0,15–0,16. Um caso isolado não prevê a sua fatura.
- **Reutilização do modelo**: em outra tarefa de programação, 35 das 40 requisições mantiveram a escolha anterior. Isso facilita o reaproveitamento do cache, mas não significa que houve 35 acertos de cache.
- **Escolha do grupo**: em uma revisão de casos de engenharia, a escolha do Jev 1.14 coincidiu com a política prevista em 67,31% dos casos com uma pergunta e em 96,15% com três. Esses números não medem quantas vezes o código passou nos testes.

Registre o tipo de tarefa, a probabilidade estimada, o limiar, o motivo da escolha, o modelo que de fato respondeu e o custo final. Guarde as versões anteriores dos modelos e das regras para explicar por que o mesmo pedido tomou caminhos diferentes.
:::

### Experimento local: troque a tabela original pela conferida

Execute `node` na raiz do repositório e cole o código a seguir. Nos dois casos, a tarefa é converter o formato e a nota anterior é a mesma. Só muda a relevância do erro.

```js
const { decideGroup } = await import('./labs/model-routing/policy.mjs')
const previous = { complete: true, sameScope: true, sameRevision: true, score: 0.2 }
for (const [table, relevance] of [['Tabela original', 0.9], ['Tabela conferida', 0.1]]) {
  const result = decideGroup({ simpleProbability: 0.8, previous: { ...previous, relevance } })
  console.log(table, result.group, result.reason)
}
```

```text
Tabela original primary low_competence
Tabela conferida regular simple_task
```

O [código do experimento](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/policy.mjs) escolhe o grupo com as notas que você fornece. Ele não lê as tabelas nem chama modelos. Digite `.exit` e execute `node labs/model-routing/test.mjs` para verificar [outros casos de limite](https://github.com/Finkyky/AI-Gateway-Cookbook/blob/main/labs/model-routing/test.mjs).

::: details Onde procurar no código-fonte

| Pergunta | Referência |
|---|---|
| Quais modos de roteamento estão disponíveis? | [Guia de roteamento](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) · [types.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs) |
| Quando a proteção entra em ação? | [group_policy.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) · [Testes de limites](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) · [Níveis de confiança](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) |
| Como as regras locais atribuem pontos? | [complexity.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) |
| Como se define a ordem e quando se reutiliza o modelo? | [planner.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) · [ranking.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) |
| Quais falhas permitem trocar de modelo? | [selection.rs](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) · [attempt_outcome](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) |
| De onde vêm os dados de custo e cache? | [Estudo de caso](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) · [Análise de cache](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) |
:::

## Para pensar

1. Dois provedores do mesmo modelo, mesma prioridade e peso 3:1, o que significa?
2. Por que usar sessão pegajosa em multiturno? Se a chave fixada morrer, o que o cliente deve receber?

::: details Uma camada a mais: a fronteira entre roteamento e pool

O roteamento escolhe o canal; o pool escolhe a chave e gerencia seu estado. Separar organiza o código. A afinidade precisa de expiração: TTL, apagar em falha e invalidar na troca de modelo. Saúde não pode ser só TCP; envie uma requisição mínima real, lembrando que probes também custam. Guardo a decisão de rota no log ou investigar depois será doloroso.
:::
