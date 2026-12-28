import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Göreli yollar: derlenen oyun herhangi bir alt klasörden açılabilir.
  base: './',
  plugins: [react()],
  // Three.js tek başına 700 kB dolayındadır.
  build: { chunkSizeWarningLimit: 1100 },
  test: { include: ['src/**/*.test.ts'] },
});
