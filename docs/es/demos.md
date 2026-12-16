# Demos interactivas

Cada demo es una página HTML/CSS/JS autónoma sin backend. Puedes usarla aquí o abrirla en otra pestaña con el botón de arriba a la derecha. La interfaz interna de las demos admite chino, inglés, chino tradicional, japonés, coreano, español y portugués.

## 1. El viaje de una petición por el gateway

Observa autenticación, límites, routing, pool de claves, traducción de protocolo, llamada upstream y logs de cobro. Cambia a «429», «clave inválida» o «5xx upstream» para ver retry y cambio de ruta.

<DemoFrame src="/demos/gateway-journey.html" title="Demo: el viaje de una petición por el gateway" height="720px" />

## 2. Una frase, varios protocolos

Cómo se escribe el mismo prompt en OpenAI Chat, OpenAI Responses, Anthropic Messages y Gemini. Edita las entradas y el cuerpo cambia en vivo.

<DemoFrame src="/demos/protocol-adapter.html" title="Demo: adaptador de protocolos" height="640px" />

## 3. Programador de pool de claves

Tres claves, varias estrategias y escenarios de fallo. Pulsa «Enviar petición» y observa round robin, saltar claves en enfriamiento, retry y registro de fallos.

<DemoFrame src="/demos/key-pool.html" title="Demo: programador de pool de claves" height="680px" />
