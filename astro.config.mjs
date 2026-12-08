import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'http://localhost:4107',
  server: { host: '0.0.0.0', port: 4107 },
  preview: { host: '0.0.0.0', port: 4107 },
  devToolbar: { enabled: false }
});
