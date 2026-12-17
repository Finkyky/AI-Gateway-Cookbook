---
title: "Capítulo 22: Casos de estudio reales"
seoTitle: "Casos de arquitectura: plataforma interna y SaaS"
description: "Compara el acceso interno con un servicio para clientes y observa cómo cambian el aislamiento y la medición del consumo."
---

# Capítulo 22: Casos de estudio reales

Las mismas piezas cambian según el negocio. Al leer un caso lleva tres preguntas: ¿cómo fluyen las peticiones?, ¿dónde vive el estado?, ¿cómo retrocede el fallo?

<DemoFrame src="/demos/case-studies.html" title="Demo interactiva · Capítulo 22" height="620px" />

## 1. Entrada interna unificada

Cada departamento llama a su modelo y nadie explica la factura. El gateway centraliza, conecta SSO/OIDC, asigna presupuesto, audita y enmascara datos sensibles. Los alias evitan memorizar nombres de proveedor. Importan presupuesto y permisos; mide coste por persona, uso, errores y TTFT.

## 2. Redundancia multiproveedor y ahorro

Un modelo con dos o tres proveedores: fallback automático, modelos baratos para lo simple, caché para repetido. Lo difícil es clasificar errores y presupuestar reintentos; si el principal falla y los retries tumban al respaldo, mejor no reintentar tanto. Compara calidad y precio con tráfico real.

## 3. Plataforma de relay (New API)

Expone muchos modelos como API compatible OpenAI, emite tokens, cobra por uso y ofrece recargas y planes. Bajo el capó, New API (Go + React + MySQL/PG + Redis + ClickHouse opcional). Interesan prioridad/peso, multi-clave, afinidad, multiplicadores, planes y códigos de canje. Respeta las obligaciones AGPLv3.

## 4. Pool de suscripciones (Sub2API)

Cuentas de suscripción Claude/OpenAI/Gemini/Grok convertidas en API compartida. Go + Vue + PostgreSQL + Redis con pool de cuentas, sesión pegajosa, concurrencia por usuario/cuenta y pagos integrados. Aprende 401 fuera de scheduling, 403 fallo de permiso, 429 enfriamiento, dos capas de slots y grupos por plataforma.

Pero el propio README avisa de posible violación de términos upstream. El libro lo usa para enseñar scheduling, no para evadir controles; úsalo solo cumpliendo leyes y términos locales.

## 5. Gateway empresarial (Rainway)

Kubernetes multiclúster con control/datos separados, scheduling y observabilidad. API de control + Dashboard, BFE de datos, Conf Agent con hot reload, EPP multiclúster, Log Reader → Kafka → Doris → Grafana. Vigila latencia de configuración, éxito entre clústeres y completitud de observabilidad. Tiene routing ponderado de claves, precio/RMB quota y fallback.

## 6. Aplicaciones de alta concurrencia

Soporte, búsqueda y agentes con mucho tráfico, streams largos y picos. Réplicas sin estado, Redis para límites y slots, pools de conexión, caché templada y canales de respaldo. Escala por conexiones activas, separa TTFT del total, aplica backpressure a clientes lentos y cancela upstream al desconectar.

## 7. Clúster privado de LLM

GPUs propias con vLLM u Ollama y una entrada con cuotas. Al frente auth y cobro; detrás varios endpoints elegidos por GPU o modelo (algo tipo EPP). Cuida salud de inferencia, colas y timeouts, routing, cobro interno y auditoría privada. Métricas: espera en cola, uso de GPU, TTFT, memoria y concurrencia.

## 8. SaaS multiinquilino

Cada cliente con empleados, permisos, presupuesto y logs. `tenant_id` atraviesa el modelo de datos y todo lleva tenant: auth, límites, cobro, caché, logs y permisos de herramientas. Separa admin de plataforma y admin de tenant. Lo más temido: un dashboard que olvida filtrar por tenant.

Cinco productos reales más: de proxy a operación

Los ocho escenarios anteriores trataban de cómo construir. Esta sección mira cinco productos ya publicados y qué convirtieron en capacidad de producto. Todo cambia rápido; confirma los detalles en su documentación oficial.

### 9. Cloudflare AI Gateway: un plano de control de IA en el edge

Cloudflare coloca AI Gateway en su red edge: normalmente basta cambiar un endpoint para llegar a varios proveedores, y su lista oficial incluye caché, límites, reintentos, fallback de modelo, analítica/logs y guardrails. Encaja si ya usas Cloudflare y quieres entrada unificada y observabilidad rápido; el costo es que el tráfico pasa por un edge de terceros.

**Aprendizaje**: Observabilidad, caché, límites y fallback pertenecen a un mismo plano de control, no repartidos por el código de la app.

Referencias：[1](https://developers.cloudflare.com/ai-gateway/features/)

### 10. Vercel AI Gateway: acceso a modelos pegado al despliegue

Vercel AI Gateway conecta routing multiproveedor, observabilidad y su AI SDK para que equipos frontend/full-stack llamen modelos desde un endpoint y vean peticiones, latencia, errores y coste en la plataforma. Encaja en apps ya desplegadas en Vercel; si los datos deben quedarse en tu centro de datos, evalúa primero el límite.

**Aprendizaje**: Un gateway no es middleware aislado: conectado al SDK, la consola y el cobro, la experiencia del desarrollador mejora mucho.

Referencias：[1](https://vercel.com/i/vercel-ai-gateway-vs-openrouter)

### 11. OpenRouter: convertir la elección de proveedor en routing vivo

OpenRouter atiende un mercado donde un modelo lo ofrecen muchos proveedores: combina precio, throughput, latencia, fiabilidad y disponibilidad para enrutar, y permite ordenar por precio/throughput/latencia, restringir proveedores y usar fallback. Su valor no es solo agregar modelos: convierte el coste de routing en una decisión continua.

**Aprendizaje**: No enrutes solo por precio unitario: incluye reintentos, espera y fallos. Mantén la decisión explicable y permite volver atrás a mano.

Referencias：[1](https://openrouter.ai/docs/guides/routing/provider-selection)

### 12. Alibaba Cloud AI Gateway: un centro de tráfico de IA del cloud

Alibaba Cloud AI Gateway reúne acceso unificado, límites por token/petición/concurrencia, caché exacta con Redis y semántica con DashVector, filtrado de datos sensibles y auditoría en una capa. Encaja si ya estás en Alibaba Cloud y quieres las llamadas a modelos bajo gobierno empresarial.

**Aprendizaje**: Caché, límites, seguridad de contenido y auditoría pueden compartir una entrada; documenta cómo acierta e invalida la caché semántica.

Referencias：[1](https://www.aliyun.com/product/api-gateway/ai-gateway) · [2](https://help.aliyun.com/zh/api-gateway/ai-gateway/user-guide/ai-cache-1)

### 13. Tencent Cloud AI Gateway: servicios de modelo como recursos con ciclo de vida

Tencent Cloud AI Gateway cubre acceso empresarial multimodelo: gestión de servicios, entrada unificada, routing, failover, claves, cuota y estado de salud. Encaja si ya usas Tencent Cloud o una base cloud-native y quieres las llamadas de IA dentro del gobierno de tu gateway actual.

**Aprendizaje**: Un servicio de modelo no es una tabla de URLs: es un recurso con salud, cuota, timeout y estado de clave.

Referencias：[1](https://cloud.tencent.com/document/product/1826/134801)

### Cinco preguntas para compararlos

1. ¿Resuelve sobre todo “entrar” u “operar”?
2. ¿Se puede dividir la factura por token, modelo, tenant y canal?
3. ¿Caché y límites son globales o configurables por tenant/modelo/clave?
4. Si falla el routing, ¿explica la decisión y permite volver atrás manualmente?
5. Si los datos pasan por un tercero, ¿están claros logs, redacción y retención?

## Para pensar

1. Elige un caso y dibuja ruta de petición y almacenamiento de estado.
2. Escribe un aviso de cumplimiento para el caso 4.
3. Diseña la matriz de pruebas de carga para el caso 6.

::: details Una capa más: qué debe incluir un caso

Diagrama, configuración clave (canales/rutas/límites/cobro), capacidad y métricas, plan de fallos, trampas y notas de cumplimiento. Solo un diagrama no es un caso: el lector quiere saber «por qué así» y «qué pasó en el incidente».
:::
