# Formulario docente

Formulario de diagnóstico y reserva en HTML5, CSS nativo y JavaScript puro. Producción: [https://docencia.valana.tech](https://docencia.valana.tech). Código fuente: [CuevaBenjamin-dev/formulario-docente](https://github.com/CuevaBenjamin-dev/formulario-docente) (repositorio público), rama `main`.

## Arquitectura

Cloudflare Workers + Static Assets entrega los nueve recursos públicos. `worker/index.js` atiende `/api/availability` y `/api/bookings`, añade la credencial interna y comunica con el Google Apps Script existente. El script lee y escribe en la hoja privada existente. `APPS_SCRIPT_URL` y `API_SECRET` son secretos de ejecución del Worker; sus valores no están en el código ni en GitHub. No se utiliza persistencia simulada en producción.

## Despliegue automático

Cloudflare Workers Builds está conectado a este repositorio. Cada push a `main` inicia la compilación y el despliegue de `formulario-docente`. Directorio raíz `/`; comando de compilación `npm run build:public && npx cf build`; despliegue `npx cf deploy --prebuilt`. Las previews de Builds están desactivadas. `cloudflare.config.ts` declara el dominio, los bindings, `/api/*`, y desactiva `workers.dev` y Preview URLs. Para actualizar el sitio, publicar el cambio en `main` y comprobar el resultado del build; los secretos de ejecución permanecen en Cloudflare.

La carpeta local original todavía no está vinculada a Git. Su sincronización con el repositorio se deja para una intervención independiente.

## Agenda

`Disponibilidad` en Google Sheets es la fuente administrativa. Del 11 al 20 de diciembre de 2026 hay 52 horarios oficiales en America/Lima: cuatro de lunes a viernes (19:30, 20:15, 21:00, 21:45) y siete sábados y domingos (15:40, 16:25, 17:10, 17:55, 20:30, 21:15, 22:00). Cada clase dura 35 minutos. La columna `Estado` refleja disponibilidad, bloqueo, reservas confirmadas y horarios pasados. Para administrar horarios, editar esa hoja; no modificar el código para cada reserva.

## Desarrollo local

`npm ci`, `npm run build:public` y `npx cf dev` con `.dev.vars` local permiten probar la integración. El archivo de secretos está excluido por `.gitignore` y nunca se copia a `dist/`. `?demo=1` funciona solo en localhost y está separado de producción.

## Verificación de producción

El 10 de diciembre de 2026, `https://docencia.valana.tech/` y los nueve recursos estáticos respondieron HTTP 200 por HTTPS, con Brotli. La suma del cuerpo transferido de esos nueve recursos fue 21 259 bytes en la comprobación realizada. `/api/availability` respondió HTTP 200, `mode: live`, 52 horarios disponibles y `Cache-Control: no-store`. Los archivos privados consultados respondieron 404. El build del commit `e21463de` terminó correctamente tras un push de GitHub sin `--force`; el dominio y los secretos permanecieron operativos. No se hizo ninguna reserva de producción.

Véase [integration/README.md](integration/README.md) y [memoria v1.5.0](docs/MEMORIA_FORMULARIO_DOCENTE_v1.5.0.md).
