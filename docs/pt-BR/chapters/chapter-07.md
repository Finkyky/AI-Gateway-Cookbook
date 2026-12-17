---
title: "Capítulo 7: Limites de taxa, cotas e orçamentos"
seoTitle: "Limites de API: RPM, TPM e orçamento"
description: "Por que a API devolve 429 se ainda há requisições disponíveis? Compare os limites de chamadas, tokens por minuto e gastos."
---

# Capítulo 7: Limites de taxa, cotas e orçamentos

Duas da manhã, o alerta te acorda. Alguém enviou em testes uma requisição com 100 mil tokens de contexto e saída máxima. Em menos de um minuto, a cota de uma chave quase acabou.

Se seu único limite é “60 requisições por minuto”, essa requisição passou tranquila: contou como uma. O problema é que o custo do modelo é por token, e contar requisições não segura isso.

Por isso um gateway precisa olhar vários eixos ao mesmo tempo: RPM, RPS, TPM, concorrência, cota diária/mensal e teto de dinheiro (orçamento). Também limites por canal e por chave para não derrubar uma conta upstream.

<DemoFrame src="/demos/rate-limit.html" title="Demo interativa · Capítulo 7" height="620px" />

## Algoritmos: escolha o que encaixa

Janela fixa é o mais simples, mas na borda pode deixar passar o dobro. Janela deslizante é mais precisa e gasta mais memória. Token bucket permite rajadas com taxa média controlada. Leaky bucket protege downstreams lentos. Semáforo de concorrência limita chamadas em voo, essencial para streaming longo. Conta de cota desconta tokens ou dinheiro acumulados.

Não cace o algoritmo mais suave logo de início. Com pouco tráfego e um nó, janela fixa ou deslizante basta. O que importa de verdade é compartilhar contadores entre nós.

## Vários nós precisam ser atômicos

Se cada instância conta em memória, o limite real é multiplicado por N. Normalmente usa-se Redis com Lua:

```lua
local current = redis.call('INCR', KEYS[1])
if current == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
if current > tonumber(ARGV[1]) then return 0 end
return 1
```

Chaves com escopo de tenant, token, canal e modelo. Decida antes se falha no Redis deixa passar (fail-open) ou rejeita (fail-closed). TPM normalmente estima antes e liquida com o uso real no fim.

## Cota e orçamento são livros diferentes

Cota conta tokens ou requisições; orçamento conta dinheiro. Misturar confunde. Há níveis de saldo do usuário, teto por token, plano de grupo, limites por modelo e teto diário/mensal do administrador.

O desconto ideal é em dois passos: verificar e reservar antes, liquidar com uso real no fim e reembolsar em falha. Com requisições concorrentes, a reserva precisa ser atômica ou o saldo fica negativo.

## Devolva um erro claro ao estourar

Devolva `429 Too Many Requests` com `Retry-After` ou `X-RateLimit-*`. Não junte “rápido demais”, “cota esgotada”, “concorrência cheia” e “saldo insuficiente” num só erro; o cliente precisa saber se espera, recarrega ou desiste.

## Para pensar

1. Se a média é 20 mil tokens de entrada com RPM=60 e TPM=100k, qual dispara primeiro?
2. Se o Redis falhar, fail-open ou fail-closed? Justifique com um negócio concreto.

::: details Uma camada a mais: slots de concorrência e streaming

O slot é adquirido no início e liberado ao fechar ou cancelar o stream; adicione coleta por timeout para não vazar slots se o processo morrer. WebSocket conta por sessão e é limpo ao desconectar ou vencer heartbeat. A reserva é calculada com “máx. tokens de saída × preço + entrada” e ajustada na liquidação. Outro erro comum: juntar limite de taxa (429) com saldo insuficiente (402/403); depurar isso é sofrível.
:::

## Laboratório: faça o limitador realmente recusar

O código está em labs/rate-limit. Rode a versão Node e depois a de Redis Lua; faça a janela deslizante devolver a cota restante ou adicione Retry-After ao token bucket.

~~~bash
node labs/rate-limit/test.mjs
~~~

Dica: teste isolamento com duas chaves e decida se falha do Redis deve ser fail-open ou fail-closed.

Código:[labs/rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit)
