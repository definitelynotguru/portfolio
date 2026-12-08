import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://definitelynotguru.github.io',
  base: '/portfolio',
  server: { host: '0.0.0.0', port: 4107 },
  preview: { host: '0.0.0.0', port: 4107 },
  devToolbar: { enabled: false }
});
