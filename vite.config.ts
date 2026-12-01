import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so dist/ runs from any static server path, offline.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // three.js dominates the bundle; the app is served locally, so size is not a concern.
  build: { chunkSizeWarningLimit: 1200 },
});
