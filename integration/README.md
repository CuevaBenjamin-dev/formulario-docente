# Integración y operación en producción

## Componentes

- Frontend HTML/CSS/JavaScript: nueve archivos estáticos permitidos, generados por `npm run build:public` en `dist/`.
- Worker `formulario-docente`: atiende `/api/*` antes de Static Assets.
- Google Apps Script: recibe la credencial solo del Worker y consulta o registra en la hoja privada.
- Repositorio público `CuevaBenjamin-dev/formulario-docente`, rama `main`; Workers Builds despliega cada push de producción.
- Dominio: `https://docencia.valana.tech` como Custom Domain de la zona `valana.tech`.

## Builds y secretos

Workers Builds usa raíz `/`, compilación `npm run build:public && npx cf build` y despliegue `npx cf deploy --prebuilt`. La versión de Node del build debe ser compatible con Node 24 y Cloudflare CLI 1.0.0 incluido en `package-lock.json`. Las previews de Builds y las URLs alternativas `workers.dev` están desactivadas por separado.

Los valores `APPS_SCRIPT_URL` y `API_SECRET` están configurados como secretos de ejecución en Cloudflare y no deben copiarse a GitHub ni a variables públicas. `.dev.vars` es solo local y está excluido. Tras cada push a `main`, comprobar el build, la URL pública y `/api/availability`. No usar `--force` habitualmente.

## Agenda

Administrar los horarios en la pestaña `Disponibilidad` de Google Sheets con una fila por clase: `Fecha` AAAA-MM-DD, `Inicio` HH:mm, `Fin` HH:mm y `Estado`. Para abrir una fila, indicar `DISPONIBLE`; para cerrarla, `BLOQUEADO`. Las fórmulas muestran `RESERVADO` ante una reserva confirmada en `Respuestas` y `PASADO` cuando la clase ya empezó. El Worker valida nuevamente la disponibilidad antes de guardar, bajo bloqueo de Apps Script; no editar manualmente reservas para cambiar un horario.

La agenda oficial vigente tiene 52 horarios del 11 al 20 de diciembre de 2026. No restaurar las antiguas filas ficticias. `Respuestas` solo tenía encabezados en la última lectura del 10 de diciembre.

## Resultado comprobado

Tras el build originado por el push `e21463de`, el dominio sirvió HTML, CSS y JavaScript por HTTPS sin inicio de sesión. La API respondió HTTP 200 con `mode: live`, 52 horarios y `Cache-Control: no-store`; los bindings secretos siguieron presentes. Cloudflare entregó los nueve recursos con Brotli. `integration/Code.gs`, `worker/index.js`, `.dev.vars` y `README.md` devolvieron 404 como rutas estáticas. No se crearon reservas durante el despliegue.

No se incorporaron avisos ni casillas de privacidad a la interfaz por decisión del usuario. La comunicación informativa se gestionará fuera de la aplicación; esta decisión no acredita cumplimiento legal. La carpeta local original sigue sin conexión Git con el repositorio remoto.
