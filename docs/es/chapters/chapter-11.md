---
title: "Capítulo 11: Facturación y contabilidad"
seoTitle: "Facturación de API: reservas, liquidación y reembolsos"
description: "Sigue el importe desde la estimación inicial hasta el cobro real y comprueba cómo evitar que se liquide dos veces una petición."
---

# Capítulo 11: Facturación y contabilidad

«Solo usé 3000 tokens, ¿por qué me cobraron tanto?»
Todo negocio de IA recibe este ticket. Si las cuentas son borrosas, el usuario no escucha la arquitectura: piensa que lo estafaste.

El gateway está en la entrada y ve modelo, entrada, salida y canal, así que es la cabina de peaje natural. Lo importante no es cobrar, es calcular bien.

<DemoFrame src="/demos/billing.html" title="Demo interactiva · Capítulo 11" height="620px" />

## Fija las unidades

No guardes dinero en float: un error decimal tiene a soporte ocupado toda la tarde. Lo común es un `quota` entero interno y convertir a moneda al mostrar.

En New API, 1 USD = 500 mil quota (0.000002 USD por unidad). Hay ratio base de modelo, completion ratio para salida, cache ratio para caché y multiplicadores de grupo y token. Lo complejo puede ser una expresión escalonada. Los modos de precio son ratio por token, precio fijo por llamada y expresiones escalonadas.

## Una petición puede usar varios tipos de token

Entrada, salida, lectura/escritura de caché, imagen, audio y razonamiento con precios distintos. Lee cada campo de `usage`; no sumes todo y multipliques por una tarifa. Si falta `usage`, estima con tokenizer y márcalo.

## Reservar, ejecutar, liquidar

```text
1) pre-consume: comprobar saldo → reservar por coste máximo
2) execute: llamar upstream y reunir usage
3) settle: cobrar/ajustar por uso real
   si falla o se cancela → refund de la reserva
```

La reserva debe ser atómica y la liquidación/reembolso idempotentes. En streaming `usage` llega al final; sin reservar por la salida máxima, la concurrencia deja saldo negativo. WebSocket reserva por ventana de sesión.

## No cobrar dos veces en concurrencia

Cada petición lleva un `request_id` único como clave de idempotencia. Descuenta con transacción/bloqueo o Lua de Redis. Estado `pending → settled / refunded`; la compensación reintenta solo lo que corresponde.

## Conciliación: factura del gateway vs del proveedor

Alinea definiciones (entrada/salida/caché/razonamiento, imagen/audio, ventana horaria, impuestos), exporta detalle con ID, canal, modelo, tokens, coste y request ID upstream, agrega por día y avisa si la diferencia supera el umbral. Causas: logs faltantes, error de estimación, tabla de precios vieja o doble cobro por retry.

## Para pensar

1. ¿Por qué reservar por salida máxima? ¿Qué pasa si estimas por la media?
2. La factura del proveedor es 8% mayor. ¿En qué orden investigas?

::: details Una capa más: instantánea de precio y compensación

El precio cambia; las peticiones históricas se calculan con el precio del inicio, así que guarda una instantánea en el log. La reserva puede usar Redis + escritura asíncrona o transacción DB. Al acumular usage en streaming distingue incremento de total. Las liquidaciones fallidas van a dead-letter queue con reintentos de compensación.
:::

## Laboratorio: pre-consumo, liquidación y reembolso

El código está en labs/billing. Ejecuta las pruebas y añade débitos concurrentes, cobro/rollback si el coste real supera la reserva e idempotencia del libro.

~~~bash
node labs/billing/test.mjs
~~~

Consejo: usa importes enteros y responde siempre “¿qué pasa si esto se ejecuta dos veces?”.

Código:[labs/billing](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/billing)
