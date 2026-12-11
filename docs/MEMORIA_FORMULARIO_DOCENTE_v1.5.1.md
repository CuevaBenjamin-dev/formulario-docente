# Memoria del proyecto — Diagnóstico y reserva de sesiones IA para docentes

- **Versión:** 1.3.0
- **Fecha de consolidación:** 2026-12-10 (America/Lima)
- **Estado:** consultas y reservas ficticias autorizadas verificadas contra Google Sheets mediante el Worker local. Sin despliegue público. Ver sección 18 para el estado actual.
- **Documento base:** `ESPECIFICACION_FORMULARIO_DOCENTE.md`, más las decisiones posteriores de esta conversación.
- **Uso:** fuente de verdad funcional y técnica para el usuario, ChatGPT y Codex. Esta versión sustituye las instrucciones incompatibles del documento base. El historial y las propuestas no validadas permanecen identificados como tales; la evidencia de implementación figura en la sección 16.

## 1. Objetivo, alcance y prioridades

Construir una landing page de una sola página para diagnosticar necesidades de docentes y reservar una sesión de aprendizaje de inteligencia artificial. El programa contempla dos sesiones gratuitas, individuales y en vivo, de 35 minutos cada una. Se busca conocer el contexto del docente, su experiencia con IA, sus necesidades, carga de trabajo, programas habituales y expectativas, para personalizar las sesiones y detectar oportunidades de reducción de tiempo, practicidad y calidad educativa. Las respuestas sobre carga de trabajo son aproximaciones, no evidencia de ahorro real ni de frustración.

**Decisiones confirmadas por el usuario:**
- Mobile First; responsive básico para tablets, laptops y escritorio.
- HTML5, CSS nativo y JavaScript puro; ningún framework ni librería necesaria en ejecución. Una sola página sin recargas entre pasos.
- Estilo moderno minimalista, con dirección editorial inspirada en cuatro imágenes de referencia compartidas.
- Una pregunta de diagnóstico a la vez; siete preguntas definidas con lógica condicional. Sin cronómetros, cuentas regresivas ni preguntas de diagnóstico adicionales.
- Identificación previa: nombre y apellido, número de WhatsApp.
- Calendario de diciembre con selección de fecha y un rango horario. Los horarios reservados deben quedar indisponibles para otros docentes en la versión real.
- Al finalizar, pantalla de agradecimiento.
- Primero implementar y probar en local. Después integrar Google Sheets, y finalmente desplegar. No conectar servicios externos, configurar credenciales ni publicar en esta fase.

**Objetivos y propuestas aún no validados:** tiempo de 1–2 minutos para el diagnóstico (no prometer ese tiempo para el flujo completo con identificación y reserva); desempeño fluido, peso propio objetivo <100 KB sin comprimir, sin fuentes remotas, sin animaciones decorativas, sin llamadas a servicios durante las preguntas. La meta de duración se verificará con docentes reales. La reserva de la primera sesión únicamente y coordinación de la segunda por WhatsApp es la propuesta de trabajo, pendiente de confirmación.

## 2. Flujo general y pantalla de bienvenida

Bienvenida → identificación → P01 → P02 → P03 → P04/P05 si aplican → P06 → P07 → calendario y horario → confirmar → agradecimiento.

- Una pregunta visible a la vez, sin rutas externas. Fecha y horario pueden compartir una pantalla. La confirmación explícita puede quedar en esa misma pantalla para evitar un paso redundante.
- Todas las pantallas intermedias deben permitir volver y conservar el estado relevante. Desde P01 regresar a identificación; desde identificación regresar a bienvenida. Desde calendario regresar a P07. Desde agradecimiento no reenviar accidentalmente.

Textos de bienvenida (conservar del documento base):
- Título: ¡Personalicemos tu primera sesión!
- Descripción: Quiero conocer un poco sobre tu trabajo para preparar una clase que realmente te sea útil.
- Texto de apoyo adaptado al nuevo alcance (provisional): El diagnóstico te tomará 1–2 minutos aproximadamente.
- Nota: No es un examen. No hay respuestas incorrectas.
- Botón: Comenzar.

## 3. Identificación del docente

Antes de P01, una pantalla con dos campos obligatorios: nombre y apellido (un campo de nombre completo como decisión provisional de interfaz) y número de WhatsApp. No solicitar datos de estudiantes, contraseñas, documentos de identidad ni más datos de contacto.

- Nombre: no exigir un patrón rígido de nombres/apellidos; aceptar tildes, espacios y guiones; recortar espacios externos y rechazar vacío.
- WhatsApp: interfaz móvil con `type=tel`, ejemplo de número peruano, prefijo +51 como valor orientativo; permitir formato internacional y espacios/separadores habituales. Normalizar de forma consistente y validar sintaxis razonable sin afirmar verificar la titularidad o existencia del número. Guardar como texto, nunca como número.
- Botón Continuar. Validaciones amables y accesibles. No enviar datos en este paso.
- En la demo utilizar datos ficticios. En producción mostrar un aviso de finalidad del tratamiento de nombre, teléfono, respuestas y reserva; definir información y política de privacidad antes de publicar. No persistir datos personales en localStorage por defecto.

## 4. Preguntas y opciones (especificación funcional)

### P01 — Contexto profesional
**¿En qué nivel y área enseñas?**

Tipo: texto corto. Placeholder: «Ej. Primaria, 3.er grado, Matemática». Botón Continuar. Respuesta requerida, sin exigir formato específico. Finalidad: contextualizar los ejemplos y materiales.

### P02 — Experiencia previa
**¿Has utilizado inteligencia artificial, como ChatGPT o Gemini?**

Tipo: selección única. Opciones:
- Nunca.
- Algunas veces.
- Ocasionalmente en mi trabajo.
- Frecuentemente en mi trabajo.

Avance automático al seleccionar. Finalidad: adaptar el punto de partida de la enseñanza.

### P03 — Necesidades del docente
**¿Qué actividades de tu trabajo te gustaría facilitar?**

Tipo: selección múltiple. Texto auxiliar: «Puedes seleccionar varias opciones».

Opciones (ID interno entre paréntesis, no mostrar al docente):
- Crear fichas y materiales didácticos. (materials)
- Preparar sesiones o unidades de aprendizaje. (planning)
- Crear diapositivas. (slides)
- Organizar mis archivos. (files)
- Adaptar materiales que ya tengo. (adapt)
- Preparar evaluaciones. (assessment)
- Elaborar informes o registros. (reports)
- Otra actividad. (other)
- Aún no lo sé. (unknown)

Si selecciona Otra actividad, mostrar un campo de texto corto opcional en la misma pantalla, placeholder «¿Qué otra actividad?». Si la desmarca, limpiar ese texto. Aún no lo sé es excluyente: al marcarla se desmarcan las otras opciones y viceversa. Requerir al menos una opción para continuar. Botón Continuar. Finalidad: descubrir necesidades sin forzar una única prioridad.

### P04 — Frecuencia (dinámica)
La redacción depende de P03; consultar sección 5. Ejemplo con una sola selección:

**¿Con qué frecuencia creas fichas y materiales didácticos?**

Tipo: selección única. Opciones:
- 5 o más días por semana.
- 2 a 4 días por semana.
- 1 día por semana.
- Menos de 1 día por semana.
- No lo sé.

Avance automático. Finalidad: conocer los días habituales en los que se realiza al menos una tarea seleccionada.

### P05 — Tiempo invertido (dinámica)
La redacción depende de P03; consultar sección 5. Ejemplo con una sola selección:

**¿Cuánto tiempo dedicas a crear fichas y materiales didácticos en un día en que los preparas?**

Texto auxiliar: «Incluye el tiempo de revisión, si corresponde».

Tipo: selección única. Opciones:
- Hasta 30 minutos.
- Más de 30 minutos y hasta 1 hora.
- Más de 1 y hasta 2 horas.
- Más de 2 horas.
- No lo sé.

Avance automático. Finalidad: aproximar la carga de trabajo en un día activo habitual, no medir la frustración directamente.

### P06 — Programas habituales
**¿Qué programas utilizas normalmente en tu día a día?**

Tipo: selección múltiple con campo de texto libre complementario. Texto auxiliar: «Puedes seleccionar varias opciones».

Opciones:
- Microsoft Word, PowerPoint o Excel.
- Google Drive, Docs o Slides.
- Canva.
- ChatGPT o Claude.

Debajo de las opciones, mostrar siempre un campo de texto corto opcional, con etiqueta «¿Utilizas algún otro programa?» y placeholder «Ej. WhatsApp, Gemini, Zoom…». No incluir casillas Otros programas ni Ninguno de estos. El campo puede responderse aunque no marque ninguna opción. No exigir que seleccione o escriba algo: permitir Continuar sin respuesta. El texto libre no sustituye ni borra las opciones elegidas. Finalidad: conocer el entorno cotidiano, no solo la preparación de clases. Una opción agrupada indica que usa al menos uno de los programas del grupo, no necesariamente todos.

### P07 — Expectativas de aprendizaje
**¿Qué te gustaría aprender a hacer con inteligencia artificial?**

Tipo: texto breve opcional. Placeholder: «Ej. Crear fichas con imágenes para mis estudiantes…». Texto auxiliar: «Puedes contármelo con tus propias palabras». Botones Continuar a la reserva y Omitir (este último deja P07 vacía y abre la reserva). Ninguno guarda ni envía todavía. Finalidad: descubrir expectativas o necesidades no contempladas sin exigir explicaciones largas.

## 5. Lógica condicional de P04 y P05

Utilizar las selecciones concretas de P03 y conservarlas en el estado del formulario. Las tareas predefinidas tienen las siguientes formas de redacción:

| ID | Frase para frecuencia | Frase en infinitivo para tiempo |
|---|---|---|
| materials | creas fichas y materiales didácticos | crear fichas y materiales didácticos |
| planning | preparas sesiones o unidades de aprendizaje | preparar sesiones o unidades de aprendizaje |
| slides | creas diapositivas | crear diapositivas |
| files | organizas tus archivos | organizar tus archivos |
| adapt | adaptas materiales que ya tienes | adaptar materiales que ya tienes |
| assessment | preparas evaluaciones | preparar evaluaciones |
| reports | elaboras informes o registros | elaborar informes o registros |

Reglas:
1. Una tarea predefinida: P04 «¿Con qué frecuencia [frase conjugada]?». P05 «¿Cuánto tiempo dedicas a [frase en infinitivo] en un día en que realizas esa tarea?». Para materials se puede usar la variante de P05 indicada arriba. Mostrar siempre explícitamente la tarea en ambas preguntas.
2. Dos tareas predefinidas: si la frase es corta, unir las formas de P04 con «o» y las formas de P05 con «o», añadiendo «en total» y «en un día en que realizas alguna de ellas». Ejemplo P04: «¿Con qué frecuencia creas fichas y materiales didácticos o creas diapositivas?». P05: «¿Cuánto tiempo dedicas en total a crear fichas y materiales didácticos o crear diapositivas en un día en que realizas alguna de ellas?». Se cuentan los días en que realiza una o ambas; el tiempo incluye ambas si las realiza ese día.
3. Tres o más tareas, dos que formen una frase demasiado larga, o cualquier tarea Otra con texto: usar preguntas genéricas y mostrar todas las tareas concretas seleccionadas en etiquetas visibles en cada pantalla. P04: «¿En cuántos días de una semana habitual realizas al menos una de estas tareas?». P05: «En un día en que realizas alguna de estas tareas, ¿cuánto tiempo les dedicas en total?». Si la única tarea concreta es Otra con texto, usar «¿Con qué frecuencia realizas esta tarea?» y «¿Cuánto tiempo dedicas a esta tarea en un día en que la realizas?», con su texto literal visible. No transformar automáticamente texto libre en verbos conjugados.
4. Si selecciona Aún no lo sé, o solo Otra actividad sin especificar texto, saltar P04 y P05 e ir directamente a P06. Si selecciona Otra sin texto junto a tareas predefinidas, utilizar solamente las tareas concretas para P04 y P05. Registrar los saltos como no aplicables (null), no como cero ni como No lo sé.
5. Si hay varias tareas, P04 y P05 representan la carga conjunta. No asignar el tiempo total a cada actividad ni sumar los días de cada tarea. No generar dos preguntas por cada actividad.
6. Si al volver a P03 se modifica el conjunto de actividades o el texto de Otra que se mide, invalidar las respuestas anteriores de P04 y P05 y solicitarlas de nuevo si corresponde. Si no cambia el conjunto medido, conservarlas. P06 y P07 no deben perderse.

## 6. Navegación, estado y validación

- Ruta normal: P01 → P02 → P03 → P04 → P05 → P06 → P07 → reserva. Ruta corta: P01 → P02 → P03 → P06 → P07 → reserva.
- P02, P04 y P05 avanzan automáticamente al seleccionar; P01, P03 y P06 tienen Continuar. P07 permite Continuar a la reserva u Omitir (limpia P07), sin envío previo.
- Botón Volver en cada pregunta; usar la ruta aplicable, nunca pasos saltados. Conservar respuestas, incluidas P06 y P07, salvo cambios de contexto indicados en sección 5.
- Barra de progreso discreta basada en la ruta de diagnóstico aplicable; no contar como obligatorias las preguntas omitidas por lógica. Identificación y reserva son etapas diferenciadas. No usar temporizador.
- Sin respuestas preseleccionadas. Validaciones junto a los campos. Foco accesible al cambiar de paso, controles nativos semánticos, teclado y lector de pantalla; impedir dobles avances por toques rápidos.
- **Criterio técnico provisional:** para dos tareas predefinidas, construir ambos textos completos y usar variantes directas si ambos tienen como máximo 150 caracteres; de lo contrario usar la variante genérica y mostrar las etiquetas. Mantener umbral configurable y probar en móvil. No aplicar el umbral a una sola tarea. El usuario no ha aprobado una cifra definitiva.
- Comparar conjuntos de actividades concretas sin depender del orden; incluir texto de Otra cuando sea medido. Si cambia, limpiar P04 y P05 y solicitar de nuevo cuando corresponda. Si deja de aplicar, registrar `null`. No perder las otras respuestas.
- Escapar o mostrar texto libre con `textContent`, nunca interpolarlo como HTML.

## 7. Calendario y reserva

**Requisitos confirmados:** calendario de diciembre, fecha única y horario único, mostrar rangos disponibles al elegir fecha, y no permitir reservar un horario ya ocupado. Se toma diciembre de 2026 y zona horaria America/Lima (UTC−5) como contexto de trabajo. Cada sesión dura 35 minutos. Ejemplos dados por el usuario: 3:00–3:35 pm, 3:45–4:20 pm, 4:30–5:05 pm. El descanso de 10 minutos se deduce de esos ejemplos y se propone como regla configurable.

**Disponibilidad real pendiente:** días de atención, fines de semana, franjas de inicio/fin, excepciones y tratamiento de la segunda sesión. No dar por confirmados los días ni horarios de demostración.

Implementación local:
- Configurar mes/año, zona horaria, días habilitados, excepciones, duración, descanso y horarios mediante `config.js` sin editar la lógica de calendario.
- Datos iniciales de demostración sugeridos: días hábiles del 7 al 23 de diciembre de 2026, tres rangos de ejemplo citados arriba; incluir algunos horarios ocupados de prueba. Etiquetar claramente el modo demo y permitir sustituir toda disponibilidad.
- Calendario con inicio de semana lunes, días pasados/no habilitados/sin horarios libres deshabilitados; no preseleccionar fecha u horario. Usar fecha civil de Lima para comparar días, no UTC de forma accidental. Para pruebas reproducibles permitir inyectar una fecha de referencia; el uso normal usa la fecha actual de Lima.
- En celular: calendario y horarios debajo. En escritorio: debajo o lado a lado si el espacio lo permite. Controles táctiles adecuados y estados disponible/seleccionado/reservado/no disponible distinguibles sin depender solo del color.
- Al cambiar fecha, limpiar selección de horario; al regresar, mantener la selección si todavía está disponible. Mostrar rangos de inicio y fin en formato de 12 horas; indicar hora de Perú.
- Confirmación explícita con fecha, hora, duración y nombre del docente si es útil. No guardar antes de pulsar Confirmar mi sesión. Bloquear el botón mientras se procesa y no mostrar éxito hasta recibir confirmación de la capa de datos.
- En conflicto, actualizar disponibilidad, retirar selección inválida, informar con claridad y permitir otro horario sin perder diagnóstico. En error de guardado, conservar estado y permitir reintento. Si el resultado es incierto, reutilizar el mismo ID de envío al reintentar la misma operación.

**Límite fundamental:** la demo local puede bloquear horarios en un mismo perfil de navegador usando localStorage con IDs de slots de prueba; no sincroniza navegadores/dispositivos ni ofrece garantías de exclusión concurrente. La reserva real exige una fuente compartida y validación atómica del lado servidor. No presentar la simulación como cita real. No guardar nombres, WhatsApp ni respuestas personales en localStorage. Si se simula una reserva persistente, guardar únicamente identificador de horario e ID opaco de operación, con opción documentada de reiniciar la demo.

## 8. Envío y pantalla final

Un solo envío lógico del diagnóstico y reserva al confirmar. Mantener toda la información en memoria de la página hasta ese momento; la recarga puede perder el borrador en esta fase. No añadir oferta comercial ni preguntas adicionales.

Texto original de agradecimiento:

> ¡Gracias por compartir tu experiencia!
>
> Tus respuestas me ayudarán a preparar una sesión enfocada en lo que realmente necesitas aprender.
>
> ¡Nos vemos pronto!
>
> Benjamín Cueva

Añadir resumen de fecha y hora confirmadas. En modo local indicar explícitamente que es una simulación y que no se registró ninguna cita real ni se envió información a Sheets. Mostrar agradecimiento solo tras éxito de la capa de datos.

## 9. Dirección visual y criterios de UX

Referencias visuales aportadas (descripciones para conservar el contexto; los archivos de imagen deben acompañar al repositorio si se desea analizarlos directamente):
- Sol Tekkers: fondo negro, naranja intenso, titulares sans serif pesados, alto contraste y protagonista visual expresivo.
- Digitoria: blanco, tipografía negra extragrande y condensada, composición editorial, espacio negativo y acento cálido.
- Anuncio corporativo con personaje de superhéroe: fondo rosado suave, texto rojo, tipografía limpia, tarjetas sencillas y contraste jerárquico.
- Referencia editorial de Gab Mazzei: titulares condensados, acentos rojos, contraste fuerte, composición creativa y expresiva.

Adoptar principios visuales, no copiar marcas, logotipos, imágenes de personajes ni composiciones literales. La identidad definitiva no está aprobada. Propuesta inicial:

| Token | Valor orientativo |
|---|---|
| Texto principal | #101010 |
| Fondo | #F7F6F2 |
| Acento | #FF5722 |
| Texto secundario | #777777 (ajustar si no cumple contraste) |
| Tipografía | Sans serif de sistema; titulares fuertes y compactos, cuerpo legible |
| Ancho de contenido | ~520 px en pantallas grandes, ampliar si calendario lo requiere |
| Espaciado | escala coherente basada en múltiplos de 4 u 8 px |
| Área táctil | objetivo mínimo 44 × 44 px |
| Transiciones | 0–150 ms, respetar `prefers-reduced-motion` |

Usar variables CSS para tokens, buen contraste (objetivo WCAG AA), foco visible, texto de cuerpo e inputs cómodos (orientativamente 16 px o más), layout sin scroll horizontal a 320 px. Sin fuentes CDN ni imágenes pesadas; recursos locales optimizados únicamente si aportan valor. Bienvenida expresiva, preguntas limpias, calendario funcional. No convertir la interfaz en un anuncio ni cambiar textos de diagnóstico por eslóganes. No añadir menús, navegación de marketing ni elementos distractores. Priorizar el área útil en móviles con teclado abierto y no esconder botones.

## 10. Arquitectura y estructura propuesta

HTML/CSS/JS nativos. ES modules si resultan útiles, ejecutados mediante servidor HTTP estático local. Sin instalación de dependencias, bundlers, SPA frameworks, TypeScript, Tailwind ni backend en fase local. Inspeccionar el repositorio existente y conservar trabajo previo compatible; adaptar la estructura si ya existe, documentando cambios. La separación siguiente es orientativa y suficiente:

```text
formulario-docente/
├── index.html
├── css/styles.css
├── js/
│   ├── app.js          # Estado, navegación y renderizado
│   ├── questions.js    # Definiciones y lógica condicional pura
│   ├── calendar.js     # Calendario y horarios
│   ├── config.js       # Disponibilidad y constantes
│   └── api.js          # Contrato y adaptador simulado
├── assets/             # Solo si se necesitan recursos locales
├── docs/
│   └── MEMORIA_FORMULARIO_DOCENTE_v1.0.0.md
└── README.md
```

Esta memoria concentra instrucciones y especificación. Un `AGENTS.md` breve puede remitir a ella si el repositorio lo necesita, sin duplicar reglas ni crear tres fuentes contradictorias.

**Contrato propuesto de persistencia** (no API remota implementada):
- `getAvailability({month, timeZone})` → promesa con slots `slotId`, `date` (`YYYY-MM-DD`), `startTime`, `endTime` (`HH:mm`), `status` (`available`/`reserved`), zona horaria. No exponer datos de otros docentes.
- `submitBooking(payload)` → promesa con resultado confirmado o error distinguible (`SLOT_UNAVAILABLE`, `VALIDATION_ERROR`, `NETWORK_ERROR`, etc.). Respuesta de éxito con `submissionId`, `bookingId`, slot confirmado y modo `demo` o `live`.
- La UI depende del contrato asíncrono, no de detalles de localStorage o Sheets. En demo, simular latencia/errores bajo configuración de pruebas (sin retrasos artificiales en navegación habitual).
- Usar `submissionId` opaco y estable para el mismo intento de confirmación; cambiarlo solo si se inicia una operación nueva o se cambia el contenido/slot tras un rechazo definitivo. La versión real deberá ser idempotente.

Esquema orientativo de un envío (IDs de opciones no visibles; acordar el mapeo definitivo antes de integrar):

```json
{
  "schemaVersion": 1,
  "submissionId": "opaque-unique-id",
  "teacher": {"fullName": "Nombre de prueba", "whatsapp": "+51900000000"},
  "answers": {
    "professionalContext": "Primaria, Matemática",
    "aiExperience": "never",
    "activities": ["materials"],
    "otherActivity": "",
    "frequency": "2_4_days",
    "timeSpent": "up_to_30_min",
    "programs": ["microsoft_office"],
    "otherPrograms": "",
    "expectations": ""
  },
  "booking": {
    "slotId": "2026-12-14T15:00",
    "date": "2026-12-14",
    "startTime": "15:00",
    "endTime": "15:35",
    "timeZone": "America/Lima"
  }
}
```

Usar `null` para P04/P05 no aplicables; un ID explícito como `unknown` para «No lo sé»; cadena vacía para texto opcional no respondido y arreglo vacío para opciones múltiples sin selección. No confundir estos estados. IDs de P03 son los del documento original; definir IDs estables para las otras opciones en `questions.js`. Timestamp definitivo y IDs de reserva se deben asignar/validar en servidor en producción.

## 11. Integración futura y seguridad (fuera del alcance actual)

Google Sheets será el almacenamiento previsto, una fila por envío confirmado. El mecanismo concreto aún no está definido; Google Apps Script es una opción propuesta, no una decisión definitiva. No llamar Google Sheets directamente desde el navegador con credenciales privilegiadas. No crear hojas, APIs, tokens, scripts ni servicios externos en fase local. A futuro, validar datos y disponibilidad en servidor; comprobar y guardar reserva y diagnóstico como una única operación lógica bajo control de concurrencia (p. ej. bloqueo de Apps Script y un registro autoritativo, si se elige ese camino); reintentos idempotentes; prevenir inyección de fórmulas en Sheets; limitar abuso; no exponer contactos ni respuestas a otros usuarios; definir permisos, retención y privacidad. La selección de un horario no lo bloquea para otros hasta confirmación real. No publicar la demo como sistema real. Hosting, dominio y despliegue quedan pendientes.

## 12. Pruebas y criterios de aceptación de la fase local

| Área | Prueba mínima esperada |
|---|---|
| Identificación | Campos obligatorios, formato razonable de teléfono, volver sin perder datos; usar ejemplos ficticios |
| Navegación | Ruta normal y ruta corta; retroceso correcto; avance automático sin doble salto |
| P03 | Una tarea, dos tareas cortas/largas, tres o más, Otra con/sin texto, desconocimiento excluyente |
| Dependencias | Cambiar tarea/texto invalida P04–P05; reordenar no invalida; P06/P07 permanecen |
| Opcionales | P06 sin respuesta, solo texto, combinación; P07 Omitir limpia texto, no envía |
| Calendario | Días pasados/cerrados/llenos; cambio de día; horarios ocupados, selección y retroceso |
| Confirmación | Sin envío previo, una operación por clic, éxito solo confirmado, conflicto, error/reintento |
| Persistencia demo | Slot ocupado tras recarga en mismo navegador, reinicio documentado, sin PII persistida |
| UX | 320, 375, 390, 768 y 1440 px (orientativo); teclado, foco, contraste y sin desbordamiento |
| Rendimiento | Sin dependencias externas, sin solicitudes entre preguntas, peso propio objetivo <100 KB, fluidez |

Usar pruebas automatizadas ligeras para funciones puras si el entorno ya lo permite (p. ej. test runner nativo de Node si está instalado), y comprobar en navegador cuando esté disponible. Documentar comandos, pruebas ejecutadas, resultados y pruebas no ejecutadas. No declarar verificado algo no probado. Probar con reloj de referencia controlado para evitar fallos dependientes del calendario. Incluir instrucciones de inicio local, p. ej. `python -m http.server 8000` desde la raíz si Python está disponible, y abrir `http://localhost:8000`. No requerir instalar dependencias para ejecutar el frontend.

## 13. Roadmap y estado

| Fase | Alcance | Estado al 2026-12-05 |
|---|---|---|
| 0 | Descubrimiento, especificación, arquitectura y dirección visual | Consolidada para arrancar; pendientes no bloqueantes |
| 1 | MVP local: interfaz, identificación, diagnóstico, calendario, adaptador demo y pruebas básicas | Implementada; verificación automatizada y en Chrome local realizada. Falta validación externa. |
| 2 | QA local, refinamiento visual, rendimiento y prueba de experiencia | Parcial: revisión responsive y audit puntual; pruebas con docentes y otros navegadores pendientes. |
| 3 | Integración real con Google Sheets y reserva compartida sin duplicados | Pendiente |
| 4 | Despliegue, pruebas reales y validación con docentes | Pendiente |

**Siguiente acción:** revisar el MVP local con docentes y confirmar agenda, privacidad y decisiones pendientes antes de la integración real. La prueba con docentes y el tiempo real de uso se validarán posteriormente.

## 14. Decisiones pendientes / supuestos controlados

- Disponibilidad real de diciembre, sábados/domingos, franjas y excepciones. Configuración de demo no equivale a agenda real.
- Confirmar si la landing agenda solo la primera sesión y la segunda se coordina por WhatsApp. MVP provisional reserva un único slot.
- Aprobar identidad visual, tokens, tipografía y copy adaptado de bienvenida/confirmación. No copiar literalmente las referencias.
- Confirmar umbral de longitud de dos tareas (150 caracteres provisional), formato de nombre completo y reglas definitivas de teléfono.
- Elegir mecanismo de integración, estructura de hoja, privacidad, autenticación/abuso y hosting; no bloquear el MVP.
- Medir tiempo total real con identificación y reserva; el objetivo original corresponde al diagnóstico y no está validado.

## 15. Protocolo de memoria y control de cambios

Guardar este archivo en el repositorio y usarlo como contexto de cada nueva sesión de desarrollo. Antes de modificar funcionalidad, revisar la última versión. Actualizarlo cuando cambien requisitos, decisiones, implementación o resultados de prueba; distinguir propuesta, confirmado, implementado y verificado. No borrar pendientes ni registrar como realizado trabajo no ejecutado. Mantener un changelog breve y versionar el archivo (parche para correcciones, menor para nuevas decisiones/capacidades, mayor para cambios incompatibles). Conservar versiones anteriores en Git o copias. El usuario puede compartir la última versión en futuras conversaciones para recuperar contexto; el archivo no se sincroniza automáticamente entre chats o Codex. Evitar duplicar requisitos en otros documentos; si existe AGENTS.md, apuntar a la versión vigente.

### Historial

- **1.0.0 — 2026-12-05:** consolidación inicial de especificación original y decisiones posteriores: identificación obligatoria, reserva de diciembre, cambio de P07 y envío final, identidad editorial, stack vanilla, arquitectura local desacoplada, pruebas, fases y pendientes. No se ha generado ni probado código de la landing en esta conversación.
- **1.1.0 — 2026-12-05:** MVP local implementado en `formulario-docente/`; se añadieron interfaz conversacional, calendario, adaptador demo, pruebas y README. Resultados y límites detallados en la sección 16. La versión 1.0.0 se conserva sin cambios.

## 16. Avance real del MVP local (1.1.0)

### Implementado

- Una página HTML semántica con CSS nativo y módulos ES, sin frameworks, CDN, fuentes remotas ni servicios externos. Diseño Mobile First inspirado en jerarquía editorial, contraste negro/naranja/blanco y espacio negativo de las referencias, sin reutilizar sus marcas o personajes.
- Bienvenida, identificación, P01–P07 condicionales, calendario, confirmación y agradecimiento sin recarga. Respuestas en memoria; navegación hacia atrás. Validación amable de nombre y sintaxis telefónica con normalización a texto internacional.
- P03 excluyente para «Aún no lo sé», campo opcional de Otra actividad y limpieza al desmarcar. P04/P05 dinámicas según conjunto medido y umbral provisional de 150 caracteres. Si el conjunto cambia, se invalidan P04/P05 y se conservan P06/P07; los saltos se representan con `null`.
- Agenda demo editable en `js/config.js`: diciembre de 2026, días hábiles 7–23, tres horarios desde las 15:00, 35 minutos por sesión, 10 minutos de descanso y tres slots inicialmente ocupados. Fechas pasadas, cerradas y llenas aparecen deshabilitadas. Hora y comparación de fechas civiles en America/Lima.
- Adaptador `js/api.js` con `getAvailability()` y `submitBooking(payload)` asíncronos, error de guardado, conflicto, resultado incierto, reintento con ID estable e idempotencia local. `localStorage` conserva solo `slotId` y `submissionId` opaco de prueba. El guardado sucede únicamente al confirmar.
- Agradecimiento con resumen y aviso explícito de simulación. No hay sincronización entre dispositivos ni cita real.

### Verificado el 2026-12-05

- `npm test` con Node: 9/9 pruebas aprobadas. Rutas, selección, redacción para una/dos/varias/Otra, invalidación, calendario, fecha Lima, reserva, conflicto, idempotencia y reintentos.
- Chrome local por HTTP con datos ficticios: ruta normal y corta; validaciones de identificación; retroceso y conservación; cambios de P03 y regeneración; P06 vacío, solo texto y combinado; P07 omitido; fecha/hora, horarios ocupados y día lleno; confirmación sin envío previo; bloqueo de doble clic; error/reintento; resultado incierto con el mismo ID; conflicto y elección alternativa. Texto libre de Otra mostrado como texto, sin interpretar HTML.
- Vista de reserva revisada a 320, 375, 390, 768 y 1440 px. Sin desbordamiento horizontal observado; días de 44 px de ancho a 320 px. Red local de Chrome: solo recursos propios; consola sin errores tras cargar favicon local. Audit Lighthouse de snapshot en reserva: accesibilidad, buenas prácticas y SEO 100/100 en esa vista.
- Peso de recursos frontend propios sin comprimir cercano a 52 KB, sin incluir memoria, pruebas ni referencias visuales no cargadas.

### No verificado / límites

- Sin prueba con docentes, medición de duración real, lectores de pantalla reales, Safari, Firefox ni dispositivos físicos. La revisión responsive fue mediante emulación de Chrome.
- La persistencia demo no coordina varios dispositivos ni resuelve concurrencia remota; la reserva real requerirá backend y validación atómica. Recargar pierde el borrador personal. Falta definir política de privacidad, agenda real y segunda sesión.
- No se integraron Google Sheets ni Google Apps Script y no hubo despliegue. Fases 3 y 4 permanecen pendientes.

### Decisiones técnicas de esta versión

- Se añadió `js/validation.js` para aislar y probar la normalización telefónica, `tests/` para pruebas sin dependencias y un favicon SVG local. `assets/` solo contiene ese favicon. Las referencias se guardaron en `references/`, pero no se cargan en la página para respetar peso y derechos de terceros.
- La agenda se genera a partir de hora inicial, número de sesiones, duración y descanso; así cambiar el descanso modifica automáticamente los inicios. La disponibilidad del 7–23 y los slots ocupados siguen siendo provisionales, no agenda confirmada.

## 17. Fase 03 — integración real preparada (2026-12-08)

Esta sección **actualiza el estado técnico** de las fases 3 y 4 sin borrar el historial de las secciones anteriores. Para textos, opciones, animaciones y flujo vigentes manda el código actual: las decisiones de interfaz fueron modificadas varias veces después de 1.1.0. La integración real está implementada localmente, pero **no está conectada ni verificada contra Google Sheets**. La fase 4 (despliegue público) no se ejecutó.

### Decisiones vigentes

- Frontend: HTML5, CSS nativo y módulos JavaScript sin dependencias de ejecución.
- Hosting previsto: Cloudflare Worker con Static Assets. API ligera en Worker y Apps Script; almacenamiento en la hoja existente `IA para Docentes | Diagnóstico y Reservas`.
- Nombre previsto del Worker: `formulario-docente`; dominio propuesto `docentes.valana.tech`. No se creó ni modificó ninguno en Cloudflare.
- Contacto por WhatsApp manual, sin API de mensajería.
- La pestaña `Disponibilidad` administra los turnos habilitados. `Respuestas` registra diagnóstico y reserva confirmada en **una fila**. La agenda demo de `js/config.js` no alimenta la producción.
- El navegador usa `/api/availability` y `/api/bookings`; no recibe la clave compartida ni escribe directamente en Sheets. El adaptador demo está limitado a `localhost` o `127.0.0.1` con `?demo=1` explícito.

### Implementado en el repositorio

- `integration/Code.gs`: `setupSpreadsheet()` verifica ambas pestañas y encabezados actuales, añade sin duplicar `submissionId`, `slotId`, `schemaVersion` y `payloadHash` al final de `Respuestas`, y configura columnas de texto. No carga horarios.
- `doPost(e)` valida la credencial desde el cuerpo JSON y propiedades del script. Valida el esquema, opciones y reglas condicionales, WhatsApp y horarios de 35 minutos; evita fórmulas en celdas. Disponibilidad excluye inicios pasados en America/Lima, bloqueos y reservas confirmadas, sin exponer datos personales.
- La confirmación de Apps Script adquiere `LockService.getScriptLock()` con espera limitada, comprueba `submissionId` y `payloadHash`, reconsulta el slot, escribe una sola fila, hace `SpreadsheetApp.flush()` y libera el bloqueo en `finally`. Un reintento con el mismo payload devuelve el resultado existente.
- `worker/index.js`: endpoints API, límite de tamaño, origen del POST, límite básico por IP e instancia, timeout, tratamiento de errores y `Cache-Control: no-store`. Añade el secreto internamente y solo sigue la redirección de ContentService hacia HTTPS de `googleusercontent.com` sin reenviar cuerpo o secreto.
- `js/api.js`: adaptador real por defecto, conservando `getAvailability()`, `submitBooking(payload)` y `BookingError`; no usa fallback demo ante fallos reales. `js/calendar.js` recibe los días habilitados por el servicio, no por los días ficticios de la agenda demo. `js/app.js` descarta disponibilidad antigua si falla la consulta real y muestra una acción para reintentarla.
- `cloudflare.config.ts`, `wrangler.config.ts`, `scripts/build-public.mjs` y `.gitignore`: preparación del Worker, ruta `/api/*`, bindings secretos y publicación por lista explícita de nueve archivos. `dist/`, documentación, referencias, pruebas y backend quedan fuera de los recursos estáticos.
- `integration/README.md` describe instalación, agenda administrativa, variables y propuesta de aviso de privacidad; `README.md` describe ejecución y estado actual.

### Verificado localmente

- `npm test`: 16/16 pruebas aprobadas. Incluyen lógica existente, contrato frontend, validación de payload, denegación por credencial inválida, inicialización idempotente de columnas técnicas, guardado simulado de una fila Apps Script, idempotencia de reserva, rechazo de otro envío al mismo horario, rechazo de reutilización incompatible del ID, estado bloqueado/reservado y no reenvío de secreto a redirecciones arbitrarias.
- `npm run build:public`: generó nueve archivos permitidos en `dist/`. `node --check` de Worker y adaptador frontend pasó.
- Consulta de solo lectura de Cloudflare: zona `valana.tech` activa; cero registros DNS con nombre `docentes.valana.tech`. No se modificó la cuenta.

### Pendiente y límites

- El usuario debe copiar `integration/Code.gs` en el proyecto Apps Script **existente**, configurar `SPREADSHEET_ID` y `API_SECRET` en propiedades, fijar America/Lima en hoja y script, autorizar `setupSpreadsheet()` y actualizar la implementación web existente. Nunca colocar el valor secreto en el repositorio o navegador.
- La agenda real no está confirmada ni cargada. Al confirmarla, introducir una fila por turno en `Disponibilidad` con fecha AAAA-MM-DD, inicio y fin HH:mm, 35 minutos y estado `DISPONIBLE` o `BLOQUEADO`. El frontend todavía presenta diciembre de 2026.
- Sin pruebas extremo a extremo contra Sheets, concurrencia real de Apps Script, compresión HTTP, cuotas, dispositivos reales o despliegue. `npx cf build` falló en este Windows con `spawn EFTYPE` al delegar a Wrangler; el empaquetado Cloudflare queda pendiente de validación. El CLI local no estaba autenticado; la lectura de zona se hizo mediante el conector autorizado.
- No hay Custom Domain, DNS nuevo, Worker público ni servicio de pago activado. El aviso de privacidad de `integration/README.md` es propuesta pendiente de aprobación y datos faltantes (responsable, conservación, derechos y contacto).
- La protección de abuso del Worker es por instancia, no un límite global. Las garantías de escritura e idempotencia se deben verificar con la hoja real y sus permisos antes de publicar.

### Historial añadido

- **1.2.0 — 2026-12-08:** código de integración Google Sheets, Apps Script y Cloudflare preparado; pruebas locales proporcionales; configuración y despliegue reales pendientes. Se conservan 1.0.0 y 1.1.0.


## 18. Fase 03 — reservas reales de prueba verificadas (2026-12-10)

Esta sección reemplaza como **estado actual** las frases históricas de secciones anteriores que indicaban que no había reservas reales. El código de la aplicación no se modificó durante estas pruebas. Se usaron únicamente datos ficticios identificados como PRUEBA TECNICA y los horarios autorizados del 18 de diciembre de 2026. No se enviaron mensajes ni se desplegó en Cloudflare.

### Disponibilidad y navegador

- Antes de reservar, `GET /api/availability` respondió HTTP 200 con 15:00 y 15:45 `available`, 16:30 `blocked`. En el calendario, los dos primeros se podían seleccionar y el tercero estaba deshabilitado.
- Se completó el recorrido real desde la interfaz, sin `?demo=1`. La reserva de 15:00 respondió HTTP 200 y solo después apareció la pantalla final. `bookingId`: `FD-1d0401bc-3471-4f26-b41b-0c916a0246ac`; `submissionId`: `1d0401bc-3471-4f26-b41b-0c916a0246ac`.
- Una sesión de navegador aislada vio 15:00 como `reserved` mientras 15:45 seguía `available`.
- El reenvío exacto del payload de 15:00 devolvió HTTP 200 con el mismo `bookingId`. El mismo `submissionId` con otro nombre se rechazó con HTTP 400 `VALIDATION_ERROR`.

### Concurrencia e integridad

- Dos `fetch` independientes para 15:45 se enviaron simultáneamente mediante `Promise.all`, con `submissionId` distintos. La primera recibió HTTP 200 y `bookingId` `FD-a0a090c1-5324-4cbf-9015-51466c5fe7fc`; la segunda recibió HTTP 409 `SLOT_UNAVAILABLE`.
- La pantalla de otra sesión que había seleccionado 15:45 antes de esas solicitudes recibió HTTP 409 al confirmar, mostró «Ese horario ya no está disponible. Elige otro.», actualizó disponibilidad y no mostró confirmación final. Al retroceder se observaron conservadas las respuestas de P01, P02 y P03. Ya no había un horario libre autorizado, por lo que la selección de una alternativa **no se pudo verificar** en esta agenda.
- Solicitudes nuevas para 15:00 ya reservado, 16:30 bloqueado y 17:15 inexistente respondieron cada una HTTP 409 `SLOT_UNAVAILABLE`. No generaron filas.
- La disponibilidad final respondió HTTP 200 con 15:00 `reserved`, 15:45 `reserved` y 16:30 `blocked`.

### Hoja y pendientes

- Mediante lectura directa de la hoja privada se verificaron **dos filas de datos** en `Respuestas` (más encabezado), una por cada horario confirmado. Ambas tienen nombres ficticios, respuestas sintéticas esperadas, estado `CONFIRMADA`, `submissionId` y `slotId` coherentes, `schemaVersion=1` y `payloadHash` presente. Las filas administrativas de `Disponibilidad` permanecieron sin cambios.
- El usuario puede revisar visualmente esas dos filas y conservarlas hasta decidir su limpieza. No eliminar filas ni horarios sin nueva indicación.
- La concurrencia se ejecutó desde una misma instancia local del Worker con dos solicitudes simultáneas; no equivale a una prueba de carga distribuida o a verificación de cuotas en producción.
- Siguen pendientes aprobación del aviso de privacidad, agenda real, validación final de la segunda clase, despliegue y dominio. No se probó una reserva real de un docente ni se contactó a nadie.
- **1.3.0 — 2026-12-10:** reservas ficticias autorizadas y lecturas directas de Sheets verificadas; se conservan las memorias 1.0.0, 1.1.0 y 1.2.0.



## 19. Fase 04 — estado de preparación para despliegue (2026-12-10)

Esta sección actualiza el estado vigente sin borrar el historial anterior. La integración local real fue comprobada, incluyendo reservas ficticias autorizadas, idempotencia, concurrencia y conflictos. El usuario limpió posteriormente todas las respuestas y la agenda de prueba. La lectura actual muestra solo encabezados en Respuestas.

La agenda oficial en Disponibilidad contiene 52 horarios del 11 al 20 de diciembre de 2026: cuatro horarios nocturnos de lunes a viernes y siete horarios en dos bloques los sábados y domingos. Todos estaban DISPONIBLE en la lectura; Estado se actualiza desde las reservas confirmadas mediante fórmula. La configuración local de demostración coincide en fechas y horas, pero el modo real depende de la hoja.

El usuario eligió docencia.valana.tech como subdominio definitivo, repositorio privado formulario-docente, rama main y Cloudflare Workers Builds. La zona valana.tech está activa; no había DNS ni Custom Domain para docencia.valana.tech. No había Worker formulario-docente ni repositorio de este proyecto en la cuenta GitHub vinculada. El proyecto local no tenía .git. No se desplegó ni se configuró CI porque las herramientas remotas disponibles no ofrecen creación del repositorio ni autorización inicial de la conexión GitHub en Workers Builds. El secreto local no se mostró ni se transfirió.

El usuario instruyó no añadir casilla, aviso o enlace de privacidad en esta intervención y comunicará la información a docentes fuera de la aplicación. Esto no acredita cumplimiento legal. No se modificó el diseño, las preguntas, Apps Script ni la hoja. No se activaron servicios de pago. La configuración de producción, la publicación, el dominio, HTTPS, compresión y build automático quedan pendientes de verificación real.

- **1.4.0 — 2026-12-10:** agenda oficial y estado de preparación de despliegue documentados; se conservan las memorias 1.0.0 a 1.3.0.


## 20. Fase 04 — despliegue de producción verificado (2026-12-10)

Esta sección reemplaza como estado actual las indicaciones históricas de despliegue pendiente. El repositorio público CuevaBenjamin-dev/formulario-docente, rama main, está conectado a Cloudflare Workers Builds. Worker formulario-docente con Static Assets, Google Apps Script y Google Sheets existentes. El Custom Domain docencia.valana.tech se asoció a la zona activa valana.tech y respondió por HTTPS sin autenticación de visitantes.

Configuración de Builds: raíz /, build npm run build:public && npx cf build, deploy npx cf deploy --prebuilt. El build originado por el push e21463de89cf850892acd85b2b958a0687114ea4 terminó success sin --force. Las previews de Builds se desactivaron; workers.dev y sus Preview URLs se desactivaron en configuración del Worker. Se verificó que ambas vinculaciones secretas de ejecución persistieron, sin revelar sus valores.

Comprobación operativa: HTML, CSS, seis módulos JavaScript y favicon (nueve recursos) respondieron HTTP 200 con Brotli. Total de cuerpos comprimidos: 21 259 bytes. GET /api/availability respondió HTTP 200, mode live, 52 horarios oficiales disponibles del 11 al 20 de diciembre de 2026 y Cache-Control no-store. Rutas de archivos privados consultadas respondieron 404. No se hizo reserva de producción ni se modificó Google Sheets.

La carpeta local original aún no tiene repositorio Git vinculado; esa sincronización queda para intervención independiente. No se activó un servicio de pago en esta intervención; el coste exacto de la cuenta no pudo comprobarse porque el conector no tiene acceso de lectura a facturación. Se conserva la decisión de no añadir aviso ni casilla de privacidad a la interfaz, sin declarar acreditado cumplimiento legal.

- **1.5.0 — 2026-12-10:** despliegue público y verificaciones operativas documentados; se conservan 1.0.0 a 1.4.0.

## 21. Cierre técnico del MVP (2026-12-11)

Esta sección actualiza el estado vigente sin eliminar el historial de las versiones anteriores. El MVP está técnicamente implementado y desplegado en https://docencia.valana.tech. El repositorio público CuevaBenjamin-dev/formulario-docente usa la rama main; Cloudflare Workers Builds despliega automáticamente los pushes a esa rama. La última comprobación operativa anterior a este cierre correspondió al commit e13f4666d9b552ff982aee2574682e8d116837b8: build exitoso, nueve recursos HTTP 200 con Brotli y consulta de disponibilidad HTTP 200, mode live, 52 horarios oficiales, Cache-Control no-store. Una consulta aislada devolvió HTTP 502 y el reintento inmediato respondió HTTP 200; observarlo solo si reaparece. Esta actualización documental no incluyó nuevas pruebas.

El usuario confirmó que instaló Git 2.50.0, inicializó el repositorio en la carpeta local original, configuró origin como https://github.com/CuevaBenjamin-dev/formulario-docente.git y vinculó main con origin/main. Al finalizar la vinculación no había cambios pendientes en archivos versionados y .dev.vars continuaba ignorado. El usuario confirmó desde el panel de facturación que Cloudflare Workers está en el plan Free y no observó cargos atribuibles al formulario. El consumo R2 mostrado permanece dentro de cantidades gratuitas y R2 no forma parte de este proyecto. Estas confirmaciones proceden del usuario y no se repitieron comprobaciones de cuenta ni comandos locales en esta actualización.

Cierre: la implementación técnica del MVP se da por terminada. Permanecen como tareas operativas la primera reserva real autorizada en producción, la validación con docentes reales y la comunicación informativa sobre el tratamiento de datos antes de su recopilación. Se conserva la decisión del usuario de no incorporar avisos, enlaces ni casillas de privacidad a la aplicación; esto no acredita cumplimiento legal. No se modificaron agenda, reservas, diseño, preguntas, animaciones, credenciales ni recursos de Cloudflare.

Esta versión 1.5.1 se crea solo en la carpeta local y no se publica todavía en main para evitar un despliegue automático adicional por documentación.

- **1.5.1 — 2026-12-11:** vinculación Git local y situación de facturación confirmadas por el usuario; cierre técnico del MVP y pendientes operativos registrados. Se conservan las versiones 1.0.0 a 1.5.0.
