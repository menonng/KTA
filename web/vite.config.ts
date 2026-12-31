import { defineConfig } from 'vite';
import { packFiles } from './scripts/packfiles.mjs';

export default defineConfig({
  base: './',
  plugins: [packFiles()],
  // (workers fetch parts of themselves too: a district's buildings, render/heroes/build.ts)
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
});
