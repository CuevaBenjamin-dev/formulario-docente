import { defineWranglerConfig } from 'wrangler/experimental-config';

// Configuración del empaquetador que usa cf; no es un segundo flujo de despliegue.
export default defineWranglerConfig({
  assetsDirectory: './dist',
  types: { generate: false },
});
