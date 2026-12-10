# Informe técnico y estado del proyecto — Formulario docente

**Fecha de revisión:** 8 de diciembre de 2026, hora de Perú.  
**Ubicación del proyecto:** `C:\Valana-Pruebas\benjamin-cueva\valana-comercial\formulario-docente`  
**Estado:** MVP funcional en local; **no desplegado ni conectado a una agenda compartida**.  
**Propósito de este documento:** ofrecer a ChatGPT y al equipo el contexto real del código para planificar la integración y el despliegue. Este informe describe la implementación observada; no autoriza ni ejecuta el despliegue.

## 1. Resumen ejecutivo

Se construyó una landing de una sola página para docentes. Recoge identificación, siete preguntas de diagnóstico con una ruta condicional, permite elegir un horario en diciembre de 2026 y muestra una confirmación final. La experiencia es conversacional: se ve una pregunta por vez y no hay recargas entre pasos. La reserva se registra **solo en el navegador actual** mediante un adaptador simulado. No existe servidor de reservas, agenda compartida, Google Sheets, envío de WhatsApp ni recordatorio automático.

La interfaz se ha refinado de forma iterativa para móviles: tipografía editorial, colores negro/blanco cálido/naranja, opciones compactas, botones accesibles, footer fijo donde hace falta, transición entre pantallas y desplazamiento guiado hacia campos condicionales, horarios y resumen. Las preguntas de selección única **requieren pulsar «Siguiente»** después de elegir; no avanzan automáticamente.

**Advertencia para la planificación:** la interfaz pública ya no muestra etiquetas de «demostración», pero la implementación continúa siendo una simulación local. La pantalla final dice que se escribirá al docente por WhatsApp antes de su clase; esa comunicación **no está implementada**. No publicar esta versión como sistema real sin resolver esas diferencias.

## 2. Alcance y recorrido actual

1. **Bienvenida:** marca «Sesión gratis», nombre Benjamín Cueva, explicación, estimación «1–2 minutos aprox.» y botón Comenzar.
2. **Identificación:** nombre completo y WhatsApp obligatorios. El teléfono aparece con `+51` inicial editable, acepta números internacionales y usa teclado telefónico móvil. No se envía nada aquí.
3. **P01:** nivel y área docente, texto obligatorio.
4. **P02:** experiencia con IA, selección única: Nunca; Algunas veces; Frecuentemente en mi trabajo; Solo ChatGPT; He utilizado otra herramienta de IA. Esta última abre un campo para indicar cuál, actualmente opcional.
5. **P03:** actividades que desea facilitar, selección múltiple. «Aún no lo sé» es excluyente. «Otra actividad» abre un campo de texto opcional. Debe seleccionarse al menos una opción.
6. **P04 y P05, si corresponden:** frecuencia y tiempo dedicado a las actividades concretas. La redacción cambia según las actividades elegidas. Se omiten cuando P03 no identifica una tarea medible, por ejemplo «Aún no lo sé» u «Otra actividad» sin texto.
7. **P06:** programas usados, selección múltiple opcional y campo opcional para otros programas.
8. **P07:** expectativas de aprendizaje, texto opcional; se puede elegir fecha o pulsar Omitir. Ninguna de estas acciones envía aún la reserva.
9. **Reserva:** calendario de diciembre de 2026, elección única de fecha y horario, resumen y botón «Confirmar mi sesión». Solo aquí se llama a `submitBooking`.
10. **Pantalla final:** aparece tras una respuesta exitosa del adaptador; muestra «Reserva registrada», «¡Tu clase personalizada está lista!», fecha/hora y un mensaje que promete un contacto por WhatsApp antes de la clase.

**Rutas:** normal P01→P02→P03→P04→P05→P06→P07; corta P01→P02→P03→P06→P07. Antes de resolver P03, el indicador usa provisionalmente siete preguntas. Después refleja la ruta aplicable. Si cambia la actividad medida, se invalidan selectivamente P04/P05; las demás respuestas se conservan.

La navegación interna «Volver» y el botón Atrás del navegador/dispositivo utilizan entradas de `history` para regresar por el proceso. Se conservan las respuestas en memoria mientras la pestaña permanezca abierta. Una recarga pierde el borrador personal.

## 3. Stack y restricciones técnicas

| Capa | Implementación actual |
|---|---|
| Marcado | HTML5 semántico en `index.html` y vistas renderizadas desde JavaScript. |
| Estilos | CSS nativo, variables en `:root`, enfoque Mobile First, media queries, flexbox y grid. |
| Comportamiento | JavaScript puro con módulos ES nativos (`type="module"`). |
| Estado | Objeto en memoria en `js/app.js`; entradas de historial para los pasos. |
| Persistencia de prueba | `localStorage`, únicamente IDs de horario reservado e IDs opacos de operación. |
| Pruebas | `node:test` y `node:assert/strict`, incluidos en Node. |
| Servidor local | Servidor HTTP estático, por ejemplo `python -m http.server 8000`. |

No hay React, frameworks, TypeScript, bundler, dependencias npm de ejecución, CDN, fuentes remotas, base de datos, API remota ni infraestructura alojada. `package.json` solo define el proyecto como módulo privado y el comando `npm test`; no requiere `npm install` para funcionar.

El frontend propio cargado al abrir la página (HTML, CSS, JS y favicon) suma **72 726 bytes sin comprimir**, medidos en esta revisión. Las imágenes de `references/`, la documentación y las pruebas no se cargan en la aplicación. El favicon local es un SVG pequeño. Este tamaño es una medición de archivos, no una auditoría actual de rendimiento en red.

## 4. Organización de archivos

```text
formulario-docente/
├── index.html                     Documento base, encabezado, región principal y footer
├── css/styles.css                 Tokens, componentes, responsive y animaciones
├── js/app.js                      Estado, renderizado, navegación, validación de UI y reserva
├── js/questions.js                Opciones, respuestas iniciales y reglas del diagnóstico
├── js/calendar.js                 Fechas, horarios, formato y estados de disponibilidad
├── js/config.js                   Agenda provisional y constantes editables
├── js/api.js                      Adaptador asíncrono simulado de disponibilidad/reserva
├── js/validation.js               Normalización sintáctica del WhatsApp
├── assets/favicon.svg             Icono local
├── references/                    Cuatro imágenes de inspiración, no servidas por la UI
├── tests/logic.test.js            Nueve pruebas automatizadas de lógica/adaptador
├── docs/MEMORIA_FORMULARIO_DOCENTE_v1.0.0.md
├── docs/MEMORIA_FORMULARIO_DOCENTE_v1.1.0.md
├── README.md
└── INFORME_TECNICO_PARA_DESPLIEGUE.md
```

**Separación de responsabilidades:** `questions.js` contiene reglas puras; `calendar.js` calcula y presenta fechas; `config.js` concentra agenda; `api.js` es la frontera de persistencia; `app.js` coordina estado y DOM. Las vistas comparten una página; el encabezado y el footer están en HTML, y el cuerpo cambia por JavaScript.

## 5. Arquitectura y flujo de datos

```text
Docente → controles HTML → app.js (estado en memoria)
                           ├─ questions.js (rutas, opciones y textos dinámicos)
                           ├─ validation.js (WhatsApp)
                           ├─ calendar.js + config.js (fechas y horarios)
                           └─ api.js (contrato asíncrono)
                                      └─ localStorage: solo IDs de prueba
```

`app.js` llama `getAvailability({month, timeZone})` al abrir la reserva y `submitBooking(payload)` únicamente al confirmar. La UI no conoce cómo `api.js` guarda los datos; por eso puede sustituirse el adaptador manteniendo las firmas y el significado de sus respuestas/errores. La sustitución **no basta por sí sola**: también habrá que resolver la agenda real, la coordinación concurrente, la privacidad y el contacto prometido.

El estado de la UI incluye pantalla, pregunta, identificación, respuestas, disponibilidad, fecha, `slotId`, `operationId`, estado de envío y confirmación. Los datos personales **no se escriben en localStorage**. El historial del navegador registra pantalla y pregunta, no el payload personal. `crypto.randomUUID()` genera el ID opaco del intento de confirmación.

### Contrato de datos vigente

- `getAvailability({ month: 12, timeZone: 'America/Lima' })` devuelve una promesa con `slots` y zona horaria. Cada slot usa `slotId`, `date`, `startTime`, `endTime`, `timeZone` y `status` (`available`/`reserved`).
- `submitBooking(payload)` recibe `schemaVersion: 1`, `submissionId`, `teacher: {fullName, whatsapp}`, `answers` y `booking: {slotId, date, startTime, endTime, timeZone}`. Devuelve `submissionId`, `bookingId`, `slot` y `mode` cuando confirma.
- Las respuestas usan los IDs estables de `questions.js`; P02 ahora incluye `otherAiTool` y los IDs nuevos `chatgpt_only`/`other_ai`. Los valores no aplicables de P04/P05 son `null`; los textos opcionales vacíos son `''`; las selecciones múltiples vacías son `[]`.
- `BookingError` distingue `STORAGE_ERROR`, `VALIDATION_ERROR`, `SLOT_UNAVAILABLE` y `NETWORK_ERROR`. La UI conserva respuestas ante fallos y permite reintentar.
- La operación local es idempotente por `submissionId`: reintentar el mismo envío no crea una segunda reserva. `inFlight` evita dos envíos simultáneos con el mismo ID dentro de la pestaña. Esta protección no equivale a exclusión entre usuarios o dispositivos.

Antes de construir una API real conviene fijar por escrito el esquema definitivo, especialmente la nueva opción de P02 y los datos necesarios para avisos por WhatsApp.

## 6. Agenda provisional y límites del calendario

`js/config.js` define **diciembre de 2026**, zona `America/Lima`, días hábiles del **7 al 23 de diciembre**, tres turnos por día, duración de **35 minutos**, descanso de **10 minutos**, primer inicio a **15:00** y horarios de **15:00–15:35**, **15:45–16:20**, **16:30–17:05**. Se configuran inicialmente como ocupados `2026-12-08T15:00`, `2026-12-10T15:45` y `2026-12-14T16:30`. `closedDates` y `extraDates` permiten excepciones, actualmente vacías.

El calendario deshabilita fechas pasadas en hora de Lima, fechas cerradas y días sin turnos libres. Un cambio de fecha limpia el horario anterior. Un horario ocupado no se puede seleccionar. Al elegir fecha, la vista baja hacia los horarios; al elegir horario, baja al resumen. La fecha y hora no están preseleccionadas.

Esta agenda **no está confirmada como disponibilidad real**. Además, el mes está fijado a diciembre de 2026; el sistema no contempla meses siguientes ni renovación automática. Los días y horarios restantes caducarán con el paso del tiempo.

## 7. Diseño, accesibilidad y comportamiento

- Paleta base: negro `#101010`, blanco cálido `#F7F6F2`, naranja `#FF5722`; tipografía del sistema Arial/Helvetica, sin fuentes externas.
- Jerarquía editorial en bienvenida y tamaños más compactos durante las preguntas. El calendario usa siete columnas; en móvil los horarios aparecen bajo el calendario y en escritorio pueden colocarse al lado.
- Controles semánticos: `form`, `fieldset`, `label`, botones reales, mensajes de error y estados accesibles (`aria-invalid`, `aria-live`, `aria-pressed`, barra de progreso). Hay enlace para saltar al contenido y foco visible para teclado.
- Áreas táctiles objetivo de al menos 44 px. Footer fijo solo donde ayuda a completar preguntas largas, con espacio inferior para no tapar campos. Los campos condicionales se desplazan a la vista sin abrir automáticamente el teclado.
- Entrada de bienvenida de **0,45 s**; cambio entre pasos de **0,35 s**; trazo naranja de **2 s** en campos que se despliegan; movimientos y scroll respetan `prefers-reduced-motion`.
- Las preguntas de selección múltiple actualizan la selección sin recrear toda la pantalla. El envío definitivo no ocurre al responder P07.

La compatibilidad se ha orientado a navegadores modernos. El CSS usa `:has()`, `svh` y media queries de movimiento; el JavaScript usa módulos ES, `Intl`, `crypto.randomUUID()` e `history`. Antes de publicar conviene verificar los navegadores móviles concretos del público objetivo.

## 8. Infraestructura real: estado actual frente a lo necesario

**Actualmente:** basta un servidor HTTP estático para servir los archivos. No hay backend, cuentas de servicio, secretos, dominio, certificados configurados en este proyecto, automatizaciones, notificaciones, observabilidad, CI/CD ni despliegue público. No se hace ninguna petición a servicios externos. La reserva local queda asociada al perfil y origen del navegador, no se sincroniza.

**Para una reserva real:** se necesita un servicio compartido que entregue disponibilidad vigente y confirme la reserva de manera atómica. El navegador debe recibir solo los horarios y estados necesarios, nunca información de otros docentes. El servicio debe validar en servidor los datos y el horario, rechazar colisiones, conservar idempotencia por `submissionId`, guardar diagnóstico y reserva como una operación coherente y entregar un resultado comprobable. Google Sheets figura como almacenamiento previsto en la memoria; Google Apps Script es una opción, **no una decisión cerrada**. Un hosting estático por sí solo no resuelve la disponibilidad compartida ni el envío.

**WhatsApp:** actualmente solo se captura y normaliza el número. No se envía mensaje, recordatorio ni aviso automático. El texto final «te escribiremos por WhatsApp» expresa una intención futura; antes de abrir a usuarios reales debe existir un proceso manual definido y fiable o una integración implementada, o ajustarse ese texto.

**Privacidad y operación:** antes del despliegue hay que decidir finalidad y aviso de tratamiento de nombre, teléfono, respuestas y reserva; responsables, acceso, retención, borrado, manejo de errores, protección contra abuso y resguardo de secretos. No enviar credenciales de Sheets al frontend. En una hoja de cálculo deben prevenirse entradas interpretadas como fórmulas. Estas son decisiones de producción pendientes, no capacidades implementadas.

## 9. Pruebas y evidencia

En esta revisión se ejecutó `npm test` el **8 de diciembre de 2026**: **9 pruebas aprobadas, 0 fallidas**. Cubren normalización de WhatsApp, rutas normal/corta, exclusividad de P03, textos dinámicos, invalidación de respuestas dependientes, calendario y fecha de Lima, reserva simulada, idempotencia, error/reintento, resultado incierto y conflicto de horario. Las pruebas usan datos ficticios y almacenamiento simulado.

En iteraciones previas se recorrieron manualmente en Chrome local las rutas y la reserva en vista móvil, incluidos P02 con campo condicional, selección múltiple, desplazamientos, botón Atrás, confirmación y pantalla final. **Esas comprobaciones visuales no se repitieron íntegramente en esta revisión del informe.** El resultado antiguo de Lighthouse indicado en `README.md` corresponde a una vista y fecha anteriores, no certifica la versión actual. No se han validado aquí Safari, Firefox, lectores de pantalla reales, teléfonos físicos, carga concurrente ni recepción real de WhatsApp.

La prueba automatizada actual verifica reglas y adaptador, pero **no** es una suite completa de interacción, visual, accesibilidad o integración remota. El objetivo de «1–2 minutos» tampoco se ha medido con docentes reales.

## 10. Documentación y decisiones desfasadas

`README.md` y `docs/MEMORIA_FORMULARIO_DOCENTE_v1.1.0.md` conservan parte del diseño y los textos de una fase anterior. Por ejemplo, describen avance automático de P02/P04/P05 y una P02 con cuatro opciones; la interfaz actual exige «Siguiente» y tiene cinco opciones con campo condicional. También documentan mensajes visibles de demostración que después se retiraron. **Para planificar el despliegue, tomar el código actual y este informe como fotografía de implementación; contrastar cualquier requisito funcional con el usuario antes de actualizar la memoria.** No se modificaron esas memorias al generar este documento.

## 11. Decisiones que debe cerrar la planificación de despliegue

1. Agenda real: días, horarios, zona horaria, excepciones, horizonte de fechas y comportamiento después de diciembre de 2026.
2. Si la web reserva únicamente la primera clase y cómo se agenda la segunda de las dos clases gratuitas previstas.
3. Servicio autoritativo de disponibilidad y reservas, mecanismo de exclusión concurrente, persistencia definitiva y respuesta idempotente.
4. Si se utilizará Google Sheets y por qué vía segura; estructura de datos definitiva, incluido `otherAiTool`.
5. Procedimiento real para contactar al docente por WhatsApp antes de la clase y responsables de hacerlo.
6. Aviso de privacidad, gestión de datos personales, controles de acceso y retención.
7. Plataforma de hosting, dominio, HTTPS, configuración de entorno y verificación de extremo a extremo antes de abrir la web.

## 12. Ejecución local y controles para pruebas

Desde `formulario-docente/`:

```powershell
python -m http.server 8000
```

Abrir `http://localhost:8000/`. Los módulos ES necesitan HTTP; no abrir `index.html` directamente como archivo. Para las pruebas automatizadas, ejecutar `npm test` con Node instalado. No se necesita instalar paquetes.

El adaptador admite parámetros de prueba en una sesión nueva: `?demoFailure=error-once`, `?demoFailure=uncertain-once` y `?demoFailure=conflict-once`. Las reservas de prueba del navegador se eliminan con `localStorage.removeItem('docente-demo-bookings-v1')` en la consola de ese mismo origen. Estos mecanismos son solo para verificar el MVP local y no constituyen infraestructura de producción.
