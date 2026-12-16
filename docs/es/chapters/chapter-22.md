---
title: "Capítulo 22: Casos de estudio reales"
description: "No admires lo bonito del diagrama. Mira cómo fluyen las peticiones, dónde está el estado y cómo retrocede el fallo."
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

## Para pensar

1. Elige un caso y dibuja ruta de petición y almacenamiento de estado.
2. Escribe un aviso de cumplimiento para el caso 4.
3. Diseña la matriz de pruebas de carga para el caso 6.

::: details Una capa más: qué debe incluir un caso

Diagrama, configuración clave (canales/rutas/límites/cobro), capacidad y métricas, plan de fallos, trampas y notas de cumplimiento. Solo un diagrama no es un caso: el lector quiere saber «por qué así» y «qué pasó en el incidente».
:::
