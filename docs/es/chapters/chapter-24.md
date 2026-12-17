---
title: "Capítulo 24: Conciliación financiera y optimización de costes"
seoTitle: "Calculadora de costes de LLM: tokens y caché"
description: "Estima el gasto mensual a partir de tarifas de entrada y salida, volumen y aciertos de caché. Compáralo con la factura."
---

# Capítulo 24: Conciliación financiera y optimización de costes

El jefe pregunta cuánto se gastó en IA este mes. Abres el panel del proveedor y ves un total; cuando pregunta qué producto gastó, no hay respuesta.

El gateway deja registro de cada llamada. Pero ver la factura es solo el paso uno: la conciliación asegura que las cuentas cuadran, la atribución dice quién gastó y routing, caché y eliminación de desperdicio ahorran de verdad.

<DemoFrame src="/demos/cost-calculator.html" title="Demo interactiva · Capítulo 24" height="620px" />

## Calcula el coste de una petición

- Coste por petición = tokens de entrada × precio + salida × precio + caché/herramientas.
- Coste por función = coste total / volumen de la función (sesión de soporte, búsqueda).
- Coste por cliente y margen = ingresos − coste directo de modelo − infraestructura.

Ejemplo: 2000 de entrada y 500 de salida a $2/1M y $8/1M: `2000*2e-6 + 500*8e-6 = $0.008`. Menos de un céntimo por llamada; un millón son 8000 dólares.

## Conciliar gateway y proveedor

Alinea definiciones (entrada/salida/caché/razonamiento, imagen/audio, UTC o local, impuestos). Exporta detalle: ID, canal, clave, modelo, tokens, coste, request ID upstream. Agrega por canal, modelo y fecha; compara absoluto y porcentual. Causas: logs faltantes, deriva de estimación, precios viejos, doble cobro por retry, subida del proveedor no aplicada. Avisa al superar umbral y cierra con ajuste.

## Las tres palancas de ahorro

**Routing**: modelos pequeños para lo simple, canales baratos para lotes, respaldo para desastres. No todo merece el modelo caro.

**Caché**: exacta, semántica y prompt cache upstream; prefijos estables para más aciertos. Las preguntas repetidas ahorran mucho.

**Matar desperdicio**: quitar duplicados, limitar contexto, reducir turnos de agente sin sentido y poner timeouts. Muchas veces el problema no es el precio unitario, son llamadas raras.

## Atribuir uso a equipos, clientes y funciones

Lleva metadatos: `tenant_id`, `team_id`, `project_id`, `feature`, `customer_id`. El gateway los escribe en logs y agrega informes. Como vienen de tokens o cabeceras, aplica allowlist y límite de longitud para no explotar la cardinalidad.

## Presupuestos antes de pasarse

Aviso suave (80%) y tope duro (100%) que rechaza o pide aprobación; ventanas diaria/mensual y por modelo/equipo. Presupuesto es dinero; cuota es tokens/requisiciones. No mezcles libros.

## Un caso pequeño

Una empresa de 50 personas solo veía un bloque de gasto AI en la nube. Tras el gateway hizo tres cosas: etiquetar peticiones con departamento y función, revisar el ranking mensual y activar caché para soporte repetido. Meses después el coste se dividía en cinco departamentos, las preguntas repetidas bajaron ~30% de llamadas upstream y descubrieron a un equipo usando el modelo más caro para traducir; cambiarlo redujo la factura.

## Para pensar

1. Calcula el coste de una petición típica de tu producto.
2. Si el gateway difiere 5% del proveedor, ¿qué orden de investigación sigues?
3. Diseña un presupuesto mensual: aviso al 80%, bloqueo al 100%.

::: details Una capa más: informes y atribución

Particiona los informes por tiempo para evitar escaneos completos; a gran volumen separa agregados y detalle. Trata las etiquetas de atribución como no confiables: allowlist y longitud. La comprobación de cerca del límite debe ser atómica (descuento atómico o lock). Precio al cliente y coste interno son libros distintos.
:::
