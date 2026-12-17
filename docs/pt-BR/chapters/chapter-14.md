---
title: "Capítulo 14: MCP e gateways de agentes"
seoTitle: "MCP e agentes: permissões para executar ferramentas"
description: "Quem autoriza uma ação proposta pelo modelo? Acompanhe a verificação de permissões e o registro da decisão."
---

# Capítulo 14: MCP e gateways de agentes

Antes o modelo só “falava”. Agora “faz”: consulta bancos, envia e-mails, cria tickets, executa comandos.

Com a capacidade sobe o risco. Uma mensagem no chat pode levar o modelo a chamar uma ferramenta de exclusão; uma instrução escondida numa página pode vazar dados internos. O gateway precisa governar não só o que o modelo diz, mas o que ele pode tocar.

<DemoFrame src="/demos/mcp-tools.html" title="Demo interativa · Capítulo 14" height="620px" />

## O que é MCP

MCP (Model Context Protocol) é um protocolo comum para clientes de modelo se conectarem a servidores que expõem ferramentas, recursos e prompts. Os transportes usuais são stdio e HTTP.

Um gateway MCP fica entre cliente e servidor e cuida de registro, autenticação, permissões por ferramenta, limites, auditoria e tradução de protocolo.

## Permissões até “qual chave pode chamar qual ferramenta”

Verificar “este usuário pode chamar o modelo” não basta. Um token somente leitura não deve conseguir apagar o banco:

```json
{
  "token": "sk-tenant-a-readonly",
  "allowed_tools": ["docs.search", "docs.read"],
  "denied_tools": ["db.delete", "mail.send"],
  "require_approval": ["db.write"]
}
```

Controle ao menos por tenant, papel e chave. Para escrita, pagamento e mensagens adicione aprovação humana.

## O que um gateway de agentes adiciona

O agente precisa de identidade própria, não da conta de um funcionário; cadeia de delegação rastreável (“qual usuário pediu qual agente chamar qual ferramenta”); aprovação para ferramentas perigosas; autenticação, auditoria e limites em tráfego A2A; e orçamento por agente ou tarefa.

Quatro camadas: gateway LLM (modelo, rota, tokens, cobrança, cache), gateway MCP (registro, permissões, chamadas), gateway de agentes (identidade, A2A, aprovação, auditoria) e gateway API (HTTP comum). As fronteiras se misturam; Bifrost, LiteLLM, AISIX e Portkey já trazem MCP.

## Esboço de proxy mínimo

```text
Cliente → Gateway /mcp
  ├─ validar token → mapear tenant
  ├─ checar allowed_tools
  ├─ repassar ao MCP Server
  └─ registrar tool_name, hash de args, status, latência
```

stdio serve para local; HTTP para compartilhar remotamente. Trate session ID, reconexão e timeout. Listas de ferramentas costumam ser injetadas no prompt, então você pode cortar as que este tenant não deve ver.

## Para pensar

1. Por que “poder chamar um modelo” não implica “poder chamar todas as ferramentas”?
2. Projete um fluxo de aprovação para ferramenta perigosa: quais campos mínimos registrar?

::: details Uma camada a mais: relação com o gateway de modelos

Respostas de ferramentas podem ser enormes; limite tamanho e campos sensíveis. Chamadas multi-etapa devem formar um trace completo ligado à requisição pai e ao orçamento. Um upgrade de MCP pode mudar o schema; validar e cachear compatibilidade evita quedas.
:::
