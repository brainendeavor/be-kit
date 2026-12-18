import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));

// Verify every subpath target declared in package.json "exports" exists and is non-empty.
for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
  const paths = typeof target === 'string' ? [target] : Object.values(target);
  for (const file of paths) {
    const full = resolve(file);
    if (!existsSync(full) || statSync(full).size === 0) {
      throw new Error(`Missing or empty exported build artifact for "${subpath}": ${file}`);
    }
  }
}

// Verify tree-shaking & side-effect preservation: bundling a side-effect-only
// import of <be-button> must KEEP customElements registration ("be-button")
// and must NOT pull in <be-data-table>, write-excel-file, anchor-fallback, or observability pack.
const virtualEntryId = '\0be-tree-shake-entry';
const result = await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    write: false,
    minify: 'esbuild',
    rollupOptions: {
      input: virtualEntryId,
      external: [/^lit(\/.*)?$/],
      plugins: [
        {
          name: 'virtual-button-entry',
          resolveId(id) {
            if (id === virtualEntryId) return id;
            return null;
          },
          load(id) {
            if (id === virtualEntryId) {
              return `import '${resolve('dist/components/button/index.js')}';`;
            }
            return null;
          },
        },
      ],
    },
  },
});

const outputs = Array.isArray(result) ? result : [result];
const chunk = outputs[0]?.output?.find((o) => o.type === 'chunk');
if (!chunk || chunk.type !== 'chunk') {
  throw new Error('Failed to produce bundled chunk for <be-button> tree-shaking check.');
}

if (!chunk.code.includes('be-button')) {
  throw new Error(
    'Side-effect violation: side-effect-only import of <be-button> had its customElements registration tree-shaken away.',
  );
}

// Verify autoloader side-effect-only import is not tree-shaken away.
const autoloaderEntryId = '\0be-autoloader-entry';
const autoloaderResult = await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    write: false,
    minify: 'esbuild',
    rollupOptions: {
      input: autoloaderEntryId,
      external: [/^lit(\/.*)?$/],
      plugins: [
        {
          name: 'virtual-autoloader-entry',
          resolveId(id) {
            if (id === autoloaderEntryId) return id;
            return null;
          },
          load(id) {
            if (id === autoloaderEntryId) {
              return `import '${resolve('dist/autoloader.js')}';`;
            }
            return null;
          },
        },
      ],
    },
  },
});
const autoloaderOutputs = Array.isArray(autoloaderResult) ? autoloaderResult : [autoloaderResult];
const autoloaderChunk = autoloaderOutputs[0]?.output?.find((o) => o.type === 'chunk');
if (!autoloaderChunk || autoloaderChunk.type !== 'chunk' || !autoloaderChunk.code.includes('MutationObserver')) {
  throw new Error(
    'Side-effect violation: side-effect-only import of autoloader was tree-shaken away.',
  );
}

const forbidden = [
  'be-data-table',
  'write-excel-file',
  'attachAnchorFallback',
  'be-log-viewer',
  'be-command-palette',
];

for (const token of forbidden) {
  if (chunk.code.includes(token)) {
    throw new Error(`Tree-shaking violation: <be-button> bundle unexpectedly contains "${token}".`);
  }
}

const gzipBytes = gzipSync(chunk.code).byteLength;
const maxBytes = 4096; // 4 KB gzipped budget for standalone <be-button> (excluding Lit peer)
if (gzipBytes > maxBytes) {
  throw new Error(
    `Bundle budget exceeded: <be-button> gzipped size is ${gzipBytes} B (budget: ${maxBytes} B).`,
  );
}

const cem = JSON.parse(readFileSync(resolve('dist/custom-elements.json'), 'utf8'));
const cemTagCount = (cem.modules ?? []).reduce(
  (sum, m) => sum + (m.declarations ?? []).filter((d) => d.customElement && d.tagName).length,
  0,
);
if (cemTagCount < 30) {
  throw new Error(`Expected >= 30 documented custom elements in CEM, found ${cemTagCount}.`);
}

console.log(
  `Bundle & tree-shaking OK: <be-button> standalone = ${(gzipBytes / 1024).toFixed(2)} kB gzipped (0 forbidden imports), CEM documents ${cemTagCount} custom elements.`,
);
