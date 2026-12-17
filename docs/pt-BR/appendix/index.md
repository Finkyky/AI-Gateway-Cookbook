---
title: Apêndices
description: Glossário, cheat sheets de protocolo/erros, modelos de configuração, lista de projetos e guia de estudo.
---

# Apêndices

## Apêndice A Glossário

| Termo | Explicação |
|---|---|
| Channel | Uma configuração upstream: URL, auth, modelos, grupo, prioridade |
| Upstream key | Credencial do provedor |
| Key pool | Conjunto com estado de chaves/contas |
| Ability | Mapeamento `(grupo, modelo)` → canal |
| Client token | Chave virtual do gateway para quem chama |
| Quota | Cota em tokens, dinheiro ou requisições |
| Ratio | Multiplicador de cobrança |
| Pre-consume | Reservar/descontar antes de executar |
| Settle | Ajustar pelo uso real |
| Fallback | Trocar para reserva em falha |
| Affinity | Rota pegajosa no mesmo canal/chave |
| RPM / TPM | Requisições/tokens por minuto |
| TTFT | Tempo até o primeiro token |
| MCP | Protocolo para ferramentas e dados externos |

## Apêndice B Protocolos

| Conceito | OpenAI Chat | OpenAI Responses | Anthropic Messages | Gemini |
|---|---|---|---|---|
| Rota | `/v1/chat/completions` | `/v1/responses` | `/v1/messages` | `/v1beta/models/{model}:generateContent` |
| System | `messages[system]` | `instructions` | `system` | `systemInstruction` |
| Conversa | `messages` | `input` | `messages` | `contents[].parts` |
| Saída máx. | `max_tokens` | `max_output_tokens` | `max_tokens` | `generationConfig.maxOutputTokens` |
| Streaming | `stream: true` | `stream: true` | `stream: true` | `:streamGenerateContent` / `alt=sse` |
| Ferramentas | `tools[].function` | `tools` | `tools` + `input_schema` | `tools.functionDeclarations` |

## Apêndice C Erros

| Status | Significado | Tratamento |
|---|---|---|
| 400 / 422 | Requisição inválida | Devolver sem retry |
| 401 | Token/credencial inválida | Cliente 401; upstream 502 e desativar chave |
| 402 | Saldo insuficiente | Recarregar ou rejeitar |
| 403 | Permissão insuficiente | Revisar allowlist, grupo, permissões upstream |
| 404 | Modelo/rota não existe | Revisar mapeamento ou canal |
| 408 / 504 | Timeout | Reintentar outro canal (cuidado se já saiu) |
| 429 | Limite | 429 + `Retry-After`; upstream resfriar chave |
| 5xx | Erro upstream | Degradar e reintentar |

## Apêndice D Modelos

```yaml
channels:
  - name: openai-primary
    provider: openai
    base_url: https://api.example.com
    group: default
    priority: 10
    weight: 3
    keys: [${OPENAI_KEY_1}, ${OPENAI_KEY_2}]
    models: [gpt-4.1-mini, gpt-4.1]
```

```json
{
  "name": "team-chat",
  "group": "default",
  "quota_limit": 500000,
  "allowed_models": ["gpt-4.1-mini"],
  "rpm_limit": 60,
  "tpm_limit": 100000
}
```

Docker Compose e Nginx: ver capítulo 18.

## Apêndice E Projetos

LiteLLM, Bifrost, Portkey Gateway, Agent Router (antes Envoy AI Gateway), Apache APISIX AI Gateway, Kong AI Gateway, Higress, AISIX, One API, New API, Sub2API, Rainway AI Gateway, VoAPI, Cloudflare AI Gateway, Vercel AI Gateway. Verifique licença e recursos no repositório oficial.

## Apêndice F Leituras

Docs e Releases de cada projeto, convenções GenAI do OpenTelemetry, MCP, DeepWiki do New API/Sub2API/Rainway, relatórios e notícias de aquisições.

## Apêndice G Dicas dos exercícios

Cap. 1: entrada única, cobrança por token, governança central. Cap. 2: token não é caractere e o stream pode falhar no meio. Cap. 5: declare o não conversível e una argumentos de ferramenta entre eventos. Cap. 6: token cliente e chave upstream separados; tenant em cache/limites/logs/afinidade. Cap. 9: pular chaves em resfriamento/desativadas; apagar afinidade em falha. Cap. 11: reservar pela saída máxima, liquidar uso real, idempotência. Cap. 13: SSRF e segredos em logs. Cap. 25: 401 upstream → 502 e desativar. Cap. 26: rotação legítima ≠ compartilhar/roubar.

- **Cap. 3**: Separe configuração e tráfego. Reutilize uma cópia válida, mas pause chamadas pagas se a verificação de orçamento falhar.
- **Cap. 4**: O canal identifica o destino, a chave autoriza e as capacidades descrevem as tarefas aceitas.
- **Cap. 7**: Só com entrada, 100.000 ÷ 20.000 = 5. A sexta chamada excede TPM antes de 60 RPM.
- **Cap. 8**: Pesos 3:1 dão probabilidades de 75% e 25%, não cotas a cada quatro chamadas.
- **Cap. 10**: A temperatura altera a amostragem. Compare locatário, versão e parâmetros antes da similaridade.
- **Cap. 12**: Compare P99, primeiro token e espera por canal no mesmo intervalo. Rastreie uma chamada lenta pelo ID.
- **Cap. 14**: Autorize ferramentas separadamente. Registre solicitante, ferramenta, resumo de argumentos, revisor, hora e resultado.
- **Cap. 15**: Separe os limites de conexão, primeiro token, inatividade e total. Simule início lento e blocos irregulares.
- **Cap. 16**: JSON também pode ser repassado em bytes. Pare com 413 ao ultrapassar 1 MiB.
- **Cap. 17**: Confira a versão e o resumo carregados em cada nó. Receber o aviso não garante a ativação.
- **Cap. 18**: O buffer atrasa o primeiro bloco. Adicione colunas, migre e altere leituras e escritas antes de remover as antigas.
- **Cap. 19**: Teste caracteres e linhas divididos, dados multilinha, sinais de vida e ausência de evento final. Interrupção não é sucesso.
- **Cap. 20**: Siga entrada, controlador, adaptador e medição. Separe a publicação de configuração do tráfego.
- **Cap. 21**: Filtre requisitos obrigatórios e varie os pesos de custo, operação e controle para testar a classificação.
- **Cap. 22**: Combine tamanho da entrada, modo de resposta e concorrência. Registre vazão, P99 e erros por célula.
- **Cap. 23**: Elimine duplicatas de pedidos e eventos separadamente. Vincule estornos ao pedido e evite créditos em dobro.
- **Cap. 24**: Custo mensal inicial: 100.000 × (0,003 × 0,85 + 0,0032) = 575 USD. Alinhe fuso, preços e categorias de consumo.
- **Cap. 27**: Transforme uma previsão em hipótese. Registre versão, amostra, custo e latência e repita no próximo trimestre.

## Apêndice H Ambiente

Execute os seis laboratórios na raiz do repositório com Node.js 22. Não exigem chave de modelo. O capítulo 16 usa um servidor simulado.

```bash
npm run test:labs
```

- [Cap. 5 · protocol-adapter](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/protocol-adapter) · `node labs/protocol-adapter/test.mjs`
- [Cap. 7 · rate-limit](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/rate-limit) · `node labs/rate-limit/test.mjs`
- [Cap. 8 · model-routing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/model-routing) · `node labs/model-routing/test.mjs`
- [Cap. 9 · key-pool](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/key-pool) · `node labs/key-pool/test.mjs`
- [Cap. 11 · billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing) · `node labs/billing/test.mjs`
- [Cap. 16 · minimal-gateway](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/minimal-gateway) · `node labs/minimal-gateway/test.mjs`

Node.js 20+, Docker + Compose, curl. `npm install`, `npm run dev`. Gateway mínimo: capítulo 16. Projeto real: Compose oficial e teste com curl/SDK.

## Apêndice I Guia de ensino

| Aula | Conteúdo | Tarefa |
|---|---|---|
| 1-2 | Cap. 1-2 + demos | Explicar valor; observar SSE e protocolos |
| 3-4 | Cap. 3-4 | Diagrama e mapa do ecossistema |
| 5-8 | Cap. 5-6 | Adaptador e tabela de tokens |
| 9-12 | Cap. 7-9 | Limitador Redis e scheduler de pool |
| 13-15 | Cap. 10-12 | Cache, cobrança e dashboard |
| 16-18 | Cap. 13-15 | Segurança, carga, simulados |
| 19-20 | Cap. 16-17 | Gateway mínimo e produção |
| 21-24 | Cap. 18-21 | Deploy, testes, relatório de seleção |
| 25-26 | Cap. 22-27 + apêndices | Casos e plano de conformidade |
