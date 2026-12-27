// @ts-check
import { defineConfig, envField } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  env: {
    schema: {
      // Optional so the site can build before any page uses CMS content.
      // src/lib/datocms.ts throws a clear error if a query runs without it.
      DATOCMS_CDA_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
