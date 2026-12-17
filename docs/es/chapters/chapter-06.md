---
title: "Capítulo 6: Autenticación, autorización y multiinquilino"
seoTitle: "Autenticación, permisos y aislamiento entre clientes"
description: "Separa la identidad del usuario de los permisos para usar cada modelo y atribuye el consumo al equipo correcto."
---

# Capítulo 6: Autenticación, autorización y multiinquilino

Tres de la mañana, suena una alerta: alguien encontró una clave upstream en un repo público y lleva horas gastando cuota.

Al investigar, la clave la comparten tres servicios y uno es un script de pruebas externo. Los logs imprimen la cabecera `Authorization` completa. Y revocarla obliga a preguntar quién la usa.

Un gateway centraliza las claves y simplifica esto, siempre que diseñes por separado autenticación, autorización e aislamiento.

**Autenticación** es «quién eres», **autorización** es «qué puedes hacer» y **multiinquilino** es «no puedes ver lo de otros».

<DemoFrame src="/demos/auth-rbac.html" title="Demo interactiva · Capítulo 6" height="620px" />

## La clave del cliente no es la clave upstream

Al usuario se le da un token cliente (`sk-...`); las claves reales permanecen dentro del gateway. Nunca los mezcles. Del token cliente: muestra el texto solo al crearlo y guarda hash y prefijo; asígnalo a usuario, grupo, caducidad, cuota, modelos permitidos e IPs; permite desactivar y rotar; verifica por prefijo y hash con caché corta en el camino caliente.

Las claves upstream se guardan cifradas. La UI muestra a lo sumo una huella `sk-...abcd`; nunca vuelve al cliente.

## Qué datalle lleva un token

`user_id` / `group`, `key_prefix` / `key_hash`, `expires_at`, `quota_limit` / `used_quota`, `allowed_models` (con comodines), `allowed_ips`, `rpm_limit` / `tpm_limit`, `status`.

Regla: la autenticación es consulta + caché, no reglas complejas por petición.

## Roles, grupos y login empresarial

No conviertas a todos los admin en superusuario. Separa al menos «ver logs», «editar canales» y «gestionar usuarios».

Los grupos son más de negocio: modelos, canales y multiplicador de precio. Los clientes grandes piden OIDC, SAML SSO, SCIM y 2FA/Passkey. SCIM sincroniza miembros, no es login. En varios nodos hay que compartir claves de sesión y cifrado o las cookies dejan de valer.

## Lo que se olvida en multiinquilino

- **Caché**: la clave solo tiene el prompt y el tenant A recibe la respuesta del B.
- **Límites**: un contador global permite que un tenant consuma la cuota de todos.
- **Logs**: todos mezclados sin filtro de permisos.
- **Afinidad**: la sesión de A queda fijada a la clave de B.
- **Herramientas**: cualquier token puede llamar a todas las MCP.
- **Configuración**: un admin de tenant edita canales globales.

Un hábito simple: donde haya una clave (caché, límite, lock, filtro de logs), pregunta «¿incluye el tenant?».

## Para pensar

1. ¿Por qué no guardar tokens en claro? Si una clave upstream debe descifrarse, ¿cómo cifras?
2. Diseña una política: solo modelos gpt, 10 mil tokens al día y máximo 10 IPs.

::: details Una capa más: detalles de autenticación

La caché de auth quita mucha carga a la base, pero al revocar hay que limpiar la caché o subir la versión; si no, un token deshabilitado sigue unos minutos. Credencial upstream inválida (401 del upstream) y token cliente inválido (401 del gateway) son cosas distintas: la primera devuelve 502 y desactiva la clave. En varios nodos comparte claves de cifrado y sesión para TOTP, cookies y credenciales cifradas.
:::
