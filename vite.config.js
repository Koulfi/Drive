import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync } from 'node:fs';

// Keep World Tour's native ES modules and dynamically selected image URLs intact.
// The racing game keeps its existing Vite build at the site root.
export default defineConfig({
  base: './',
  plugins: [{
    name: 'publish-fight-static',
    closeBundle() {
      cpSync(resolve(import.meta.dirname, 'fight'), resolve(import.meta.dirname, 'dist/fight'), { recursive: true });
    },
  }],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html') },
    },
  },
});
