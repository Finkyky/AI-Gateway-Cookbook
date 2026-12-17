---
title: "Capítulo 4: Glossário e mapa do ecossistema"
seoTitle: "Glossário de gateways de IA e mapa de projetos"
description: "Diferencie modelo, canal e provedor. Compare as responsabilidades de quem opera um proxy com as de um serviço gerenciado."
---

# Capítulo 4: Glossário e mapa do ecossistema

Ao abrir o README de um gateway aparecem de repente channel, key, ability, token, quota, fallback, affinity. Você conhece cada palavra, mas juntas não fazem sentido.

| Termo | Explicação |
|---|---|
| Provider | Empresa que oferece API de modelos: OpenAI, Anthropic, Gemini, DeepSeek… |
| Channel | Uma configuração upstream dentro do gateway: URL, auth, modelos, grupo, peso |
| Upstream Key | Credencial do provedor: API key ou conta OAuth |
| Key Pool | Conjunto de chaves/contas com estado, limites, bloqueio e recuperação |
| Model Alias | Nome público mapeado para modelos reais de vários provedores |
| Ability | Mapeamento `(grupo, modelo)` → canal |
| Client Token | Chave virtual emitida pelo gateway para quem chama (`sk-…`) |
| Quota | Cota em dinheiro, tokens ou número de requisições |
| RPM / TPM | Requisições por minuto / tokens por minuto |
| Fallback | Troca automática para canal ou modelo reserva em falha |
| Affinity | Fixar um usuário ou sessão no mesmo canal/chave (sessão pegajosa) |
| MCP | Protocolo para o modelo acessar ferramentas e dados externos |

<DemoFrame src="/demos/ecosystem-map.html" title="Demo interativa · Capítulo 4" height="620px" />

## Os projetos se dividem em várias famílias

**1. Proxies multiprovedor.** Uma API para muitos modelos: LiteLLM (Python, chaves virtuais, orçamento, custos), Bifrost (Go, baixa latência, MCP), Portkey Gateway (TypeScript). Para times que querem recuperar o controle.

**2. Nascidos de gateways de API.** Apache APISIX, Kong, Higress e Agent Router (antes Envoy AI Gateway). Já tinham governança de tráfego; IA chegou como plugins. Ideais se você já usa um deles.

**3. Gateways de tráfego empresarial.** AISIX (Rust, roteamento/cache semântico, guardrails, MCP) e Rainway AI Gateway (sobre BFE, plano de controle/dados separados, EPP para multicluster, Log Reader para Kafka). Pensam em operação em larga escala, não só repasse.

**4. Plataformas chinesas de relay e pool de chaves.**

- **One API**: relay clássico em Go, MIT; canais, tokens, códigos de resgate, multiplicadores por grupo. Versão parada em v0.6.10; bom como linha de base.
- **New API**: evolução do One API com Go + Gin + React 19; RelayKit para quatro protocolos, prioridade/peso de canais, pools de chaves, afinidade, tarifas e cobrança, ClickHouse. Licença AGPLv3 com atribuição.
- **Sub2API**: Go + Gin + Ent, Vue 3, PostgreSQL, Redis; transforma contas de assinatura Claude/OpenAI/Gemini/Grok em API. Pools de contas, sessões pegajosas e concorrência por usuário/conta. O README alerta sobre risco de violar os termos do provedor.
- **VoAPI**: Go + MySQL/Redis; motor de regras JS, multimercado, RPM/TPM por canal/chave, circuit breaker, particionamento de logs.
- **Rainway**: Rainway AI Gateway; Go + BFE, controle/dados separados, preço/RMB quota, roteamento ponderado de chaves e fallback.

Esses cinco são o eixo do livro: One API o mínimo, New API o relay completo, Sub2API o pool de contas, Rainway a arquitetura e VoAPI a operação.

**5. SaaS e roteadores.** Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Requesty, TrueFoundry. Práticos, mas o tráfego passa por outra rede.

## Notas de 2026

Portkey foi adquirido pela Palo Alto Networks; Helicone entrou em modo de manutenção após a Mintlify; TensorZero encerrou; archgw virou Plano após a DigitalOcean; houve relatos da compra da OpenRouter pela Stripe. Não escolha só por estrelas: veja licença, manutenção e financiamento.

## Como ler um repositório

Não leia do arquivo mais antigo. Rode o Docker Compose, envie uma requisição e veja os logs. Siga a cadeia da rota HTTP por middleware, controller, service e adaptador upstream. Veja as tabelas: canais, chaves, tokens, logs. Por último force um 429 ou saldo insuficiente e observe as mudanças de estado.

## Para pensar

1. Você consegue explicar channel, key e ability para alguém novo sem travar?
2. Qual é a maior diferença entre New API, Sub2API e Rainway?
3. Se pudesse ler o código de apenas um, qual escolheria e o que aprenderia?
