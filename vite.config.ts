import { resolve } from 'node:path';
import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        'theme/index': resolve(__dirname, 'src/theme/index.ts'),
        'components/icon/index': resolve(__dirname, 'src/components/icon/index.ts'),
        'components/app-shell/index': resolve(__dirname, 'src/components/app-shell/index.ts'),
        'components/card/index': resolve(__dirname, 'src/components/card/index.ts'),
        'components/badge/index': resolve(__dirname, 'src/components/badge/index.ts'),
        'components/alert/index': resolve(__dirname, 'src/components/alert/index.ts'),
        'components/spinner/index': resolve(__dirname, 'src/components/spinner/index.ts'),
        'components/tabs/index': resolve(__dirname, 'src/components/tabs/index.ts'),
        'components/empty-state/index': resolve(__dirname, 'src/components/empty-state/index.ts'),
        'components/button/index': resolve(__dirname, 'src/components/button/index.ts'),
        'components/input/index': resolve(__dirname, 'src/components/input/index.ts'),
        'components/textarea/index': resolve(__dirname, 'src/components/textarea/index.ts'),
        'components/checkbox/index': resolve(__dirname, 'src/components/checkbox/index.ts'),
        'components/switch/index': resolve(__dirname, 'src/components/switch/index.ts'),
        'components/select/index': resolve(__dirname, 'src/components/select/index.ts'),
        'components/dialog/index': resolve(__dirname, 'src/components/dialog/index.ts'),
        'components/drawer/index': resolve(__dirname, 'src/components/drawer/index.ts'),
        'components/popover/index': resolve(__dirname, 'src/components/popover/index.ts'),
        'components/tooltip/index': resolve(__dirname, 'src/components/tooltip/index.ts'),
        'components/menu/index': resolve(__dirname, 'src/components/menu/index.ts'),
        'components/toast/index': resolve(__dirname, 'src/components/toast/index.ts'),
        'components/data-table/index': resolve(__dirname, 'src/components/data-table/index.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: [/^lit(\/.*)?$/, /^@tanstack\/.*/, /^write-excel-file(\/.*)?$/],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
      },
    },
  },
  plugins: [
    dts({
      include: ['src'],
      outDir: 'dist',
      tsconfigPath: './tsconfig.json',
    }),
    {
      name: 'copy-tokens-css',
      closeBundle() {
        mkdirSync(resolve(__dirname, 'dist'), { recursive: true });
        copyFileSync(
          resolve(__dirname, 'src/theme/tokens.css'),
          resolve(__dirname, 'dist/tokens.css'),
        );
      },
    },
  ],
});
