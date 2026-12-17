---
title: "Capítulo 27: Tendencias futuras"
seoTitle: "Evolución de los gateways: modelos, herramientas y costes"
description: "Compara escenarios para distinguir las necesidades actuales de las hipótesis sobre la adopción futura de nuevas funciones."
---

# Capítulo 27: Tendencias futuras

Hace unos años «gateway» sonaba a Nginx reenviando HTTP. Hoy un gateway de IA gestiona elección de modelo, presupuesto, seguridad de contenido, permisos de herramientas y atribución de costes.

¿A dónde va? Sin hype, unas líneas sólidas.

<DemoFrame src="/demos/trend-radar.html" title="Demo interactiva · Capítulo 27" height="620px" />

## De capa de reenvío a plano de control

Al inicio solo entregaba peticiones al modelo. Lo siguiente es parecerse al plano de control de IA de la empresa: qué petición va a qué modelo, qué herramientas se permiten, cuánto presupuesto queda por equipo y cómo frenar un problema de cumplimiento al instante. El reenvío es solo una capacidad base.

## Routing semántico y aprendido

El routing por reglas ya sirve: nombre de modelo, grupo, precio, latencia. El semántico juzga intención y dificultad para elegir modelo grande o pequeño. El aprendido entrena políticas con datos de evaluación (Not Diamond, RouteLLM).

Pero el routing necesita explicabilidad: ¿por qué fue al modelo barato?, ¿puede el usuario forzar?, ¿los valores por defecto son razonables? No entregues una tarea crítica a un modelo mal clasificado por ahorrar céntimos.

## Gateways de agentes y MCP estándar

Los gateways de modelos traerán registro de herramientas MCP, permisos y auditoría. Identidad de agentes, tráfico A2A y aprobación humana serán nuevos objetos de gobierno. Presupuesto y tracing pasan de petición a tarea.

## Gateway en el borde y residencia de datos

Nodos CDN con caché, moderación ligera y routing cercano; requisitos de residencia impulsan gateways regionales y despliegues privados. Control en el centro, datos en el borde será más común, como muestra la separación de Rainway.

## Estándares e interoperabilidad

OpenTelemetry GenAI unifica campos de tracing, MCP unifica acceso a herramientas, A2A la comunicación entre agentes. Bajan el coste de migrar, pero cambian; no conviertas detalles en religión.

## Fusiones y despedidas del código abierto

2026 ya vio adquisiciones y cierres: Portkey adquirido, Helicone en mantenimiento, TensorZero cesó, Plano renombrado, OpenRouter con compra reportada. Además de funciones, mira financiación, mantenimiento y vía comercial.

## Lo que se vuelve gratis por defecto

Estas capacidades pasan de diferencial a base: adaptadores multiproveedor y API compatible OpenAI; límites y presupuestos básicos; logs y dashboards básicos; caché y routing simple; soporte MCP básico.

La diferenciación queda en optimización de costes, gobierno empresarial, cumplimiento, scheduling complejo de pools, observabilidad y fiabilidad.

## Consejo a largo plazo

1. Sigue las release notes de un proyecto principal (New API / LiteLLM / Rainway).
2. Haz revisión trimestral de coste y latencia con tráfico real.
3. Atento a protocolos y estándares, sin perseguir cada palabra nueva.
4. Lleva seguridad, cumplimiento y finanzas al diseño técnico.

## Última pregunta

Si MCP y el routing básico se vuelven estándar, ¿qué queda que haga tu gateway indispensable?

::: details Una capa más: cómo juzgar una tendencia

Tres preguntas: ¿resuelve un dolor real o uno de demo? ¿Se implementa en la infraestructura actual y quién paga? Si se vuelve estándar, ¿sigue existiendo tu foso? Muévete cuando las tres tengan respuesta clara.
:::
