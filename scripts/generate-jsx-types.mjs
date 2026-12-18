import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cemPath = resolve('dist/custom-elements.json');
const outPath = resolve('dist/jsx.d.ts');

const cem = JSON.parse(readFileSync(cemPath, 'utf8'));

/**
 * Collect all exported type/interface/class names and map them to their
 * compiled `.js` module specifier relative to `dist/jsx.d.ts`.
 */
const OBSERVABILITY_DIRS = new Set([
  'copy-button',
  'code-block',
  'kbd',
  'split-pane',
  'command-palette',
  'stat',
  'progress',
  'sparkline',
  'log-viewer',
  'waterfall',
  'page-header',
  'kv-list',
  'json-viewer',
  'frame',
  'flow',
]);

/** @type {Map<string, string>} */
const typeToModule = new Map();

function indexExportsFromSource(tsPath, importSpecifier) {
  if (!existsSync(tsPath)) return;
  const src = readFileSync(tsPath, 'utf8');
  const exportRegex = /\bexport\s+(?:type|interface|class|enum)\s+([A-Z][A-Za-z0-9_]*)\b/g;
  for (const match of src.matchAll(exportRegex)) {
    const name = match[1];
    if (!typeToModule.has(name)) {
      typeToModule.set(name, importSpecifier);
    }
  }
}

for (const mod of cem.modules ?? []) {
  const modPath = mod.path; // e.g. src/components/button/be-button.ts
  if (!modPath || !modPath.startsWith('src/')) continue;

  let importSpecifier;
  const compMatch = modPath.match(/^src\/components\/([^/]+)\//);
  if (compMatch) {
    const dir = compMatch[1];
    importSpecifier = OBSERVABILITY_DIRS.has(dir) ? './observability/index.js' : './index.js';
  } else if (modPath.startsWith('src/internal/') || modPath.startsWith('src/theme/')) {
    importSpecifier = './index.js';
  } else {
    continue;
  }

  indexExportsFromSource(resolve(modPath), importSpecifier);
}

const BUILTIN_TYPES = new Set([
  'string',
  'number',
  'boolean',
  'unknown',
  'any',
  'null',
  'undefined',
  'void',
  'never',
  'object',
  'CustomEvent',
  'Event',
  'Record',
  'Array',
  'Partial',
  'Readonly',
  'HTMLElement',
  'EventTarget',
]);

/** @type {Map<string, Set<string>>} */
const usedImportsByModule = new Map();

function trackTypeImport(typeName) {
  const mod = typeToModule.get(typeName);
  if (!mod) return false;
  if (!usedImportsByModule.has(mod)) {
    usedImportsByModule.set(mod, new Set());
  }
  usedImportsByModule.get(mod).add(typeName);
  return true;
}

function sanitizeType(raw, genericParams = new Set()) {
  if (!raw) return 'any';
  let text = raw.trim().replace(/\s+/g, ' ');

  // Substitute class-level generic parameters (e.g. TData -> any) for JSX IntrinsicElements
  for (const param of genericParams) {
    text = text.replace(new RegExp(`\\b${param}\\b`, 'g'), 'any');
  }

  // Verify every uppercase identifier is either a built-in or an importable be-kit type
  const identifiers = text.match(/\b[A-Z][A-Za-z0-9_]*\b/g) ?? [];
  for (const id of identifiers) {
    if (BUILTIN_TYPES.has(id)) continue;
    if (!trackTypeImport(id)) {
      return 'any';
    }
  }

  return text;
}

function sanitizeEventType(raw, genericParams = new Set()) {
  if (!raw) return 'CustomEvent<any>';
  const cleaned = sanitizeType(raw, genericParams);
  if (cleaned === 'any') return 'CustomEvent<any>';
  if (cleaned.startsWith('CustomEvent<')) return cleaned;
  return `CustomEvent<${cleaned}>`;
}

/** @type {Array<{ tagName: string; className: string; props: Map<string, string>; events: Array<{ name: string; type: string }> }>} */
const elements = [];

for (const mod of cem.modules ?? []) {
  for (const decl of mod.declarations ?? []) {
    if (!decl.customElement || !decl.tagName) continue;

    // Detect class-level generic type parameters (e.g. TData on BeDataTable<TData>)
    const genericParams = new Set();
    if (decl.name === 'BeDataTable') {
      genericParams.add('TData');
    }

    const props = new Map();
    for (const attr of decl.attributes ?? []) {
      const typeText = sanitizeType(attr.type?.text || 'unknown', genericParams);
      props.set(attr.name, typeText);
      if (attr.fieldName && attr.fieldName !== attr.name) {
        props.set(attr.fieldName, typeText);
      }
    }
    for (const member of decl.members ?? []) {
      if (
        member.kind === 'field' &&
        !member.static &&
        member.privacy !== 'private' &&
        member.privacy !== 'protected'
      ) {
        const typeText = sanitizeType(member.type?.text || 'unknown', genericParams);
        if (!props.has(member.name)) {
          props.set(member.name, typeText);
        }
      }
    }

    const events = (decl.events ?? [])
      .filter((e) => Boolean(e.name))
      .map((e) => ({
        name: e.name,
        type: sanitizeEventType(e.type?.text, genericParams),
      }));

    elements.push({
      tagName: decl.tagName,
      className: decl.name,
      props,
      events,
    });
  }
}

elements.sort((a, b) => a.tagName.localeCompare(b.tagName));

const importLines = [...usedImportsByModule.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([modSpec, names]) => {
    const sortedNames = [...names].sort();
    return `import type {\n  ${sortedNames.join(',\n  ')},\n} from '${modSpec}';`;
  });

const interfaceLines = elements.map((el) => {
  const fields = [];
  for (const [name, type] of el.props.entries()) {
    const safeName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name) ? name : `'${name}'`;
    fields.push(`    ${safeName}?: ${type};`);
  }
  for (const ev of el.events) {
    // React 19 supports `on<EventName>` and direct custom event listeners
    fields.push(`    'on${ev.name}'?: (event: ${ev.type}) => void;`);
  }
  fields.push(`    slot?: string;`);
  fields.push(`    part?: string;`);
  fields.push(`    class?: string;`);
  fields.push(`    className?: string;`);
  fields.push(`    style?: any;`);
  fields.push(`    children?: any;`);
  fields.push(`    ref?: any;`);
  fields.push(`    [key: string]: any;`);
  return `  '${el.tagName}': {\n${fields.join('\n')}\n  };`;
});

const dts = `// Auto-generated from dist/custom-elements.json for React 19 & JSX consumers.
// Do not edit manually; run \`npm run build\`.

${importLines.join('\n\n')}

export interface BeKitIntrinsicElements {
${interfaceLines.join('\n')}
}

declare global {
  namespace JSX {
    interface IntrinsicElements extends BeKitIntrinsicElements {}
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements extends BeKitIntrinsicElements {}
  }
}
`;

writeFileSync(outPath, dts, 'utf8');
console.log(`Generated ${outPath} with ${elements.length} custom elements.`);
