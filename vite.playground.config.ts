import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as {
  version: string;
};

const injectVersionPlugin = {
  name: 'be-kit-inject-version',
  transformIndexHtml(html: string) {
    return html.replaceAll('%BE_KIT_VERSION%', pkg.version);
  },
};

const copyAiDocsPlugin = {
  name: 'be-kit-copy-ai-docs',
  closeBundle() {
    const outDir = resolve(__dirname, 'dist-playground');
    for (const file of ['llms.txt', 'llms-full.txt', 'AGENTS.md', 'theme.schema.json']) {
      const src = resolve(__dirname, 'dist', file);
      if (existsSync(src)) {
        copyFileSync(src, resolve(outDir, file));
      }
    }
  },
};

export default defineConfig({
  base: './',
  root: resolve(__dirname, 'playground'),
  publicDir: resolve(__dirname, 'assets'),
  plugins: [injectVersionPlugin, copyAiDocsPlugin],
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
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'playground/index.html'),
        playground: resolve(__dirname, 'playground/playground.html'),
      },
    },
  },
});
