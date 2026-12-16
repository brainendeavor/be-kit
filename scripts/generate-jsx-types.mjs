import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cemPath = resolve('dist/custom-elements.json');
const outPath = resolve('dist/jsx.d.ts');

const cem = JSON.parse(readFileSync(cemPath, 'utf8'));

/** @type {Array<{ tagName: string; className: string; props: Map<string, string>; events: string[] }>} */
const elements = [];

for (const mod of cem.modules ?? []) {
  for (const decl of mod.declarations ?? []) {
    if (!decl.customElement || !decl.tagName) continue;

    const props = new Map();
    for (const attr of decl.attributes ?? []) {
      const typeText = attr.type?.text || 'unknown';
      props.set(attr.name, typeText);
      if (attr.fieldName && attr.fieldName !== attr.name) {
        props.set(attr.fieldName, typeText);
      }
    }
    for (const member of decl.members ?? []) {
      if (member.kind === 'field' && member.privacy !== 'private' && member.privacy !== 'protected') {
        const typeText = member.type?.text || 'unknown';
        if (!props.has(member.name)) {
          props.set(member.name, typeText);
        }
      }
    }

    const events = (decl.events ?? []).map((e) => e.name).filter(Boolean);
    elements.push({
      tagName: decl.tagName,
      className: decl.name,
      props,
      events,
    });
  }
}

elements.sort((a, b) => a.tagName.localeCompare(b.tagName));

function sanitizeType(raw) {
  if (!raw) return 'any';
  const trimmed = raw.trim();
  // Keep primitive & literal unions clean; fall back to `any` for unimported local types
  if (/^(string|number|boolean|unknown|any|null|undefined|\s|\||'|")+$/.test(trimmed)) {
    return trimmed;
  }
  return 'any';
}

const interfaceLines = elements.map((el) => {
  const fields = [];
  for (const [name, type] of el.props.entries()) {
    const safeName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name) ? name : `'${name}'`;
    fields.push(`    ${safeName}?: ${sanitizeType(type)};`);
  }
  for (const ev of el.events) {
    // React 19 supports `on<EventName>` and direct custom event listeners
    fields.push(`    'on${ev}'?: (event: CustomEvent<any>) => void;`);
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
