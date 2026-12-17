---
title: "Capítulo 25: Manual de solução de problemas"
seoTitle: "Diagnóstico de erros 429, demora e falhas no streaming"
description: "Comece pelo sintoma e reduza a lista de causas com os logs da requisição, o estado do provedor e as configurações do proxy."
---

# Capítulo 25: Manual de solução de problemas

Às três da manhã o alerta dispara. Muita gente reinicia primeiro, mas reiniciar apaga a cena e o mesmo erro volta em meia hora.

Existe uma ordem chata e confiável: pegue o `request_id` e veja o log (quem, modelo, canal, status). Veja em que etapa parou. Decida se é cliente, gateway, upstream ou configuração. Reproduza com um curl mínimo e compare com um token ou canal saudável.

<DemoFrame src="/demos/troubleshooter.html" title="Demo interativa · Capítulo 25" height="620px" />

## 401 e 403: culpa de quem?

| Sintoma | Causa provável | Ação |
|---|---|---|
| 401 token cliente inválido | Erro de digitação, revogado, expirado | Verifique prefixo, hash, status, expiração |
| 403 modelo não permitido | Allowlist ou permissão do grupo | Veja `allowed_models` e abilities |
| 403 IP não permite | Allowlist ou proxy perdeu o IP real | Veja trusted proxies e `X-Forwarded-For` |
| Upstream 401 e cliente recebe 401 | Status upstream repassado | Credencial upstream inválida → 502 e desativar chave |

## 429: identifique o limite

RPM/TPM do token, cota do usuário, limite global ou 429 upstream? Leia cabeçalhos e `Retry-After`. Se contadores diferem entre nós, veja escopo das chaves Redis, contadores locais e relógio. Em 429 upstream, veja se a chave esfriou e se há tráfego vazando.

## Timeouts, cortes e SSE incompleto

Quase sempre proxy e timeout: `proxy_buffering` desligado? timeout curto? o gateway espera o stream inteiro? Veja se o upstream corta no meio: um HTTP 200 pode trazer erro no stream. O upstream é cancelado ao desconectar e o slot é liberado? Cruze Nginx, log do stream e request id upstream.

## 5xx e queda do provedor

Diferencie retentativas esgotadas de Base URL errada. Veja se o canal degradou ou uma chave boa foi desativada por engano. Mitigue trocando para reserva, baixando peso ou desativando o canal. Depois revise orçamento de retry e saúde.

## Cobrança que não bate

Revise o detalhe de tokens (entrada, saída, cache, raciocínio, marca de estimado). Veja atualização de preço e hora de vigência. Procure reservas/reembolsos duplicados e colisão de idempotência. Alinhe com o provedor: janela, impostos, requisições que o provedor não cobra e o gateway cobra.

## Estranhezas do pool

Pool inteiro fora: todas as chaves resfriando/desativadas ou sem cota? Chave bloqueada: veja 401/403 e se um IP de saída compartilhado arrastou todas. Sessão pegajosa presa a chave quebrada: apague afinidade e tente de novo. Probe OK mas requisição falha: veja se o upstream devolve um 200 falso ao probe.

## Logs e monitoramento não batem

Redis e DB com cotas diferentes normalmente é contador local não compartilhado. Logs faltando: fila assíncrona travada, disco cheio, falha no ClickHouse. Prometheus lento: cardinalidade de labels. Config diferente entre nós: versão de hot reload e `SESSION_SECRET`.

## Modelo de ticket

```text
[Sintoma] usuário/hora/endpoint/modelo/request_id
[Impacto] usuário/tenant/global; reproduzível?
[Checado] logs de requisição, métricas, status upstream, redis/db
[Diagnóstico inicial] cliente / auth / limite / rota / pool / upstream / cobrança
[Mitigação] trocar canal, desativar chave, rollback, subir limite temporário
[Acompanhamento] causa raiz, fix, testes de regressão
```

## Para pensar

1. Se disserem “está lento”, quais cinco lugares você olha em ordem?
2. Se o upstream retornar 401, que status o gateway deve devolver ao cliente?

::: details Uma camada a mais: deixar a próxima investigação rápida

Coloque um `request_id` que viaje do log de entrada a rota, cabeçalhos upstream e liquidação. Classifique erros; não chame tudo de internal error. Registre mudanças de estado (chave resfriando, canal degradado, cota congelada) como eventos. Transforme o modelo em entrada de busca de logs. Ferramentas cômodas = menos madrugadas.
:::
