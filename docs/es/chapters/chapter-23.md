---
title: "Capítulo 23: Consola de operación y sistema de usuarios"
seoTitle: "Panel de operaciones: usuarios, pedidos y saldos"
description: "Sigue el alta de un usuario y el abono de un pedido. Contrasta el estado del pago con el saldo cuando se repite una notificación."
---

# Capítulo 23: Consola de operación y sistema de usuarios

Para el usuario, la consola es solo unas cosas: registrarse, obtener token, recargar, ver consumo y pedir ayuda. Si eso no fluye, la mejor tecnología no retiene a nadie.

<DemoFrame src="/demos/ops-console.html" title="Demo interactiva · Capítulo 23" height="620px" />

## De registro a login

Email/usuario con código o contraseña. OAuth de terceros según público: GitHub, Gitee, Feishu, WeChat. La consola de admin debería tener OIDC/OAuth y 2FA/Passkey. El login necesita límite de intentos, captcha/Turnstile, expiración de sesión y auditoría; el credential stuffing en admin no es raro.

## Autoservicio de tokens

El usuario crea, nombra, ve el prefijo, fija expiración y restringe modelos. El texto se muestra una vez; desactivar y rotar con un clic. El token se ata a un grupo que define modelos, canales y tarifa.

## Códigos de canje, planes y suscripciones

Canje para campañas y distribución: importe/multiplicador, expiración, usos; el bug clásico es el doble canje. Un plan es cupo periódico (tokens o dinero al mes) que renueva o degrada. La suscripción añade renovación automática, pausa y upgrade.

Registra cada canje, plan y suscripción; soporte y finanzas lo pedirán.

## Pagos, divisas y facturas

Canales comunes: EasyPay, Alipay, WeChat, Stripe (Sub2API integrado). Con moneda propia guarda instantáneas de tipo de cambio o discutirás en conciliación. Estado de pedido: `pending → paid → credited / refunded / closed`; callback con verificación de firma e idempotencia. Facturas e impuestos según ley local.

## Check-in, invitaciones, niveles y puntos

Suben retención, pero las recompensas deben ser idempotentes. Define y audita la conversión de puntos a valor real. Protege invitaciones con detección de dispositivo/IP/comportamiento. No crees arbitraje junto a pools de claves.

## Tickets, notificaciones y anuncios

Ticket: usuario envía → admin responde → estado (abierto/en proceso/resuelto). Notificaciones en app, email o webhook para saldo bajo, clave inválida o plan por vencer. Anuncios para mantenimiento, cambios de modelo y precios, con programación.

## Qué mirar en operación

Nuevos/activos, retención, conversión de recarga, ARPU; ranking de modelos y coste por canal; tasa de fallo; detección de anomalías (consumo repentino, varias cuentas por IP, fallos de pago). Exporta informes para conciliar con finanzas.

## Cumplimiento a la vista

Términos y privacidad; aviso de términos del proveedor (riesgo de suscripciones/pools); registro/verificación según región; política de reembolso y facturación; moderación y canal de denuncias; retención y borrado de logs. Mejor en la UI que escondido en la página 80.

## Para pensar

1. Diseña una tabla de pedidos con idempotencia de callback y reembolso.
2. ¿Qué vulnerabilidades son típicas en códigos de canje?
3. ¿Qué tres métricas reflejan mejor la salud del negocio?

::: details Una capa más: idempotencia del callback de pago

El proveedor reenvía callbacks y la red falla. Usa el número de pedido como clave única; el estado solo va de pending a paid; un callback duplicado devuelve éxito sin sumar saldo otra vez. Acreditar y escribir el libro van en la misma transacción o en un outbox. El reembolso tiene estado y libro propios; no edites el saldo directo.
:::
