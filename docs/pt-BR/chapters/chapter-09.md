---
title: "Capítulo 9: Dentro do pool de chaves"
seoTitle: "Pool de chaves de API: distribuição e disponibilidade"
description: "Compare rodízio e sorteio ponderado no mesmo canal e veja como a disponibilidade das chaves afeta a próxima chamada."
---

# Capítulo 9: Dentro do pool de chaves

“Pool de chaves” soa a jargão. Desmontado é simples: você tem várias chaves ou contas upstream e não ganha quem chega primeiro; é preciso distribuí-las por regras e trocar para a próxima quando algo quebra.

Pense numa manhã normal. Você tem três chaves: a primeira bateu no limite ontem à noite, a segunda ainda tem cota e a terceira foi recarregada e precisa de verificação. Dez pessoas chamam o modelo ao mesmo tempo. O gateway escolhe uma utilizável em milissegundos e não pode entregar a que está em resfriamento.

A demo é uma miniatura: alterne entre round robin, ponderado e menos usada, e ligue “a primeira chave retorna 429”.

<DemoFrame src="/demos/key-pool.html" title="Demo: escalonador de pool de chaves" height="680px" />

## Conceitos

| Conceito | O que é |
|---|---|
| Channel | Uma configuração upstream: tipo de provedor, URL, modelos, grupo, prioridade |
| Key | Credencial: API key, conta OAuth ou assinatura |
| Key Pool | Várias API keys sob um canal |
| Account Pool | Mais amplo: contas, cota, sessões, cookies/OAuth tokens |
| Ability | Mapeamento `(grupo, modelo)` → canal |

## Por que agrupar

Uma única chave tem limites de RPM, TPM e concorrência e não aguenta um time. Chaves expiram, são bloqueadas ou ficam sem cota. Cada conta tem preço, região e permissões diferentes. Sem gerenciar estado, você troca na mão depois do incidente.

## Tabelas

Três tabelas centrais: `channels` (configuração, prioridade, peso), `channel_keys` (chave cifrada, impressão, estado active/cooling/disabled, `cooldown_until`, falhas) e `abilities` (`(grupo, modelo, canal)` com habilitado, prioridade e peso). O canal vem de abilities; a chave de channel_keys. A chave cifrada fica em `key_cipher`; a UI vê só a impressão.

## Como escolher a chave

Round robin é justo: um índice dá a volta. Aleatório serve para chaves homogêneas. Ponderado encaixa quando a capacidade varia. Menos usada escolhe a de menor consumo. Em produção usa-se uma pontuação de saúde com taxa de falha, latência e cota restante, mais camadas de prioridade principal/reserva.

Mais importante que o algoritmo é o **filtro**: fora chaves inativas, em resfriamento, sem cota ou com concorrência cheia.

## Limites de cada chave

RPM/TPM, concorrência e requisições em voo. Slots de concorrência ficam no Redis com expiração para um processo morto liberar sozinho:

```lua
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
if n > tonumber(ARGV[1]) then redis.call('DECR', KEYS[1]); return 0 end
return 1
```

Ao terminar, libere; a liberação deve ser idempotente.

## A vida de uma chave

Importar → cifrar → testar conexão → active. 429/timeout → cooling; 401/403 ou falhas repetidas → disabled; probe com sucesso → active. Resfriamento usa `Retry-After` do upstream ou backoff exponencial. 400/422 são problemas da requisição, não mudam o estado. A volta é em meio-aberto com pouco tráfego.

## Sessões pegajosas

Conversa multiturno, ferramentas e prompt caching perdem cache e contexto se a chave mudar. Use `session_id` ou ID do usuário como afinidade no Redis com TTL. Se a chave fixada falhar, apague a afinidade, escolha outra e peça retry ao cliente. Nunca prenda a sessão do tenant A à chave do B.

## Três implementações

New API: índice Ability, prioridade/peso, round robin/aleatório de chaves, afinidade, retry e desativação automática. Sub2API: pool de contas OAuth/API key, sessão pegajosa, slots por usuário/conta, classificação 401/403/429 e testes de conta. Rainway AI Gateway: configuração do plano de controle para BFE/EPP, roteamento ponderado multicluster, preço/RMB quota e fallback.

## Limite legal

Rotacionar chaves próprias ou distribuir por canais autorizados pode ser legítimo. Pools com contas de assinatura compartilhadas/revendidas, credenciais roubadas ou para burlar controles do provedor podem violar termos ou leis. O README do Sub2API avisa. Um livro técnico deve marcar essa linha.

## Para pensar

1. Desenhe a máquina de estados de `channel_keys` e adicione um estado de teste meio-aberto.
2. Se a chave fixada retornar 429, o que o cliente recebe e o que o servidor apaga?
3. Round robin basta com três chaves? Quando precisa de pesos ou saúde?

::: details Uma camada a mais: pseudocódigo do escalonador

`pick(channel, request)` filtra chaves `active` com RPM/TPM/concorrência OK; se vazio, None. Se houver afinidade válida, usa; senão aplica estratégia (RR/ponderado/menos em voo/saúde), adquire o slot e devolve. Cada falha grava a classificação de erro no estado de chave/canal. Não deixe a limpeza para a camada de negócio.
:::

## Laboratório: um pool com resfriamento e desativação

O código está em labs/key-pool. Rode os testes, adicione prioridade (primeiro a camada mais alta, depois peso dentro dela) e sondagem semiaberta; termine com um caso em que as três chaves retornam 429.

~~~bash
node labs/key-pool/test.mjs
~~~

Dica: o valor do scheduler está na classificação de erros; um 400/422 não deve resfriar a chave.

Código:[labs/key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool)
