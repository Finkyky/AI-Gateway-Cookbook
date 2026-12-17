---
title: "Capítulo 13: Seguridad, control de riesgos y cumplimiento"
seoTitle: "Privacidad y ocultación de datos en registros de IA"
description: "Identifica datos sensibles en peticiones y respuestas y decide qué información conservar para soporte y auditoría."
---

# Capítulo 13: Seguridad, control de riesgos y cumplimiento

Los incidentes rara vez empiezan con «nos hackearon»; empiezan con «creíamos que solo era accesible desde la intranet».

Un gateway de IA es muy atractivo: tiene todas las claves upstream, pasa cada prompt y respuesta, y la consola permite editar canales, multiplicadores y exportar datos. Piensa «quién ataca y cómo» antes de memorizar términos.

| Actor | Cómo ataca | Defensa principal |
|---|---|---|
| Externo no autorizado | Robo de clave, flood de API, stuffing | Verificación de token, límites, allowlist IP, 2FA |
| Tenant autorizado | Leer datos ajenos, llamar herramientas prohibidas | Aislamiento, ACL de herramientas, mascarar logs |
| Insider | Exportar claves, cambiar precios, leer logs | RBAC, auditoría, doble confirmación |
| Proveedor upstream | Respuestas maliciosas o raras | Validación, fallback, moderación |
| Cadena de suministro | Plugins maliciosos, dependencias vulnerables | Sandbox, auditoría de dependencias, mínimo privilegio |

<DemoFrame src="/demos/security-ssrf.html" title="Demo interactiva · Capítulo 13" height="620px" />

## Las claves se cuidan como una tarjeta bancaria

Cifra las claves en reposo; la clave maestra va en variables de entorno o KMS, nunca en la base ni en Git. La UI muestra prefijo o huella; nada de descarga en claro. Exportar exige aprobación y auditoría.

Rota así: añadir clave nueva → canary → borrar vieja. Nunca pongas `Authorization` o `api_key` en logs, errores o trazas. Ya vimos un incidente por loguear una clave.

## SSRF: no dejes que el gateway explore la intranet

Las URLs upstream, callbacks y URLs de imagen del usuario pueden abusarse para SSRF. Solo HTTP/HTTPS; bloquea `file://`. Resuelve DNS y rechaza IP privadas, loopback y link-local. Los hosts upstream van en allowlist de administrador; limita redirecciones y destinos.

```go
u, err := url.Parse(raw)
if err != nil || (u.Scheme != "https" && u.Scheme != "http") { return errors.New("invalid scheme") }
ips, _ := net.LookupIP(u.Hostname())
for _, ip := range ips {
  if ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() { return errors.New("blocked") }
}
```

## Seguridad de contenido no es un filtro y ya

Entrada: mascarar PII, filtrar contenido prohibido, detectar inyección de prompt. Salida: moderación, revisión de comandos y enlaces. Plantillas y decoradores de prompt limitan el comportamiento.

Pero sé honesto: los guardrails reducen riesgo, no garantizan seguridad. Una instrucción escondida en una web puede hacer que el modelo llame a una herramienta indeseada; el modelo también alucina. En negocios de alto riesgo queda revisión humana y validación de la app.

## Antiabuso

Detecta picos cortos, IPs sospechosas y combinaciones raras de modelos. Ante robo: revoca tokens, bloquea IP, alerta, congela facturación. La reventa o compartición se detecta por comportamiento, concurrencia y cabeceras, pero no marques como abuso el uso normal en varios dispositivos. Y nunca uses un pool para burlar controles del proveedor; el capítulo 26 lo detalla.

## Datos y normativa

Comprueba residencia entre región y proveedor. Define retención para logs, cuerpos y facturas. No guardes prompts crudos por defecto; si lo haces, enmascara. TLS, cifrado en reposo y copias.

En negocio: revisa si los términos permiten reventa, compartición y acceso automático. Servicios públicos de IA generativa pueden exigir registro, verificación de identidad, seguridad de contenido y retención. Facturas y reembolsos deben cuadrar con la cobranza; el contrato debe fijar uso de datos y responsabilidad.

## Lista previa al lanzamiento

- [ ] Hash de tokens, límites, expiración, revocación
- [ ] Cifrado de claves upstream y mascarado en UI
- [ ] Defensa SSRF y allowlist de URLs
- [ ] RBAC y logs de auditoría
- [ ] Sin claves en claro ni prompts crudos en logs
- [ ] Moderación y mascarado de PII
- [ ] Restauración de copias probada
- [ ] Escaneo de dependencias y red team

## Para pensar

1. Dibuja la ruta tras filtrar un token y marca dónde puede frenar el gateway.
2. Si debes aceptar URLs de imagen de usuario, ¿cómo evitas SSRF?

::: details Una capa más: valores por defecto seguros

Elige fail-closed o fail-open por función: auth y saldo fail-closed; métricas y caché pueden fail-open. Separa APIs de admin y de datos o al menos su auth, y restringe el origen del admin por IP. La clave maestra no va junto al backup de la base y rota con versiones. En cadena de suministro: fija dependencias, escanea imágenes y limita permisos de plugins.
:::
