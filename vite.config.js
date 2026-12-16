import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Keep World Tour's native ES modules and dynamically selected image URLs intact.
// The racing game keeps its existing Vite build at the site root.
export default defineConfig({
  base: './',
  plugins: [{
    name: 'publish-fight-static',
    closeBundle() {
      const dest = resolve(import.meta.dirname, 'dist/fight');
      cpSync(resolve(import.meta.dirname, 'fight'), dest, {
        recursive: true,
        // The game loads WebP files. Keep the original art in Git only.
        filter: file => !file.endsWith('.png') && !file.endsWith('/assets/fighters')
          && !file.endsWith('/ruby.webp') && !file.endsWith('/cabaret.webp'),
      });
      // One immutable module tree per release avoids mixing cached combat code
      // with a newer atlas layout, while preserving all relative asset paths.
      const hash = createHash('sha256');
      const source = resolve(dest, 'src');
      for (const name of readdirSync(source).sort()) hash.update(name).update(readFileSync(resolve(source, name)));
      const version = 'src-' + hash.digest('hex').slice(0, 12);
      renameSync(source, resolve(dest, version));
      for (const dir of [dest, resolve(dest, 'tests')]) {
        for (const name of readdirSync(dir).filter(name => /\.(html|mjs)$/.test(name))) {
          const file = resolve(dir, name);
          writeFileSync(file, readFileSync(file, 'utf8').replaceAll('src/', version + '/'));
        }
      }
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
