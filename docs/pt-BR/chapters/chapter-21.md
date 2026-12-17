---
title: "Capítulo 21: Escolher um gateway — construir, comprar ou estender"
seoTitle: "Escolha de gateway de IA: desenvolver, comprar ou adaptar?"
description: "Compare prazo, equipe, custo e necessidade de personalização. Use uma tabela de pesos para testar as prioridades da decisão."
---

# Capítulo 21: Escolher um gateway — construir, comprar ou estender

A reunião típica termina assim: o time de plataforma recomenda auto-hospedar, operações recomenda SaaS e o chefe pergunta “por que não chamam com a chave?”. Todos têm razão, mas falam de perguntas diferentes.

Antes de comparar produtos, transforme requisitos em perguntas:

- Quais provedores e protocolos (Chat/Responses/Claude/Gemini/Realtime)?
- Volume, pico de concorrência e duração do stream?
- Precisa de pool de chaves, multi-chave ou contas de assinatura? Entende o risco legal?
- Multi-inquilino, cobrança, pagamentos, planos?
- Os dados podem sair? Retenção de logs e auditoria?
- Stack do time e experiência em Kubernetes/operação?
- Gateway MCP/agentes, SSO/SCIM?

<DemoFrame src="/demos/selection-scorecard.html" title="Demo interativa · Capítulo 21" height="620px" />

## O custo de cada caminho

| Opção | Inicial | Longo prazo | Riscos |
|---|---|---|---|
| OSS auto-hospedado | Servidores + dev + ops | Principalmente pessoas; personalização profunda | Você carrega segurança, upgrades, incidentes |
| Compra/enterprise | Licença + integração | Suporte e SLA, recursos completos | Lock-in, custo alto |
| SaaS gerenciado | Mínimo para começar | Por uso, possíveis acréscimos | Residência de dados, dependência |
| Estender gateway API | Desenvolvimento de plugins | Reaproveita skills | Recursos AI podem ser inferiores |

O TCO inclui quem levanta de madrugada, não só servidores.

## Licenças são restrição dura

| Licença | O que assume | Exemplos |
|---|---|---|
| MIT | Manter aviso, uso comercial fechado | LiteLLM core, One API |
| Apache-2.0 | Avisos, patente, fechado permitido | Bifrost, APISIX, Rainway |
| LGPL-3.0 | Alterações na biblioteca devem ser publicadas (avalie linkagem) | Sub2API |
| AGPLv3 | Serviço em rede modificado publica código; veja termos extras | New API |

Se a empresa proíbe AGPLv3, licença comercial ou outro projeto. Traga o jurídico para a seleção.

## O mesmo exame para todos

A aceitação real se resume em: **a requisição passa, a falha é sobrevivida.** Verifique provedores/protocolos, roteamento, limites/cobrança, segurança, identidade, observabilidade, extensão e operação. Passe o mesmo conjunto de requisições e falhas (429, timeout, corte) em cada candidato. O resultado vale mais que slide.

## Se já tem gateways de API

Com Kong, APISIX ou Higress, colocar tráfego AI como plugins é natural. Comece por entrada e auth; se ficar fraco em cobrança por token, streaming ou pools, avalie um dedicado depois.

## Erros comuns

Escolher por estrelas sem ver licença/manutenção; julgar capacidade com mocks; descobrir buffering em produção; time pequeno construir multi-inquilino+pagamentos+pool logo de cara; usar pool para burlar controles do provedor.

## Para pensar

1. Quais são suas três dimensões de avaliação mais importantes e por quê?
2. Se AGPLv3 for proibido, como muda a lista?
3. Escreva um questionário de 10 perguntas para fornecedores.

::: details Uma camada a mais: um teste de seleção confiável

Prepare um roteiro: mesma requisição em quatro protocolos, streaming e não streaming; injete 429, timeout, corte e saldo insuficiente; observe logs, cobrança, retry e alertas. Pontue cada candidato com o mesmo roteiro e registre versão, deploy, licença e p99 medido. “Alto desempenho” em slide não conta; o resultado sim.
:::
