# Integración y despliegue: estado vigente

## Integración real verificada

El frontend, el Worker local, Google Apps Script y Google Sheets se comunicaron correctamente. Se comprobaron disponibilidad, reserva real con datos ficticios, idempotencia, concurrencia, rechazo de horarios ocupados y bloqueados y conservación de respuestas ante conflictos. El usuario limpió después los registros de prueba. La lectura del 10 de diciembre de 2026 mostró solo encabezados en `Respuestas`.

La hoja `Disponibilidad` contiene 52 horarios oficiales del 11 al 20 de diciembre de 2026. De lunes a viernes: 19:30, 20:15, 21:00 y 21:45. Sábados y domingos: 15:40, 16:25, 17:10, 17:55, 20:30, 21:15 y 22:00. Cada clase dura 35 minutos y hay 10 minutos entre clases contiguas. La única columna `Estado` muestra `DISPONIBLE`, `RESERVADO`, `BLOQUEADO` o `PASADO`; las reservas confirmadas de `Respuestas` determinan automáticamente `RESERVADO`. No restaurar la agenda antigua de prueba.

## Seguridad de archivos

`.dev.vars` contiene los valores locales de `APPS_SCRIPT_URL` y `API_SECRET` y está excluido por `.gitignore`. No copiarlo a GitHub, `dist/` ni mensajes. `npm run build:public` crea una lista cerrada de nueve recursos públicos. `integration/Code.gs`, `worker/index.js`, documentación y pruebas pueden estar en el repositorio privado, pero no como archivos estáticos.

## Despliegue pendiente

Al 10 de diciembre de 2026 no existe repositorio Git para esta carpeta ni repositorio correspondiente en la cuenta GitHub vinculada, ni Worker `formulario-docente`. La zona `valana.tech` está activa y `docencia.valana.tech` no presenta Custom Domain ni DNS ocupado. Las herramientas remotas disponibles no permiten crear el repositorio privado o completar la autorización inicial de Workers Builds; no se ha publicado una versión incompleta.

Configuración objetivo: repositorio privado `formulario-docente`, rama `main`; Cloudflare Workers Builds con comando de compilación `npm run build:public` y despliegue `npx cf deploy`; Worker `formulario-docente` con Static Assets y `/api/*`; Custom Domain `docencia.valana.tech`. Configurar `APPS_SCRIPT_URL` y `API_SECRET` como secretos de ejecución del Worker con exactamente los valores vigentes de la integración local. No subir `.dev.vars` ni utilizarlo como secreto de compilación.

Después de publicar, verificar HTTPS, archivos estáticos, `/api/availability`, 52 horarios oficiales, ausencia de archivos privados, compresión HTTP y build de `main`. No generar reservas sobre la agenda oficial para esta comprobación.

## Decisión del usuario

En esta intervención no se añaden aviso ni casilla de privacidad al formulario. El usuario comunicará la información a los docentes fuera de la aplicación. Esta decisión no acredita cumplimiento legal del tratamiento de datos personales.
