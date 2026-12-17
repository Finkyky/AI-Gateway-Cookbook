---
title: "Capítulo 26: Conformidade, direito e ética"
seoTitle: "Permissões de uso de modelos e tratamento de dados"
description: "Liste os termos, as permissões e os fluxos de dados a verificar antes de integrar um modelo ou prestar um serviço a terceiros."
---

# Capítulo 26: Conformidade, direito e ética

Um livro técnico que termina sem falar de conformidade está incompleto.

Um gateway potente ajuda a gerenciar várias API keys próprias; também pode ser usado para compartilhar contas, revender cota e burlar controles do provedor. A tecnologia não escolhe lado, mas quem escreve e quem constrói precisa conhecer a linha.

<DemoFrame src="/demos/compliance-check.html" title="Demo interativa · Capítulo 26" height="620px" />

## De onde vêm as credenciais

Fontes legítimas são poucas: API keys e assinaturas registradas e pagas por você ou sua organização; revenda, agência ou acordo empresarial permitidos explicitamente; canais autorizados.

Não são legítimas: contas compartilhadas, credenciais roubadas, cadastro em massa saltando verificação ou identidades falsas para cota grátis. Não é moralismo: bloqueio, investigação e quebra de contrato são seus.

## Leia os termos do provedor

Muitos proíbem revender assinatura ou cota a terceiros, vários usuários compartilhando uma conta ou burlando limites, e acesso automático que fura restrições geográficas ou controles. O README do Sub2API avisa que o uso pode violar termos da Anthropic e de outros, com risco do usuário, e que não autorizou operação comercial. Ao usá-lo para ensinar agendamento, inclua esse aviso.

## Serviços públicos de IA generativa

As regras variam por região: registro ou licença, moderação e tratamento de conteúdo ilegal, verificação de identidade, retenção/localização de logs, limites de transferência internacional, registro/avaliação de modelos. Passe pelo jurídico antes de lançar.

## Proteção de dados

Na UE, GDPR: base legal, minimização, direito de exclusão, mecanismos de transferência, direitos do titular. Na China, PIPL: aviso e consentimento, mínimo necessário, regras de transferência, avaliação de impacto. No gateway: mascarar logs, definir retenção, atender exclusão, isolar tenants, criptografar trânsito e repouso, assinar DPA com provedores.

## Segurança de conteúdo e menores

Moderação de entrada/saída, detecção de texto/imagem proibidos, fluxo de denúncia e tratamento. Produtos com menores precisam de limite de idade, classificação e controle dos responsáveis. Guardrails reduzem risco, não cobrem tudo; alto risco exige revisão humana.

## Linhas vermelhas do pool

| Aceitável | Arriscado / possível violação |
|---|---|
| Várias API keys próprias com redundância e balanceamento | Compartilhar ou roubar contas e credenciais alheias |
| Revenda/distribuição autorizada oficialmente | Evadir controles de risco, geobloqueio ou verificação |
| Assinatura para API conforme e autorizada | Revenda/compartilhamento não declarado que viola ToS |
| Operação com auditoria, limites e antifraude | Usar pools para fraude, arbitragem ou ataques |

## Lista antes do lançamento

- [ ] Cada chave/conta tem registro de autorização
- [ ] Termos do provedor lidos e cumpridos
- [ ] Registro/licença/verificação feitos se aplicável
- [ ] Política de privacidade, termos, reembolso e faturamento
- [ ] Moderação, denúncia e tratamento
- [ ] Mascaramento de logs, retenção, avaliação internacional
- [ ] Sem credenciais compartilhadas nem evasão no pool
- [ ] Revisão jurídica ou de conformidade registrada

## Para pensar

1. Quais três obrigações podem valer para um serviço público de IA generativa na sua região?
2. Se a empresa quer “compartilhar” assinaturas, o que você pergunta em técnica e jurídico?

::: details Uma camada a mais: cláusulas que passam batido

Em contratos com clientes: se os dados treinam modelos, por quanto tempo guardam logs, quem responde pelo incidente e o que o SLA compensa. Com provedores: se cobre revenda ou multi-inquilino, se permite subcontas e se permite transferência. Ninguém lê em calma; cada cláusula pode salvar ou afundar.
:::
