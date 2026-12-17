---
title: "Capítulo 1: ¿Qué es un gateway de IA?"
seoTitle: "¿Qué es un gateway de IA y cuándo hace falta?"
description: "Sigue una petición para ver dónde se elige el modelo y se calcula el coste. Compara un gateway con el acceso directo a la API."
---

# Capítulo 1: ¿Qué es un gateway de IA?

Lunes por la mañana. Xiaowang abre el portátil y el chat del equipo ya está ardiendo.

Soporte dice que las respuestas de IA van lentas y dos clientes están esperando. Operaciones pregunta: «¿Quién pegó la API key en la documentación?». Y el jefe reenvía un mensaje: «¿Cuánto gastamos en IA este mes y qué producto gastó más?». Xiaowang abre cuatro paneles de proveedores, descarga cuatro facturas y ninguna dice qué equipo gastó qué.

No es una broma. Muchos equipos empiezan con una clave y un script. Todo va bien hasta que hay más proyectos, más personas y más proveedores. Entonces aparece el caos: claves copiadas por todas partes, una caída de un proveedor que tumba todo, facturas ilegibles y ninguna forma de rastrear una clave robada.

Los gateways de IA nacen por ese caos.

Piensa en uno como la recepción de una empresa. Todos entran por la misma puerta. La recepción verifica quién eres, a qué departamento puedes ir y cuántas visitas te quedan. Si el departamento A está ocupado, te manda al B; si está cerrado, busca otro. Y registra lo que consumió cada visita para cuadrar las cuentas a fin de mes.

En términos técnicos, una petición recorre algo así:

```text
Cliente
  ↓
[ Gateway de IA ]
  Autenticación → Límite → Enrutamiento → Pool de claves → Protocolo
  ↓
  Cobro, logs y métricas
  ↓
Proveedores (OpenAI / Anthropic / Gemini / modelos propios…)
```

La demo de abajo te deja recorrer el flujo y probar escenarios de 429, clave inválida y error 5xx del upstream.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: el viaje de una petición por el gateway" height="720px" />

## En qué se diferencia de otras piezas

Un gateway API normal maneja HTTP genérico, pero no entiende tokens, modelos ni prompts. Un wrapper SDK vive dentro de cada aplicación: cada una lleva su propia clave y no hay cuotas, auditoría ni failover centrales. Un router de modelos solo decide a qué modelo ir; es mucho más estrecho.

En corto: **un gateway normal gestiona peticiones; un gateway de IA también gestiona tokens, modelos, dinero y proveedores.**

## Dónde está el valor real

- **Entrada única**: una API fuera, muchos proveedores dentro; absorbe las diferencias de protocolo.
- **Protección de claves**: quién puede llamar, a qué modelos, desde qué IPs; la clave real no sale del gateway.
- **Control de uso**: límites de peticiones, tokens, concurrencia y cuota diaria.
- **Decidir el camino**: elegir modelo, canal y clave; cambiar de ruta automáticamente si algo falla.
- **Cuentas claras**: facturación por token, reserva previa, liquidación, reembolso y trazabilidad por petición.
- **Rastro y defensa**: logs, métricas, auditoría, ocultación de PII y moderación.

## Cuándo no complicarte

Si eres una persona escribiendo un script con una clave, llamar a la API oficial es lo más simple. Si el producto está validando y hay poco tráfico, construir un backend de cobro primero es exceso.

Las señales para adoptar un gateway: varios proyectos comparten claves, quieres redundancia entre proveedores, alguien empieza a pedir costes por equipo, preocupa el abuso de cuota o necesitas auditoría.

## Tres formas de tenerlo

Código abierto autoalojado (LiteLLM, Bifrost, New API, One API, Sub2API, Rainway AI Gateway, Higress), SaaS gestionado (Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Portkey) y funciones de IA dentro de plataformas existentes (Azure API Management, plugins de Kong/APISIX).

La elección depende de si los datos pueden salir, si tienes equipo de operaciones y cuánta personalización necesitas.

## Dos preguntas frecuentes

«¿Añadir un gateway hace más lentas las peticiones?» Bien implementado, el coste de reenvío es pequeño; la caché y el failover suelen mejorar la estabilidad. Lo que realmente duele es meter lógica síncrona pesada en cada petición.

«¿Ya soy seguro con un gateway?» No. Bloquea accesos no autorizados y abuso de cuota, pero no resuelve por sí solo la inyección de prompts, el cumplimiento de contenido ni las alucinaciones.

## Para pensar

1. ¿Cuántas claves de modelo usa tu equipo? ¿Alguien puede explicar el gasto del mes pasado en cinco minutos?
2. Si tu proveedor principal cae cuatro horas mañana, ¿qué pasa con tu producto?
3. Elige las dos capacidades que más te duelan y piensa cómo las resuelves hoy.

::: details Una capa más: por qué un gateway API normal no basta

El tráfico LLM rompe los gateways genéricos de cuatro maneras: las respuestas son streaming por defecto y pueden durar decenas de segundos; el coste está dentro de los tokens, no en el número de peticiones; el mismo prompt devuelve cosas distintas y necesita moderación; y cada proveedor cambia campos, códigos de error y eventos de streaming.

Por eso el ecosistema de 2026 se divide en proxies multiproveedor como LiteLLM/Bifrost/Portkey, plugins de Kong/APISIX/Higress/Envoy, sistemas de relay y pools como New API/One API/Sub2API, y arquitecturas de plano de control/datos como Rainway sobre BFE.
:::
