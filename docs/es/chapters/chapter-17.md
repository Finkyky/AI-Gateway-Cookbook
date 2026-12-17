---
title: "Capítulo 17: Del prototipo al producto — Endurecimiento para producción"
seoTitle: "Lista de comprobación para poner un gateway en producción"
description: "Después de la primera petición, revisa permisos, facturación, monitorización y recuperación antes de abrir el servicio."
---

# Capítulo 17: Del prototipo al producto — Endurecimiento para producción

El gateway mínimo del capítulo 16 va bien para ti. Un amigo lo prueba un día y pregunta:

«¿Por qué no veo el uso de mi clave?», «¿por qué no avisa al pasar la cuota?», «¿cómo sé si un canal cayó?», «¿puedo dar una clave distinta a cada compañero?», «¿hay una consola para no editar código?».

Todas son normales. Un prototipo resuelve «reenviar»; un producto resuelve «compartir con seguridad, cobrar y no despertarte a las 3». No reescribas todo: completa módulos.

<DemoFrame src="/demos/production-checklist.html" title="Demo interactiva · Capítulo 17" height="620px" />

## Usuarios y tokens

Sustituye `CLIENT_KEY` por tokens en base de datos (capítulo 6): usuario, grupo, expiración, cuota, modelos permitidos, IP. Primero el bucle mínimo: crear usuario → crear token → llamar → registrar uso. Muestra el texto una vez y guarda hash; desactivar debe limpiar la caché.

## Pool de claves y salud

Pasa de un canal a tabla de canales + tabla de claves. Da a cada clave `active/cooling/disabled` y escribe la clasificación de fallos. Empieza con round robin o pesos; añade salud, prioridad y sesión pegajosa cuando haya tráfico y métricas. Prueba solo claves que necesiten recuperación; los probes cuestan dinero.

## No dejes el cobro para el final

Reserva antes, liquida y reembolsa después. Empieza con ratios fijos de modelo, grupo y caché. Guarda instantánea de precio y desglose de tokens por fila para responder reclamaciones.

## Consola y hot reload

La primera consola debe ser útil, no bonita: CRUD de canales, prueba de canal, gestión de tokens, uso. La configuración lleva versión; los nodos consultan o reciben aviso por Redis. Si falla la validación, conserva la config vieja. Exportar claves o cambiar multiplicadores globales requiere confirmación y auditoría.

## Logs, auditoría y alertas

Logs de petición asíncronos en lotes y campos sensibles enmascarados. Acciones de admin a auditoría. Al menos cuatro alertas: tasa de error, fallo upstream, saldo/presupuesto anómalo y Redis caído. Cada alerta debe tener acción.

## Plugins

Cuando un cliente pide cobro o reescritura propia, no saques una versión por cada cambio. Usa plugins JS o motor de reglas (New API tiene plugins de tareas JS; VoAPI motor ES5/ES6). Limita timeout, memoria y red; valida versión y firma. Lo que hace un plugin debe verse en logs y cobro.

## Varios nodos

Comparte DB y Redis; mismo `SESSION_SECRET` y claves de cifrado. Plano de datos sin estado, sesión pegajosa en Redis. Prepara despliegue rodado y reinicio ordenado.

## Hoja de ruta sin glamour

| Etapa | Objetivo | Imprescindible |
|---|---|---|
| MVP | Validar con un equipo | Streaming, token cliente, un upstream |
| Beta interna | Uso compartido pequeño | Canales, mapeo de modelos, límites, logs |
| Beta pública | Seguro para externos | Multiusuario, cobro, presupuestos, pool, consola |
| Producción | Operación estable | HA, alertas, auditoría, backups, carga, cumplimiento |

## Para pensar

1. ¿Qué tres módulos faltan entre tu prototipo y una beta pública?
2. Si un plugin vence o crashea, ¿cómo lo aíslas?
3. Tras hot reload en varios nodos, ¿cómo confirmas que todos coinciden?

::: details Una capa más: trampas de plugins y hot reload

El hot reload necesita validación de schema y comparación de versión; lo peor es mitad nuevos y mitad viejos. Ejecuta plugins en proceso separado o sandbox con límites de CPU, memoria y salida de red, y registra su ejecución en el log. Los plugins asíncronos necesitan retry, idempotencia y consulta de estado; no los dispares y olvides.
:::
