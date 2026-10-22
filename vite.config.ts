import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 47231, strictPort: true },
  preview: { host: '0.0.0.0', port: 47232, strictPort: true },
});
