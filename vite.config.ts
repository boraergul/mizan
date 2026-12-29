import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** Video, ses ve müziğin sürümü: `public` içindeki dosyaların özeti. */
const medya = createHash('sha256');
for (const f of readdirSync('public', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => `${f.parentPath}/${f.name}`)
  .sort())
  medya.update(f).update(readFileSync(f));

export default defineConfig({
  // Göreli yollar: derlenen oyun herhangi bir alt klasörden açılabilir.
  base: './',
  define: { __MEDYA__: JSON.stringify(medya.digest('hex').slice(0, 10)) },
  plugins: [react()],
  // Three.js tek başına 700 kB dolayındadır.
  build: { chunkSizeWarningLimit: 1100 },
  test: { include: ['src/**/*.test.ts'] },
});
