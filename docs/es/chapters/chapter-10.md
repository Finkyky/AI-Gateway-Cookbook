---
title: "Capítulo 10: Caché — no pagues dos veces"
seoTitle: "Caché exacta y semántica para respuestas de IA"
description: "¿Se puede reutilizar una respuesta si cambia la pregunta? Compara la clave de caché, el umbral de similitud y los falsos aciertos."
---

# Capítulo 10: Caché — no pagues dos veces

Primer día del sistema de soporte, la pregunta más común es «¿cómo reembolso?». El segundo es «quiero reembolsar, ¿qué hago?». El tercero, «explícame el proceso de reembolso». La intención es la misma y cada vez llamas al upstream y pagas.

La caché sirve para esto. Pero bajo la palabra «caché» hay tres cosas muy distintas.

| Tipo | Qué guarda | Quién | Cómo ahorra |
|---|---|---|---|
| Caché exacta | Respuesta completa de una petición idéntica | Gateway | Omite la llamada upstream |
| Caché semántica | Respuesta a preguntas parecidas | Gateway + búsqueda vectorial | Omite upstream si acierta |
| Prompt cache upstream | Cálculo de prefijos de entrada | Proveedor | Descuenta la parte cacheada |

<DemoFrame src="/demos/cache.html" title="Demo interactiva · Capítulo 10" height="620px" />

## Caché exacta: define «idéntica» con cuidado

«Idéntica» no es obvio: mismo texto con distinto system prompt, temperatura o herramientas puede dar otra respuesta. La clave debe incluir:

`modelo + tenant/grupo + system prompt + mensajes + temperature/top_p + herramientas + formato de salida`

```text
cache_key = sha256(tenant_id | model | sorted_params | canonical_json(messages) | tools_hash)
```

Tres detalles: el tenant debe ir en la clave o hay fuga; normaliza orden, espacios y campos ausentes; las peticiones en streaming suelen guardarse solo al terminar.

## TTL y versiones

El TTL depende del caso: conocimiento caduca en minutos; texto fijo aguanta un día. Si cambia el modelo o el system prompt, invalida la caché: sube la versión de la clave o borra por prefijo. Pon un límite de entradas para no llenar la memoria.

## Caché semántica: potente y arriesgada

Se embebe la pregunta y se busca similitud sobre el umbral. El riesgo es «suena parecido, respuesta distinta»: clima de Madrid y de Barcelona están cerca en el vector, pero la respuesta no. Ajusta el umbral offline, usa canary, filtra por modelo, tenant y parámetros; desactiva o pide confirmación en salud, finanzas o ejecución de código; guarda ejemplos de «acierto con mala respuesta» para ajustar.

## ¿Se puede cachear streaming?

Sí, pero solo respuestas completas. Busca al inicio; si acierta, reproduce como SSE. Si falla, haz streaming normal y guarda al terminar. Nunca guardes media respuesta tras un corte.

## El suelo de privacidad

Claves y valores no cruzan tenants. No loguees prompts crudos ni contenido de caché; si depuras, enmascara. Datos sensibles o personales no se cachean por defecto. No es optimización, es un piso.

## Para pensar

1. ¿Por qué `temperature=0.7` y `0.1` no deben compartir clave de caché?
2. Si diseñas caché semántica, ¿qué filtros pondrías para evitar falsos aciertos?

::: details Una capa más: caché y cobro

Un acierto también deja log con marca hit, pero no cobra tokens del upstream; cobrar tarifa del gateway es decisión de negocio. El resultado semántico caduca con actualizaciones del modelo: guarda metadatos de modelo/versión. El prompt cache upstream necesita prefijos estables (system primero, dinámico detrás), cuidado si el gateway reordena mensajes. Mira la tasa de acierto por tenant, modelo y tipo, o no sabrás si ganas dinero.
:::
