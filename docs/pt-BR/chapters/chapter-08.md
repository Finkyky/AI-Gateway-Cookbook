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

## Aprofundando: HiRoute, de roteamento de canais para seleção de modelo por etapa

As seções anteriores respondem: para um mesmo modelo, qual canal e chave devem atender a requisição, e como recuar quando algo falha. O HiRoute sobe um nível: **dentro de uma tarefa longa, esta etapa merece o modelo principal caro?**

O HiRoute é um motor local de roteamento inteligente publicado sob Apache-2.0 por [higress-group/HiRoute](https://github.com/higress-group/HiRoute) (implementação em Rust). Ele fica entre o seu agente (Codex, Claude Code, Qoder, Pi, OpenCode etc.) e os serviços de modelos, sem mudar seu fluxo de trabalho, e decide se a etapa atual vai para o grupo regular/econômico ou para o grupo principal. A seguir, guias oficiais e fontes reais: mecanismo, fronteiras e detalhes que valem copiar.

### 1. Outra pergunta: roteamento clássico vs seleção de modelo por etapa

O roteamento clássico de gateway usa saúde do canal, prioridade, peso, preço e latência para escolher canal/chave. O HiRoute usa a linha do tempo da tarefa para escolher o grupo de modelos desta etapa.

A divisão canônica é: **pesquisa e organização em massa vão para um modelo econômico; poucas decisões críticas vão para o modelo principal.** No caso público Astra × Qwen, com o mesmo padrão de aceitação, o custo equivalente de API da tarefa inteira caiu de ~$1.95–$1.99 para $0.15–$0.16 (≈90% menor; estimativa de um caso, não promessa universal). Em outra tarefa longa, o Qwen foi avaliado como não competente no meio do caminho, o sistema passou automaticamente contexto e implementação para o Astra, que terminou com 343 verificações de aceitação.

Lição para projeto de gateways: **roteamento não é só distribuir um modelo entre provedores; também pode mapear etapas de uma tarefa para modelos de capacidades diferentes.** Não são substitutos: o HiRoute escolhe o grupo; dentro dele, um gateway clássico ainda cuida de canais, chaves, limites, cobrança e failover.

### 2. Quatro modos de roteamento

O código modela isso com `MaterializedRouteV1` ([`crates/gateway/src/planning/types.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/types.rs)):

| Modo | Como escolhe | Quando serve |
|---|---|---|
| Modelo fixo (`Fixed` / `Custom`) | Tenta candidatos na ordem configurada, pulando os que não têm capacidade ou estão temporariamente fora | Ordem previsível, ou mesmo modelo via assinaturas/APIs diferentes |
| Roteamento por dificuldade (`SmartSaving`) | Um modelo de decisão ou regras heurísticas locais julgam a dificuldade e escolhem Regular ou Primary | Muito trabalho rotineiro e poucas decisões complexas |
| Ramos personalizados (`Branches`) | Primeiro classifica a categoria da tarefa (escrita/revisão…), depois escolhe Regular/Primary dentro do ramo | Tipos de tarefa diferentes pedem grupos diferentes |
| Grátis primeiro (`FreeFirst`) | Tenta candidatos gratuitos em ordem fixa; ao esgotar, para ou cai para o grupo principal | Aproveitar cota grátis mantendo um backup |

Esses modos decidem só a seleção do grupo. A ordem dentro do grupo é responsabilidade de um Planner determinístico, descrito abaixo.

### 3. Três perguntas: dividir a dificuldade pela linha do tempo

Roteamento por dificuldade (e ramos personalizados) pode usar um modelo de decisão. A cada nova mensagem do usuário, o modelo de decisão responde **três perguntas independentes em uma única chamada**:

1. **Como foi o passo anterior? (competence score)** Pontua a etapa real anterior, com âncoras padrão 0 / 0.5 / 1; também alimenta relatórios de desempenho e sugestões de confiança.
2. **Quão difícil é este passo? (simple probability)** Probabilidade de a tarefa atual ser simples—não é a probabilidade de o modelo acertar.
3. **O problema anterior vai passar para o próximo passo? (earlier problem relevance)** Se a etapa anterior ficou abaixo do piso de competência e o problema ainda se aplica ao trabalho à frente, a proteção por baixa pontuação passa o turno ao modelo principal; se não se aplica mais, a proteção é liberada.

No primeiro turno não há etapa anterior: só a dificuldade conta. O modelo de decisão **só responde**; limiares, escolha de grupo e execução ficam no HiRoute, então dá para ajustar a rota sem reescrever prompts.

A requisição de decisão recebe contexto limitado: conteúdo atual do usuário e histórico permitido (conteúdo de usuário, texto aceito do assistente, nomes ordenados de ferramentas e resultados grossos). Exclui prompts system/developer, argumentos de ferramentas, corpo dos resultados e credenciais do modelo executor. O teste de conexão usa entrada sintética para checar transporte e campos, não comprova a precisão de julgamento nas suas tarefas.

### 4. Fórmula de seleção de grupo: as fronteiras importam

A política real fica em [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs). Em pseudocódigo:

```text
Se o ramo tem um só grupo:
    escolher Regular (SingleGroup)
Se simple probability falta ou é inválida:
    escolher Primary (DegreeUnavailable)
base = simple probability >= limiar ? Regular(SimpleTask) : Primary(ComplexTask)

Se a pontuação anterior é fresca, completa, atribuível e da mesma
categoria/revisão/rubrica, e score < competence floor:
    Se relevância do problema anterior < 0.5:
        liberar só a restrição histórica; retornar base
    Se relevância indisponível:
        manter proteção conservadora; retornar Primary
    retornar Primary (LowCompetence)
retornar base
```

A comparação real em Rust é simples:

```rust
if probability < f64::from(judgment.degree.simple_threshold_millis) / 1000.0 {
    outcome.decision.execution_group = ExecutionGroupV1::Primary;
    outcome.decision.selection_reason = ModelGroupReasonV1::ComplexTask;
} else {
    outcome.decision.execution_group = ExecutionGroupV1::Regular;
    outcome.decision.selection_reason = ModelGroupReasonV1::SimpleTask;
}
```

Depois entra a proteção por baixa pontuação. Exige avaliação fresca, completa, válida, ligada à etapa real anterior e com mesma categoria, revisão publicada e rubrica. [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) fixa as fronteiras:

- Probabilidade `0.8` e competência `0.5` → Regular; `0.799` → Primary; `0.8` com `0.499` → Primary por baixa competência; probabilidade ausente → Primary.
- Com limiar `0`, probabilidade `0` ainda escolhe Regular, mas a proteção age independentemente.
- Avaliações parciais, de outra categoria, revisão antiga ou rubrica diferente não disparam proteção.
- Cada nova mensagem do usuário decide de novo; não existe cursor de "subiu para Primary e fica". Ramo de um só grupo escolhe sempre Regular.
- Relevância `< 0.5` só libera a restrição histórica; trabalho complexo continua Primary. Relevância indisponível mantém a proteção.

"Não avaliado não é zero; pontuação baixa antiga não se repete; uma etapa Primary anterior pode disparar proteção, mas nunca cria um terceiro grupo."

### 5. A rota de algoritmo puro: rotear sem modelo de decisão

O HiRoute não para sem modelo de decisão. O roteamento por dificuldade pode usar **regras heurísticas locais**: sem chamada a modelo, sem latência extra de rede e sem competence score.

A implementação é `ComplexityV1::decide` em [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs). Ela projeta o texto humano, extrai sinais estruturais e pontua:

| Sinal | Pontos | Código de motivo |
|---|---:|---|
| Casa com frase complexa configurada pelo usuário | complexo imediato | `UserComplexPhrase` |
| Termos de raciocínio profundo (design de arquitetura, concorrência, deadlock, otimização de desempenho, auditoria de segurança, análise de causa raiz, trade-offs…) | +2 | `DeepReasoning` |
| Várias referências a arquivos/módulos, ou "repositório inteiro/projeto inteiro/cross-module" | +2 | `MultiFileScope` |
| Pelo menos 2 requisitos numerados ou em lista | +1 | `MultiConstraint` |
| Verbos de implementação (implementar, corrigir, depurar, refatorar, testar, revisar, patch…) | +1 | `ImplementationAction` |
| Diff ou stack trace/diagnóstico | +1 | `FailureOrDiffStructure` |
| Texto com 500–1499 caracteres não brancos | +1 | `HumanLengthMedium` |
| Texto ≥ 1500 | +2 | `HumanLengthLarge` |

O limiar é fixo em `3` (`COMPLEXITY_THRESHOLD`): total `>= 3` escolhe Primary; caso contrário Regular. O resultado guarda `complexity_score`, `threshold` e `reason_codes`, então dá para explicar a escolha sem modelo de decisão.

Detalhes:

- Continuação pura ("continuar", "go on", etc.) é marcada `Unresolved` e tratada conservadoramente; se evidência nativa provar continuação de ferramenta da mesma tarefa, herda a decisão congelada.
- É local, determinística e sem custo externo: útil para arrancar ou como fallback quando o modelo de decisão falha. Mas é grosseira: idioma e redação mudam os casamentos, e **não produz competence score, proteção por baixa pontuação nem relatório de confiança**.
- O digest da estratégia congela versão de regras, palavras-chave e frases na configuração publicada; alterar regras depois não reinterpreta decisões passadas.

### 6. A ordem de candidatos é um Planner determinístico, não sorteio

Depois do grupo, o HiRoute não chama `rand()` numa lista. Um Planner determinístico gera um **Frozen Candidate Ledger**. O comentário do módulo é explícito: não tem portas; não lê credenciais, estado de execução, rede, relógio, cooldowns, observação ou replay; o runtime só consome a ordem congelada ([`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs)).

Há três políticas dentro do grupo (`GroupPolicyV1`, [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs)):

| Política | Ordem e exclusões |
|---|---|
| `Manual` | Ordem declarada exata; sem reordenar por qualidade ou custo |
| `QualityFirst` | Exige score geral; maior score primeiro, depois custo, afinidade, classe de custo (Free < Subscription < Paid < Unknown), escopo, ordem declarada, binding estável |
| `CheapestWithRatingGuard` | Exige âncora de qualidade com score; exclui sem score e abaixo de "âncora - margem permitida"; ordena os aprovados por custo efetivo, depois score, afinidade e tie-breaks determinísticos |

Antes da ordem há um filtro de elegibilidade: imagem/visão, ferramentas, tool choice, janela de contexto, saída máxima, streaming, reasoning profile, protocolo/rota, portabilidade de estado opaco, orçamento pago… (`ExclusionReasonCodeV1`). Roteamento e filtragem de capacidade acontecem no mesmo livro congelado.

**ContextHold** é a versão de roteamento da sessão pegajosa. Se o candidato bem-sucedido anterior ainda está no primeiro grupo atual e profile digest, reasoning profile e elegibilidade batem, o Planner o insere no início com `ContextModelHold`; cache confirmado ou afinidade recebem `ConfirmedCacheHold` / `UnconfirmedAffinityTieBreak`. O objetivo é preservar contexto e prompt cache.

### 7. Relay de falhas: percorrer a ordem congelada e recuar por classificação

Após congelar, o executor anda um cursor limitado. De [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) e [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs):

1. **Tentar em ordem dentro do grupo**: se o candidato falha, primeiro tenta a próxima chave exata do mesmo candidato se permitido; depois avança para o próximo candidato congelado.
2. **Regular → Primary**: ao esgotar Regular, pode entrar no Primary do mesmo ramo. Primary escolhido diretamente só tenta Primary e **nunca desce para Regular**; ramo de um só grupo falha ao esgotar.
3. **Falha de tentativa não é julgamento de competência**: não cria score 0 nem proteção.
4. **Sem troca após commit do corpo**: quando a entrega ao cliente começa, não troca de modelo no meio da resposta. Só falhas pré-commit podem fazer relay.

As classes são granulares: credencial/cota pode tentar próxima chave no mesmo binding; sobrecarga, erro transitório e timeout avançam para o próximo candidato; erro de protocolo, cliente permanente e pós-commit não fazem relay aleatório. É a mesma taxonomia 401/429/5xx/400 aplicada a candidatos congelados e credenciais.

### 8. Fronteiras de troca: não gastar a economia com perda de cache

O HiRoute só troca de modelo em fronteiras claras:

- Chamadas contínuas de ferramenta dentro de um turno reaproveitam a decisão congelada;
- Nova mensagem do usuário decide de novo;
- Compactação/reconstrução de contexto pode decidir de novo conforme a continuidade;
- Se o modelo anterior continua disponível no grupo recém-escolhido, é preferido para reutilizar contexto e Prompt Cache.

A análise oficial de cache concretiza: a troca erra o cache uma vez e depois volta a acertar. Em uma tarefa de código com 40 requisições, 35 reutilizaram a decisão existente. Trocar para um modelo mais barato costuma compensar mesmo reprocessando uma vez o prefixo; trocar para cima é pagar por capacidade. Não persiga o ótimo por passo trocando entre chamadas de ferramenta.

### 9. Confiança, observação e experimentos públicos

**Trust** só muda o roteamento, nunca permissões do agente, aprovação de ferramentas ou sandbox. Os presets em [`contracts/routing/trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json):

| Preset | limiar de simple probability |
|---|---:|
| Trial | 0.9 |
| Familiar (padrão) | 0.8 |
| Trusted | 0.65 |
| Hands-off | 0.5 |

A documentação também lista `Entrusted = 0` e aceita valores exatos; a proteção por baixa pontuação continua valendo. O piso padrão de competência é 0.5 e os limiares são guardados em milésimos inteiros (0–1000) para evitar deriva de ponto flutuante.

A observação separa "por que este grupo foi escolhido" em fatos verificáveis: categoria, probabilidade simples, limiar daquele momento, grupo escolhido, motivo, modelo/candidato real e posição, e avaliação posterior com cobertura/completude. Relatórios de desempenho agregam scores, fatia de Regular e custo estimado; com evidência suficiente sugerem subir ou descer confiança e permitem replay nos últimos 7 dias da versão ativa. **Planos publicados, revisões de conexão e rubricas são congelados; rascunhos ou scores posteriores não reescrevem explicações passadas.**

O experimento público comparou três perguntas contra seleção direta da política completa: engenharia Jev 1.14 de 67.31% para 96.15%, OpenAI Decisions de 50.00% para 91.35%; matemática Jev de 54.86% para 100%, OpenAI Decisions de 65.97% para 88.89%. Cuidado com o escopo: é um **subconjunto revisado depois** que mede aderência à política declarada, não conclusão de tarefa nem economia real; chamadas Jev/OpenAI não foram no mesmo dia e OpenAI usou adaptador de pesquisa, não a conexão integrada.

### 10. Mapa de leitura do código

| Arquivo | O que ler |
|---|---|
| [`docs/code-map/decision-foundation.md`](https://github.com/higress-group/HiRoute/blob/main/docs/code-map/decision-foundation.md) | Mapa oficial de decisão, roteamento e observação |
| [`apps/website/content/guides/model-routing.en.md`](https://github.com/higress-group/HiRoute/blob/main/apps/website/content/guides/model-routing.en.md) | Comportamento, limites de cliente, proteção e relay |
| [`group_policy.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy.rs) / [`group_policy_tests.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/core_runtime/classification/group_policy_tests.rs) | Seleção, fronteiras, proteção e testes |
| [`planner.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planner.rs) / [`ranking.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/ranking.rs) | Plano determinístico, ordem interna, ContextHold |
| [`complexity.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/planning/complexity.rs) | Heurística local pura e limiar 3 |
| [`selection.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/runtime/driver/selection.rs) / [`attempt_outcome/mod.rs`](https://github.com/higress-group/HiRoute/blob/main/crates/gateway/src/attempt_outcome/mod.rs) | Cursor de candidatos, classificação, relay pré-commit |
| [`trust-levels.v1.json`](https://github.com/higress-group/HiRoute/blob/main/contracts/routing/trust-levels.v1.json) | Presets de confiança |
| [`news/2026-10-04-astra-qwen.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-04-astra-qwen.en.md) / [`2026-10-14-routing-cache-cost.en.md`](https://github.com/higress-group/HiRoute/blob/main/news/2026-10-14-routing-cache-cost.en.md) | Caso de custo e análise de cache |

### 11. Quando não usar

- **Tarefas curtas com 1–2 chamadas por turno**: pouco ganho e a perda de cache não se amortiza; modelo fixo é mais simples.
- **Modelo de decisão pouco confiável**: errar simples/complexo pode economizar onde não deve ou escalar sem necessidade; avalie offline nas suas tarefas.
- **Confundir heurística com avaliação de qualidade**: regras só olham se o texto *parece* complexo; não geram proteção nem relatório de confiança.
- **Um só provedor, só failover de canais**: prioridade, peso e pool de chaves do gateway clássico bastam.
- **Permissões/auditoria rígidas**: Trust não altera permissões, aprovações ou sandbox; isso fica no agente e nas ferramentas.

### 12. Laboratório: reproduzir a política de grupos e o algoritmo puro

[`labs/model-routing/`](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) não precisa de API de modelos:

```bash
node labs/model-routing/test.mjs
```

Implementa `decideGroup` (limiares, proteção, relevância, indisponível), `heuristicDecision` (termos locais + features estruturais + limiar 3 + fallback de continuação), `groupOrder` (relay Regular→Primary, sem descer Primary) e `nextRelayStep` (só pré-commit; credencial/cota tenta próxima chave primeiro). Os testes repetem as fronteiras de `group_policy_tests.rs`: 0.8/0.5, 0.799/0.499, limiar 0, parcial/outra categoria/revisão antiga, relevância `< 0.5` e indisponível, grupo único e heurística pura.

1. Rode os testes e compare `policy.mjs` com `group_policy.rs` e `complexity.rs`.
2. Adicione presets `Trial / Familiar / Trusted / Hands-off` a `decideGroup` com testes de fronteira.
3. Torne `heuristicDecision` configurável e teste que mudar regras muda scores sem reescrever histórico.
4. Estenda `nextRelayStep` para um laço de candidatos com reason ledger e simule Regular esgotado → Primary.

## Para pensar

1. Dois provedores do mesmo modelo, mesma prioridade e peso 3:1, o que significa?
2. Por que usar sessão pegajosa em multiturno? Se a chave fixada morrer, o que o cliente deve receber?

::: details Uma camada a mais: a fronteira entre roteamento e pool

O roteamento escolhe o canal; o pool escolhe a chave e gerencia seu estado. Separar organiza o código. A afinidade precisa de expiração: TTL, apagar em falha e invalidar na troca de modelo. Saúde não pode ser só TCP; envie uma requisição mínima real, lembrando que probes também custam. Guardo a decisão de rota no log ou investigar depois será doloroso.
:::
