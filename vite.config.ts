import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Göreli yollar: derlenen oyun herhangi bir alt klasörden açılabilir.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
