import { defineConfig } from 'vite';

// Relative base so the static build can be opened from any sub-path
// (e.g. a preview host or a GitHub Pages project URL) without changes.
export default defineConfig({
  base: './',
  build: { target: 'es2020', sourcemap: true },
  server: { port: 5173 },
  preview: { port: 4173 },
});
