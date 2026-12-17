---
title: "Capítulo 26: Cumplimiento, derecho y ética"
seoTitle: "Permisos de uso de modelos y tratamiento de datos"
description: "Organiza las condiciones, permisos y flujos de datos que conviene revisar antes de integrar un modelo o prestar un servicio."
---

# Capítulo 26: Cumplimiento, derecho y ética

Un libro técnico que termina sin hablar de cumplimiento está incompleto.

Un gateway potente ayuda a gestionar muchas API keys propias; también puede usarse para compartir cuentas, revender cuota y evadir controles del proveedor. La tecnología no elige lado, pero quien escribe y quien construye deben conocer la línea.

<DemoFrame src="/demos/compliance-check.html" title="Demo interactiva · Capítulo 26" height="620px" />

## De dónde salen las credenciales

Fuentes legítimas son pocas: API keys y suscripciones registradas y pagadas por ti o tu organización; reventa, agencia o acuerdo empresarial permitidos explícitamente; canales autorizados.

No son legítimas: cuentas compartidas, credenciales robadas, registro masivo saltando verificación o identidades falsas para cupo gratis. No es moralina: el bloqueo, la investigación y el incumplimiento contractual los pagas tú.

## Lee los términos del proveedor

Muchos prohíben reventa de suscripción o cupo a terceros, que varios usuarios compartan una cuenta o evadan límites, y acceso automático que salte restricciones geográficas o controles. El README de Sub2API advierte que su uso puede violar términos de Anthropic y otros, con riesgo del usuario, y que no ha autorizado operación comercial. Al usarlo para enseñar scheduling, incluye ese aviso.

## Servicios públicos de IA generativa

Las normas varían por región: registro o licencia, moderación y tratamiento de contenido ilegal, verificación de identidad, retención/localización de logs, límites de transferencia transfronteriza, registro/evaluación de modelos. Pasa por legal antes de lanzar.

## Protección de datos

En la UE, GDPR: base legal, minimización, derecho de supresión, mecanismos de transferencia, derechos del interesado. En China, PIPL: aviso y consentimiento, mínimo necesario, reglas de transferencia, evaluación de impacto. En el gateway: enmascarar logs, fijar retención, atender borrado, aislar tenants, cifrar tránsito y reposo, firmar DPA con proveedores.

## Seguridad de contenido y menores

Moderación de entrada/salida, detección de texto/imagen prohibidos, flujo de denuncia y tratamiento. Productos con menores necesitan límites de edad, clasificación y control parental. Los guardrails reducen riesgo, no cubren todo; alto riesgo requiere revisión humana.

## Líneas rojas del pool

| Aceptable | Riesgoso / posible violación |
|---|---|
| Varias API keys propias con redundancia y balanceo | Compartir o robar cuentas y credenciales ajenas |
| Reventa/distribución autorizada oficialmente | Evadir controles de riesgo, geobloqueo o verificación |
| Suscripción a API conforme y autorizada | Reventa/compartición no declarada que viola ToS |
| Operación con auditoría, límites y antifraude | Usar pools para fraude, arbitraje o ataques |

## Lista previa al lanzamiento

- [ ] Cada clave/cuenta tiene registro de autorización
- [ ] Términos del proveedor leídos y cumplidos
- [ ] Registro/licencia/verificación hechos si aplica
- [ ] Política de privacidad, términos, reembolso y facturación
- [ ] Moderación, denuncia y tratamiento
- [ ] Enmascarado de logs, retención, evaluación transfronteriza
- [ ] Sin credenciales compartidas ni evasión en el pool
- [ ] Revisión legal o de cumplimiento registrada

## Para pensar

1. ¿Qué tres obligaciones pueden aplicar a un servicio público de IA generativa en tu región?
2. Si la empresa quiere «compartir» suscripciones, ¿qué preguntas haces desde técnica y legal?

::: details Una capa más: cláusulas que se saltan

En contratos con clientes: si los datos se usan para entrenar, cuánto se guardan los logs, quién responde del incidente y qué compensa el SLA. Con proveedores: si cubre reventa o multiinquilino, si permite subcuentas y si permite transferencia. Nadie lee en calma; cada cláusula puede salvarte o hundirte.
:::
