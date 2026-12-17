---
title: "Capítulo 23: Console de operação e sistema de usuários"
seoTitle: "Painel de operações: usuários, pedidos e saldo"
description: "Acompanhe a abertura de uma conta e o crédito de um pagamento. Compare o estado do pedido com o saldo ao repetir uma notificação."
---

# Capítulo 23: Console de operação e sistema de usuários

Para o usuário, o console é só algumas coisas: cadastrar, obter token, recarregar, ver consumo e pedir ajuda. Se isso não flui, a melhor tecnologia não retém ninguém.

<DemoFrame src="/demos/ops-console.html" title="Demo interativa · Capítulo 23" height="620px" />

## Do cadastro ao login

Email/usuário com código ou senha. OAuth de terceiros conforme público: GitHub, Gitee, Feishu, WeChat. O console de admin deveria ter OIDC/OAuth e 2FA/Passkey. O login precisa de limite de tentativas, captcha/Turnstile, expiração de sessão e auditoria; credential stuffing em admin não é raro.

## Autosserviço de tokens

O usuário cria, nomeia, vê o prefixo, define expiração e restringe modelos. O texto aparece uma vez; desativar e rotacionar com um clique. O token fica preso a um grupo que define modelos, canais e tarifa.

## Códigos de resgate, planos e assinaturas

Resgate para campanhas e distribuição: valor/multiplicador, expiração, usos; o bug clássico é resgate duplo. Um plano é cota periódica (tokens ou dinheiro por mês) que renova ou rebaixa. A assinatura adiciona renovação automática, pausa e upgrade.

Registre cada resgate, plano e assinatura; suporte e finanças vão pedir.

## Pagamentos, moedas e faturas

Canais comuns: EasyPay, Alipay, WeChat, Stripe (Sub2API integrado). Com moeda própria, guarde snapshots de câmbio ou vai discutir na conciliação. Estado do pedido: `pending → paid → credited / refunded / closed`; callback com verificação de assinatura e idempotência. Faturas e impostos conforme lei local.

## Check-in, convites, níveis e pontos

Aumentam retenção, mas recompensas devem ser idempotentes. Defina e audite a conversão de pontos em valor real. Proteja convites com detecção de dispositivo/IP/comportamento. Não crie arbitragem junto a pools de chaves.

## Tickets, notificações e avisos

Ticket: usuário envia → admin responde → estado (aberto/em andamento/resolvido). Notificações no app, email ou webhook para saldo baixo, chave inválida ou plano vencendo. Avisos para manutenção, troca de modelo e preços, com agendamento.

## O que olhar na operação

Novos/ativos, retenção, conversão de recarga, ARPU; ranking de modelos e custo por canal; taxa de falha; detecção de anomalias (consumo repentino, várias contas por IP, falhas de pagamento). Exporte relatórios para conciliar com finanças.

## Conformidade à vista

Termos e privacidade; aviso dos termos do provedor (risco de assinaturas/pools); registro/verificação conforme região; política de reembolso e faturamento; moderação e canal de denúncias; retenção e exclusão de logs. Melhor na UI do que escondido na página 80.

## Para pensar

1. Projete uma tabela de pedidos com idempotência de callback e reembolso.
2. Quais vulnerabilidades são típicas em códigos de resgate?
3. Quais três métricas refletem melhor a saúde do negócio?

::: details Uma camada a mais: idempotência do callback de pagamento

O provedor reenvia callbacks e a rede falha. Use o número do pedido como chave única; o estado só vai de pending para paid; callback duplicado devolve sucesso sem somar saldo de novo. Creditar e escrever o livro ficam na mesma transação ou num outbox. O reembolso tem estado e livro próprios; não edite o saldo direto.
:::
