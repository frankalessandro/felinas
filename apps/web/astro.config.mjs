// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Necesario para que Layout.astro pueda generar og:url / og:image absolutos.
  site: 'https://felinas-oficial.com',
  // Español sin prefijo (las URLs de siempre); inglés bajo /en/. El botón ESP/ENG no navega:
  // trae la otra versión por fetch y reemplaza los textos en el lugar (ver scripts/langSwap.ts).
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  // La landing es un menú de dos opciones: al apuntar una banda se precarga esa página,
  // así la navegación posterior al wipe es instantánea.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
