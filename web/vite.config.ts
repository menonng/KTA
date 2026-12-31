import { defineConfig } from 'vite';
import { packFiles } from './scripts/packfiles.mjs';

export default defineConfig({
  base: './',
  plugins: [packFiles()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
});
