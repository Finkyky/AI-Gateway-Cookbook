---
title: "Capítulo 19: Pruebas, pruebas de carga y aceptación"
seoTitle: "Pruebas de compatibilidad y carga de gateways de IA"
description: "Combina protocolos y modos de respuesta para separar fallos de conversión de problemas de rendimiento bajo carga."
---

# Capítulo 19: Pruebas, pruebas de carga y aceptación

Tests unitarios y de integración pasan; staging se recorrió. Veinte minutos después de publicar, suena la alerta: un proveedor devuelve 429, los reintentos se acumulan en otro y también tumban el respaldo.

Antes de lanzar, explota tú los puntos que imagines. Un gateway falla en sitios conocidos: campos de protocolo desalineados, un céntimo de cobro, stream cortado, Redis caído, pool entero muerto.

<DemoFrame src="/demos/test-matrix.html" title="Demo interactiva · Capítulo 19" height="620px" />

## No pruebes solo el camino feliz

Unitarios para funciones puras: parsing SSE, conversión JSON, fórmulas de cobro, selección ponderada. Ahí viven los bordes y son fáciles de escribir.

Componentes con un servidor HTTP mock para un adaptador o middleware. Integración con Docker Compose y mock para todo el camino. E2E con pocas muestras contra proveedor real o staging. Carga y caos en entorno dedicado.

## Matriz mínima de protocolos

OpenAI Chat / Responses / Anthropic Messages / Gemini. Streaming y no streaming. Herramientas, multimodal, contexto largo, razonamiento. 401/403/429/400/422/5xx, timeout, corte de stream. Clientes: curl, SDK OpenAI, SDK Anthropic, Claude Code/Codex.

## El cobro se prueba al céntimo

Casos dorados con tokens fijos deben coincidir exacto. Reserva concurrente: N peticiones simultáneas nunca dejan saldo negativo. Reembolso: fallo o cancelación devuelve saldo y marca refunded. También streaming sin usage, descuentos de caché y límites de expresiones escalonadas.

```go
func TestSettleDelta(t *testing.T) {
  s := NewBillingSession(1000)
  s.PreConsume(300)
  s.Settle(Usage{Input: 100, Output: 200}) // real 240
  if s.Balance() != 760 { t.Fatalf("want 760, got %d", s.Balance()) }
}
```

## Rompe las cosas a propósito

Upstream devuelve 429/5xx, latencia o corta el stream. Redis lento/caído, conexiones DB agotadas. Una clave 401/403, pool completo muerto. Mata una instancia del gateway y verifica balanceo y límites. Cliente corta a mitad y verifica cancelación de upstream y liberación de slot.

## Pruebas de seguridad

Todos los endpoints de datos y admin sin auth. SSRF con IP privada, redirect, DNS rebinding. Escalada con un token para leer logs, modelos y herramientas de otro tenant. Bypass de límites y fuga de slots. Busca claves/PII en logs y respuestas.

## Carga con cosas reales

Proveedor real o mock fiel con latencia de streaming y errores aleatorios. Escenarios: chat corto, entrada larga, salida larga, herramientas, WebSocket. Mira QPS, conexiones activas, p50/p95/p99, TTFT, errores, CPU/memoria, Redis/DB. Sube por peldaños, encuentra la rodilla y registra la base de capacidad.

## Lista de aceptación

- [ ] Regresión streaming/no streaming en cuatro protocolos
- [ ] Casos dorados de cobro y reembolso concurrente
- [ ] Simulacro de failover y clave inválida
- [ ] Buffering del proxy desactivado y timeouts verificados
- [ ] Monitoreo, alertas y runbook listos
- [ ] Restauración de backup probada
- [ ] Seguridad y cumplimiento revisados

## Para pensar

1. Diseña cinco casos borde para el parser SSE.
2. ¿Cómo simulas un corte a mitad de stream y verificas el estado del cliente?
3. ¿Qué métricas no pueden faltar en el informe de carga?

::: details Una capa más: trampas en los datos de prueba

El tráfico real es sucio: contextos enormes, mensajes vacíos, Unicode raro, IDs de tool call duplicados, saltos de línea SSE irregulares. Si solo pruebas JSON limpio hecho a mano, producción te enseña rápido. Mantén una pequeña colección de muestras reales y pásala tras cada cambio de traducción. Los casos de cobro y traducción funcionan mejor como tests por tabla.
:::
