---
title: "Capítulo 19: Testes, testes de carga e aceitação"
seoTitle: "Testes de compatibilidade e carga em gateways de IA"
description: "Monte uma matriz de protocolos e modos de resposta para distinguir falhas de conversão de problemas de desempenho sob carga."
---

# Capítulo 19: Testes, testes de carga e aceitação

Testes unitários e de integração passam; staging foi percorrido. Vinte minutos após publicar, dispara o alerta: um provedor retorna 429, as retentativas empilham em outro e derrubam o backup também.

Antes de publicar, exploda você mesmo os pontos que imaginar. Um gateway quebra em lugares conhecidos: campos de protocolo desalinhados, um centavo de cobrança, stream cortado, Redis fora, pool inteiro morto.

<DemoFrame src="/demos/test-matrix.html" title="Demo interativa · Capítulo 19" height="620px" />

## Não teste só o caminho feliz

Unitários para funções puras: parsing SSE, conversão JSON, fórmulas de cobrança, seleção ponderada. Ali vivem os bordos e são fáceis de escrever.

Componentes com um servidor HTTP mock para um adaptador ou middleware. Integração com Docker Compose e mock para todo o caminho. E2E com poucas amostras contra provedor real ou staging. Carga e caos em ambiente dedicado.

## Matriz mínima de protocolos

OpenAI Chat / Responses / Anthropic Messages / Gemini. Streaming e não streaming. Ferramentas, multimodal, contexto longo, raciocínio. 401/403/429/400/422/5xx, timeout, corte de stream. Clientes: curl, SDK OpenAI, SDK Anthropic, Claude Code/Codex.

## Cobrança se testa no centavo

Casos dourados com tokens fixos devem bater exato. Reserva concorrente: N requisições simultâneas nunca deixam saldo negativo. Reembolso: falha ou cancelamento devolve saldo e marca refunded. Também streaming sem usage, descontos de cache e limites de expressões escalonadas.

```go
func TestSettleDelta(t *testing.T) {
  s := NewBillingSession(1000)
  s.PreConsume(300)
  s.Settle(Usage{Input: 100, Output: 200}) // real 240
  if s.Balance() != 760 { t.Fatalf("want 760, got %d", s.Balance()) }
}
```

## Quebre as coisas de propósito

Upstream devolve 429/5xx, latência ou corta o stream. Redis lento/fora, conexões DB esgotadas. Uma chave 401/403, pool todo morto. Mate uma instância do gateway e verifique balanceamento e limites. Cliente corta no meio e verifique cancelamento upstream e liberação de slot.

## Testes de segurança

Todos os endpoints de dados e admin sem auth. SSRF com IP privado, redirect, DNS rebinding. Escalada com um token para ler logs, modelos e ferramentas de outro tenant. Bypass de limites e vazamento de slots. Procure chaves/PII em logs e respostas.

## Carga com coisas reais

Provedor real ou mock fiel com latência de streaming e erros aleatórios. Cenários: chat curto, entrada longa, saída longa, ferramentas, WebSocket. Olhe QPS, conexões ativas, p50/p95/p99, TTFT, erros, CPU/memória, Redis/DB. Suba em degraus, encontre o joelho e registre a base de capacidade.

## Lista de aceitação

- [ ] Regressão streaming/não streaming em quatro protocolos
- [ ] Casos dourados de cobrança e reembolso concorrente
- [ ] Simulado de failover e chave inválida
- [ ] Buffering do proxy desligado e timeouts verificados
- [ ] Monitoramento, alertas e runbook prontos
- [ ] Restauração de backup testada
- [ ] Segurança e conformidade revisadas

## Para pensar

1. Projete cinco casos de borda para o parser SSE.
2. Como simular corte no meio do stream e verificar o estado do cliente?
3. Quais métricas não podem faltar no relatório de carga?

::: details Uma camada a mais: armadilhas nos dados de teste

Tráfego real é sujo: contextos enormes, mensagens vazias, Unicode estranho, IDs de tool call duplicados, quebras SSE irregulares. Se você só testa JSON limpo feito à mão, produção ensina rápido. Mantenha uma pequena coleção de amostras reais e rode após cada mudança de tradução. Casos de cobrança e tradução funcionam melhor como testes por tabela.
:::
