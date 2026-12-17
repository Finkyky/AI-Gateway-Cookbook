---
title: "Capítulo 17: Do brinquedo ao produto — Endurecimento para produção"
seoTitle: "Checklist para colocar um gateway de IA em produção"
description: "Depois da primeira chamada, revise permissões, cobrança, monitoramento e recuperação antes de liberar o serviço."
---

# Capítulo 17: Do brinquedo ao produto — Endurecimento para produção

O gateway mínimo do capítulo 16 serve bem para você. Um amigo testa por um dia e pergunta:

“Por que não vejo o uso da minha chave?”, “por que não avisou ao passar da cota?”, “como sei se um canal caiu?”, “dá para dar uma chave diferente para cada colega?”, “tem console para não editar código?”.

Todas são naturais. Um protótipo resolve “repassar”; um produto resolve “compartilhar com segurança, cobrar e não te acordar às 3”. Não reescreva tudo: preencha módulos.

<DemoFrame src="/demos/production-checklist.html" title="Demo interativa · Capítulo 17" height="620px" />

## Usuários e tokens

Troque `CLIENT_KEY` por tokens no banco (capítulo 6): usuário, grupo, expiração, cota, modelos permitidos, IP. Primeiro o laço mínimo: criar usuário → criar token → chamar → registrar uso. Mostre o texto uma vez e guarde hash; desativar deve limpar o cache.

## Pool de chaves e saúde

Passe de um canal para tabela de canais + tabela de chaves. Dê a cada chave `active/cooling/disabled` e grave a classificação de falhas. Comece com round robin ou pesos; adicione saúde, prioridade e sessão pegajosa quando houver tráfego e métricas. Teste só chaves que precisem recuperar; probes custam dinheiro.

## Não deixe a cobrança para o fim

Reserve antes, liquide e reembolse depois. Comece com ratios fixos de modelo, grupo e cache. Guarde snapshot de preço e detalhe de tokens por linha para responder reclamações.

## Console e hot reload

O primeiro console deve ser útil, não bonito: CRUD de canais, teste de canal, gestão de tokens, uso. Config leva versão; os nós consultam ou recebem aviso por Redis. Se a validação falhar, mantenha a config velha. Exportar chaves ou mudar multiplicadores globais exige confirmação e auditoria.

## Logs, auditoria e alertas

Logs de requisição assíncronos em lotes e campos sensíveis mascarados. Ações de admin vão para auditoria. Pelo menos quatro alertas: taxa de erro, falha upstream, saldo/orçamento anômalo e Redis fora. Cada alerta deve apontar uma ação.

## Plugins

Quando um cliente pede cobrança ou reescrita própria, não lance versão a cada mudança. Use plugins JS ou motor de regras (New API tem plugins de tarefa JS; VoAPI motor ES5/ES6). Limite timeout, memória e rede; valide versão e assinatura. O que o plugin faz deve aparecer em logs e cobrança.

## Vários nós

Compartilhe DB e Redis; mesmo `SESSION_SECRET` e chaves de criptografia. Plano de dados sem estado, sessão pegajosa no Redis. Prepare deploy rodado e reinício gracioso.

## Roteiro sem glamour

| Etapa | Objetivo | Essencial |
|---|---|---|
| MVP | Validar com um time | Streaming, token cliente, um upstream |
| Beta interna | Uso compartilhado pequeno | Canais, mapeamento de modelos, limites, logs |
| Beta pública | Seguro para externos | Multiusuário, cobrança, orçamento, pool, console |
| Produção | Operação estável | HA, alertas, auditoria, backup, carga, conformidade |

## Para pensar

1. Quais três módulos faltam entre seu protótipo e uma beta pública?
2. Se um plugin der timeout ou crashar, como isolá-lo?
3. Após hot reload em vários nós, como confirmar que todos concordam?

::: details Uma camada a mais: armadilhas de plugin e hot reload

O hot reload precisa de validação de schema e comparação de versão; o pior é metade novo e metade velho. Rode plugins em processo separado ou sandbox com limites de CPU, memória e saída de rede, e registre a execução no log. Plugins assíncronos precisam de retry, idempotência e consulta de estado; não dispare e esqueça.
:::
