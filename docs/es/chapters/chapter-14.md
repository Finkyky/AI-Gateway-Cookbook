---
title: "Capítulo 14: MCP y gateways de agentes"
seoTitle: "MCP y agentes: permisos para ejecutar herramientas"
description: "¿Quién autoriza una acción propuesta por un modelo? Sigue la comprobación de permisos y el registro de auditoría."
---

# Capítulo 14: MCP y gateways de agentes

Antes el modelo solo «hablaba». Ahora «hace»: consulta bases, envía correos, crea tickets, ejecuta comandos.

Con la capacidad sube el riesgo. Un mensaje en el chat puede hacer que el modelo llame a una herramienta de borrado; una instrucción oculta en una web puede filtrar datos internos. El gateway debe gobernar no solo lo que el modelo dice, sino a qué puede tocar.

<DemoFrame src="/demos/mcp-tools.html" title="Demo interactiva · Capítulo 14" height="620px" />

## Qué es MCP

MCP (Model Context Protocol) es un protocolo común para que los clientes de modelos se conecten a servidores que exponen herramientas, recursos y prompts. Los transportes habituales son stdio y HTTP.

Un gateway MCP se pone entre cliente y servidor y gestiona registro, autenticación, permisos por herramienta, límites, auditoría y traducción de protocolo.

## Permisos hasta «qué clave puede llamar a qué herramienta»

Verificar «este usuario puede llamar al modelo» no basta. Un token de solo lectura no debe poder borrar la base:

```json
{
  "token": "sk-tenant-a-readonly",
  "allowed_tools": ["docs.search", "docs.read"],
  "denied_tools": ["db.delete", "mail.send"],
  "require_approval": ["db.write"]
}
```

Controla al menos por tenant, rol y clave. Para escrituras, pagos y mensajes añade aprobación humana.

## Qué añade un gateway de agentes

El agente necesita identidad propia, no la cuenta de un empleado; una cadena de delegación trazable («qué usuario pidió a qué agente llamar a qué herramienta»); aprobación para herramientas peligrosas; autenticación, auditoría y límites en tráfico A2A; y presupuesto por agente o tarea.

Cuatro capas: gateway LLM (modelo, ruta, tokens, cobro, caché), gateway MCP (registro, permisos, llamadas), gateway de agentes (identidad, A2A, aprobación, auditoría) y gateway API (HTTP común). Las fronteras se mezclan; Bifrost, LiteLLM, AISIX y Portkey ya traen MCP.

## Esbozo de proxy mínimo

```text
Cliente → Gateway /mcp
  ├─ validar token → mapear tenant
  ├─ comprobar allowed_tools
  ├─ reenviar al MCP Server
  └─ registrar tool_name, hash de args, estado, latencia
```

stdio sirve para local; HTTP para compartir remoto. Maneja session ID, reconexión y timeout. Las listas de herramientas suelen inyectarse en el prompt, así que puedes recortar las que este tenant no debe ver.

## Para pensar

1. ¿Por qué «poder llamar a un modelo» no implica «poder llamar a todas las herramientas»?
2. Diseña un flujo de aprobación para una herramienta peligrosa: ¿qué campos mínimos registra?

::: details Una capa más: relación con el gateway de modelos

Las respuestas de herramientas pueden ser enormes; limita tamaño y campos sensibles. Llamadas multi-paso deben formar un trace completo ligado a la petición padre y al presupuesto. Un upgrade de MCP puede cambiar el schema; validar y cachear compatibilidad evita caídas.
:::
