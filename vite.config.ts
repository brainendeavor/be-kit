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
        autoloader: resolve(__dirname, 'src/autoloader.ts'),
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
        'components/notification-center/index': resolve(
          __dirname,
          'src/components/notification-center/index.ts',
        ),
        'components/data-table/index': resolve(__dirname, 'src/components/data-table/index.ts'),
        'components/data-bar/index': resolve(__dirname, 'src/components/data-bar/index.ts'),
        'components/segmented-control/index': resolve(
          __dirname,
          'src/components/segmented-control/index.ts',
        ),
        'components/accordion/index': resolve(__dirname, 'src/components/accordion/index.ts'),
        'components/breadcrumbs/index': resolve(__dirname, 'src/components/breadcrumbs/index.ts'),
        'components/slider/index': resolve(__dirname, 'src/components/slider/index.ts'),
        'components/radio-group/index': resolve(__dirname, 'src/components/radio-group/index.ts'),
        'components/combobox/index': resolve(__dirname, 'src/components/combobox/index.ts'),
        'components/stepper/index': resolve(__dirname, 'src/components/stepper/index.ts'),
        'components/file-upload/index': resolve(__dirname, 'src/components/file-upload/index.ts'),
        'observability/index': resolve(__dirname, 'src/observability/index.ts'),
        'components/copy-button/index': resolve(__dirname, 'src/components/copy-button/index.ts'),
        'components/code-block/index': resolve(__dirname, 'src/components/code-block/index.ts'),
        'components/kbd/index': resolve(__dirname, 'src/components/kbd/index.ts'),
        'components/split-pane/index': resolve(__dirname, 'src/components/split-pane/index.ts'),
        'components/command-palette/index': resolve(__dirname, 'src/components/command-palette/index.ts'),
        'components/stat/index': resolve(__dirname, 'src/components/stat/index.ts'),
        'components/progress/index': resolve(__dirname, 'src/components/progress/index.ts'),
        'components/sparkline/index': resolve(__dirname, 'src/components/sparkline/index.ts'),
        'components/log-viewer/index': resolve(__dirname, 'src/components/log-viewer/index.ts'),
        'components/waterfall/index': resolve(__dirname, 'src/components/waterfall/index.ts'),
        'components/page-header/index': resolve(__dirname, 'src/components/page-header/index.ts'),
        'components/kv-list/index': resolve(__dirname, 'src/components/kv-list/index.ts'),
        'components/resize-handle/index': resolve(__dirname, 'src/components/resize-handle/index.ts'),
        'components/json-viewer/index': resolve(__dirname, 'src/components/json-viewer/index.ts'),
        'components/frame/index': resolve(__dirname, 'src/components/frame/index.ts'),
        'components/flow/index': resolve(__dirname, 'src/components/flow/index.ts'),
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
        copyFileSync(
          resolve(__dirname, 'src/theme/base.css'),
          resolve(__dirname, 'dist/base.css'),
        );
      },
    },
  ],
});
