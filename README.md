# Formulario docente

Aplicación de una página con HTML5, CSS nativo y JavaScript puro. Cloudflare Worker gestiona `/api/availability` y `/api/bookings`, se autentica con Google Apps Script y utiliza la hoja privada existente. El código fuente no contiene credenciales de producción.

## Estado verificado

La integración local frontend → Worker → Apps Script → Google Sheets y las pruebas autorizadas de reserva, idempotencia y concurrencia se completaron. Los registros ficticios se limpiaron posteriormente. La agenda oficial vigente tiene 52 horarios del 11 al 20 de diciembre de 2026, con zona America/Lima. La hoja `Respuestas` solo contiene encabezados al momento de la última lectura.

El código fuente está publicado en el [repositorio GitHub](https://github.com/CuevaBenjamin-dev/formulario-docente) (público), rama `main`. **No hay despliegue público ni integración GitHub → Cloudflare configurada.** El subdominio definitivo reservado para este proyecto es `docencia.valana.tech`; no está asociado aún.

## Desarrollo local

Con las credenciales locales ya configuradas en `.dev.vars` (excluido por `.gitignore`):

```text
npm install
npm run build:public
npx cf dev
```

Abrir `http://127.0.0.1:8787/` sin `?demo=1` para usar la API real. El modo demo solo funciona en localhost y permanece separado. No utilizar `python -m http.server` para probar la integración real porque no sirve `/api/*`.

## Publicación prevista

- Repositorio público `formulario-docente`, rama `main` (creado y con código publicado).
- Cloudflare Workers + Static Assets: Worker `formulario-docente`, Custom Domain `docencia.valana.tech`.
- Workers Builds: compilación `npm run build:public`, despliegue `npx cf deploy`, únicamente desde `main`.
- Secretos de ejecución en Cloudflare: `APPS_SCRIPT_URL` y `API_SECRET`; nunca en GitHub ni en recursos estáticos.
- `scripts/build-public.mjs` publica exclusivamente nueve archivos permitidos en `dist/`.

Estos puntos describen la configuración objetivo; su despliegue y verificación continúan pendientes. Véase [integration/README.md](integration/README.md) y la [memoria vigente](docs/MEMORIA_FORMULARIO_DOCENTE_v1.4.0.md).
