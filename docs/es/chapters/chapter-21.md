---
title: "Capítulo 21: Elegir un gateway — construir, comprar o extender"
seoTitle: "Elegir un gateway de IA: crear, comprar o ampliar"
description: "Compara plazos, personal, costes y necesidades de adaptación. Usa una tabla de puntuación para ver qué prioridades cambian la decisión."
---

# Capítulo 21: Elegir un gateway — construir, comprar o extender

La típica reunión termina así: el equipo de plataforma recomienda autoalojar, operaciones recomienda SaaS y el jefe pregunta «¿por qué no llaman con su clave?». Todos tienen razón, pero hablan de preguntas distintas.

Antes de comparar productos, convierte requisitos en preguntas:

- ¿Qué proveedores y protocolos (Chat/Responses/Claude/Gemini/Realtime)?
- ¿Qué volumen, pico de concurrencia y duración de stream?
- ¿Hace falta pool de claves, multi-clave o cuentas de suscripción? ¿Entiendes el riesgo legal?
- ¿Multiinquilino, cobro, pagos, planes?
- ¿Pueden salir los datos? ¿Retención de logs y auditoría?
- ¿Stack del equipo y experiencia en Kubernetes/operación?
- ¿Gateway MCP/agentes, SSO/SCIM?

<DemoFrame src="/demos/selection-scorecard.html" title="Demo interactiva · Capítulo 21" height="620px" />

## El coste de cada camino

| Opción | Inicial | Largo plazo | Riesgos |
|---|---|---|---|
| OSS autoalojado | Servidores + dev + ops | Sobre todo personas; personalización profunda | Tú cargas seguridad, upgrades, incidentes |
| Compra/enterprise | Licencia + integración | Soporte y SLA, funciones completas | Lock-in, coste alto |
| SaaS gestionado | Mínimo para empezar | Por uso, posibles recargos | Residencia de datos, dependencia |
| Extender gateway API | Desarrollo de plugins | Reutiliza skills | Funciones AI pueden ser inferiores |

El TCO incluye a quien responde de madrugada, no solo servidores.

## Las licencias son restricción dura

| Licencia | Qué asumes | Ejemplos |
|---|---|---|
| MIT | Mantener aviso, uso comercial cerrado | LiteLLM core, One API |
| Apache-2.0 | Avisos, patente, cerrado permitido | Bifrost, APISIX, Rainway |
| LGPL-3.0 | Cambios en la librería deben publicarse (evalúa enlace) | Sub2API |
| AGPLv3 | Servicio en red modificado publica código; revisa términos extra | New API |

Si la empresa prohíbe AGPLv3, licencia comercial u otro proyecto. Mete a legal en la selección.

## El mismo examen para todos

La aceptación real se resume en: **la petición pasa, el fallo se sobrevive.** Revisa proveedores/protocolos, routing, límites/cobro, seguridad, identidad, observabilidad, extensión y operación. Pasa el mismo conjunto de peticiones y fallos (429, timeout, corte) a cada candidato. Los resultados valen más que diapositivas.

## Si ya tienes gateways API

Con Kong, APISIX o Higress, meter tráfico AI como plugins es natural. Empieza por entrada y auth; si flojea en cobro por tokens, streaming o pools, evalúa luego uno dedicado.

## Errores comunes

Elegir por estrellas sin mirar licencia/mantenimiento; juzgar capacidad con mocks; descubrir el buffering en producción; que un equipo pequeño construya multiinquilino+pagos+pool de entrada; usar un pool para burlar controles del proveedor.

## Para pensar

1. ¿Cuáles son tus tres dimensiones de evaluación más importantes y por qué?
2. Si se prohíbe AGPLv3, ¿cómo cambia la lista?
3. Escribe un cuestionario de 10 preguntas para proveedores.

::: details Una capa más: una prueba de selección fiable

Prepara un guion: misma petición en cuatro protocolos, streaming y no streaming; inyecta 429, timeout, corte y saldo insuficiente; observa logs, cobro, retry y alertas. Puntúa cada candidato con el mismo guion y registra versión, deploy, licencia y p99 medido. «Alto rendimiento» en slide no cuenta; el resultado sí.
:::
