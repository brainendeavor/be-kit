import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'playground'),
  resolve: {
    alias: {
      '@brainendeavor/be-kit/observability': resolve(__dirname, 'src/observability/index.ts'),
      '@brainendeavor/be-kit/theme': resolve(__dirname, 'src/theme/index.ts'),
      '@brainendeavor/be-kit/tokens.css': resolve(__dirname, 'src/theme/tokens.css'),
      '@brainendeavor/be-kit': resolve(__dirname, 'src/index.ts'),
    },
  },
  server: {
    port: 4173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    outDir: resolve(__dirname, 'dist-playground'),
    emptyOutDir: true,
  },
});
