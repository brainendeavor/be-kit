import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
const cem = JSON.parse(readFileSync(resolve('dist/custom-elements.json'), 'utf8'));
const tokensCss = readFileSync(resolve('src/theme/tokens.css'), 'utf8');

const schemaModUrl = pathToFileURL(resolve('dist/theme/schema.js')).href;
const { THEME_JSON_SCHEMA, DEFAULT_THEME_SPEC } = await import(schemaModUrl);
const presetsModUrl = pathToFileURL(resolve('dist/theme/presets.js')).href;
const { THEME_PRESETS } = await import(presetsModUrl);

// 1. Emit dist/theme.schema.json
const themeSchemaOut = resolve('dist/theme.schema.json');
writeFileSync(themeSchemaOut, `${JSON.stringify(THEME_JSON_SCHEMA, null, 2)}\n`, 'utf8');

// 2. Copy docs/AI_GUIDE.md -> dist/AGENTS.md (consumer-facing AI guide)
const aiGuideSrc = resolve('docs/AI_GUIDE.md');
const distAgentsOut = resolve('dist/AGENTS.md');
if (existsSync(aiGuideSrc)) {
  copyFileSync(aiGuideSrc, distAgentsOut);
}

// 3. Parse components from dist/custom-elements.json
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

const FORM_DIRS = new Set([
  'button',
  'input',
  'textarea',
  'checkbox',
  'switch',
  'select',
  'segmented-control',
  'slider',
  'radio-group',
  'combobox',
  'file-upload',
]);
const OVERLAY_DIRS = new Set([
  'dialog',
  'drawer',
  'popover',
  'tooltip',
  'menu',
  'toast',
  'notification-center',
]);

function categoryForDir(dir) {
  if (dir === 'data-table' || dir === 'data-bar') return 'Data Table';
  if (OBSERVABILITY_DIRS.has(dir)) return 'Developer & Observability Pack';
  if (FORM_DIRS.has(dir)) return 'Form Controls';
  if (OVERLAY_DIRS.has(dir)) return 'Overlays, Menus & Feedback';
  return 'Core Layout & Display';
}

function firstSentence(text = '') {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const match = cleaned.match(/^(.+?\.)(?:\s|$)/);
  return match ? match[1] : cleaned;
}

const components = [];
for (const mod of cem.modules ?? []) {
  const dirMatch = (mod.path || '').match(/^src\/components\/([^/]+)\//);
  if (!dirMatch) continue;
  const dir = dirMatch[1];
  const importPath = `${pkg.name}/components/${dir}`;

  for (const decl of mod.declarations ?? []) {
    if (!decl.customElement || !decl.tagName) continue;

    const attrs = (decl.attributes ?? []).map((a) => ({
      name: a.name,
      fieldName: a.fieldName || a.name,
      type: a.type?.text || 'string',
      default: a.default,
      description: a.description?.replace(/\s+/g, ' ').trim() || '',
    }));

    const attrFields = new Set(attrs.map((a) => a.fieldName));
    const props = (decl.members ?? [])
      .filter(
        (m) =>
          m.kind === 'field' &&
          !m.static &&
          m.privacy !== 'private' &&
          m.privacy !== 'protected' &&
          !attrFields.has(m.name),
      )
      .map((m) => ({
        name: m.name,
        type: m.type?.text || 'unknown',
        default: m.default,
        description: m.description?.replace(/\s+/g, ' ').trim() || '',
      }));

    const methods = (decl.members ?? [])
      .filter(
        (m) =>
          m.kind === 'method' &&
          !m.static &&
          m.privacy !== 'private' &&
          m.privacy !== 'protected' &&
          !m.name.startsWith('_') &&
          !['connectedCallback', 'disconnectedCallback', 'firstUpdated', 'updated', 'willUpdate', 'render', 'formResetCallback', 'formDisabledCallback', 'formStateRestoreCallback'].includes(
            m.name,
          ),
      )
      .map((m) => {
        const params = (m.parameters ?? [])
          .map((p) => `${p.name}${p.optional ? '?' : ''}: ${p.type?.text || 'any'}`)
          .join(', ');
        const ret = m.return?.type?.text || 'void';
        return {
          signature: `${m.name}(${params}): ${ret}`,
          description: m.description?.replace(/\s+/g, ' ').trim() || '',
        };
      });

    const slots = (decl.slots ?? []).map((s) => ({
      name: s.name || '(default)',
      description: s.description?.replace(/\s+/g, ' ').trim() || '',
    }));

    const events = (decl.events ?? []).map((e) => ({
      name: e.name,
      type: e.type?.text || 'CustomEvent<any>',
      description: e.description?.replace(/\s+/g, ' ').trim() || '',
    }));

    const cssParts = (decl.cssParts ?? []).map((p) => ({
      name: p.name,
      description: p.description?.replace(/\s+/g, ' ').trim() || '',
    }));

    const cssProps = (decl.cssProperties ?? []).map((p) => ({
      name: p.name,
      description: p.description?.replace(/\s+/g, ' ').trim() || '',
    }));

    components.push({
      tagName: decl.tagName,
      className: decl.name,
      dir,
      category: categoryForDir(dir),
      importPath,
      summary: firstSentence(decl.description),
      description: (decl.description || '').replace(/\s+/g, ' ').trim(),
      attrs,
      props,
      methods,
      slots,
      events,
      cssParts,
      cssProps,
    });
  }
}

components.sort((a, b) => a.tagName.localeCompare(b.tagName));

// 4. Parse --be-* semantic design tokens from src/theme/tokens.css
const tokenSections = [];
let currentSection = 'Tokens';
let currentTokens = [];
for (const line of tokensCss.split('\n')) {
  const secMatch = line.match(/^\s*\/\*\s*([^*]+?)\s*\*\/\s*$/);
  if (secMatch) {
    if (currentTokens.length) {
      tokenSections.push({ section: currentSection, tokens: currentTokens });
      currentTokens = [];
    }
    currentSection = secMatch[1];
    continue;
  }
  const tokMatch = line.match(/^\s*(--be-[a-z0-9-]+)\s*:\s*([^;]+);/);
  if (tokMatch && !line.includes('data-density')) {
    currentTokens.push({ name: tokMatch[1], value: tokMatch[2].trim() });
  }
}
if (currentTokens.length) {
  tokenSections.push({ section: currentSection, tokens: currentTokens });
}

// 5. Generate dist/llms.txt (compact agent index)
const CATEGORY_ORDER = [
  'Core Layout & Display',
  'Form Controls',
  'Overlays, Menus & Feedback',
  'Data Table',
  'Developer & Observability Pack',
];

const llmsLines = [
  `# ${pkg.name} (v${pkg.version})`,
  '',
  `> ${pkg.description}`,
  '',
  `- Live Playground & Theme Studio: ${pkg.homepage}`,
  `- Live AI Reference: ${pkg.homepage}/llms-full.txt`,
  `- Theme JSON Schema: ${pkg.homepage}/theme.schema.json`,
  `- Source: https://github.com/brainendeavor/be-kit`,
  '',
  '## Quickstart',
  '',
  '```bash',
  `npm install ${pkg.name}`,
  '```',
  '',
  '### Tree-shakeable imports (recommended)',
  '```ts',
  `import '${pkg.name}/tokens.css';`,
  `import '${pkg.name}/components/button';`,
  `import '${pkg.name}/components/data-table';`,
  `import '${pkg.name}/observability'; // optional observability pack`,
  '```',
  '',
  '### React 19 JSX types',
  '```ts',
  `import '${pkg.name}/jsx';`,
  '```',
  '',
  '### Vanilla HTML autoloader',
  '```html',
  `<link rel="stylesheet" href="${pkg.name}/tokens.css" />`,
  `<script type="module" src="${pkg.name}/autoloader"></script>`,
  '```',
  '',
  '### AI-Ready OKLCH Theme Engine',
  '```ts',
  `import { applyTheme, setThemeMode, setThemeDensity } from '${pkg.name}/theme';`,
  '',
  "applyTheme({ name: 'Ops', accent: '#059669', neutral: { hue: 165, chroma: 0.01 }, radius: 'md' });",
  "setThemeMode('dark');       // 'system' | 'light' | 'dark'",
  "setThemeDensity('compact'); // 'comfortable' | 'compact'",
  '```',
  '',
  '## Critical Rules for AI Coding Agents',
  '',
  `1. **Always load tokens**: Import \`${pkg.name}/tokens.css\` once at app entry (uses \`@layer be-tokens\`).`,
  '2. **Properties vs. attributes**: Pass arrays/objects (`columns`, `data`, `commands`, `entries`, `spans`, `items`, `values`, `options`) as JS properties (React 19 JSX supports them natively; in vanilla HTML assign `el.data = [...]`, never HTML string attributes).',
  '3. **Event naming**: All custom events are prefixed `be-*` (e.g. `be-change`, `be-row-click`, `be-open-change`). Bind with `onbe-*` in React 19 JSX, `addEventListener("be-*", ...)` in vanilla JS, `@be-*` in Vue 3, `onbe-*` in Svelte 5.',
  '4. **Controlled state**: Cancelable `be-*` events support `e.preventDefault()` so Flux/Redux/React stores own state transitions.',
  '5. **Shadow DOM styling**: Never target internal shadow classes. Customize via `--be-*` CSS custom properties or `::part(...)` selectors.',
  '6. **Icons**: Built-in chrome icons work automatically. For app icons, register SVGs via `registerIcon(name, svg)` or `registerIconLibrary("lucide", resolver, { setAsDefault: true })` from `@brainendeavor/be-kit/components/icon`.',
  '7. **Imperative helpers**: Use `confirmDialog(...)` from `components/dialog` and `toast.show(...)` from `components/toast` for one-shot dialogs/toasts.',
  '',
  `## Component Catalog (${components.length} Custom Elements)`,
  '',
];

for (const cat of CATEGORY_ORDER) {
  const group = components.filter((c) => c.category === cat);
  if (!group.length) continue;
  llmsLines.push(`### ${cat}`);
  for (const c of group) {
    llmsLines.push(`- \`<${c.tagName}>\` (\`./components/${c.dir}\`): ${c.summary}`);
  }
  llmsLines.push('');
}

llmsLines.push(
  '## CLI & Machine-Readable Files',
  '',
  `- \`npx @brainendeavor/be-kit docs [tag]\`: Print compact API docs for any \`be-*\` component`,
  `- \`npx @brainendeavor/be-kit theme validate <spec.json>\`: Validate a \`BeThemeSpec\` and run WCAG 2.2 AA contrast audit`,
  `- \`npx @brainendeavor/be-kit theme build <spec.json> --out theme.css\`: Compile static zero-FOUC theme CSS`,
  `- \`npx @brainendeavor/be-kit init-ai\`: Install portable Agent Skills (\`SKILL.md\`) into your repository`,
  `- \`${pkg.name}/llms-full.txt\` (${pkg.homepage}/llms-full.txt): Complete Markdown API reference for all ${components.length} components, events, slots, parts, and \`--be-*\` tokens`,
  `- \`${pkg.name}/AGENTS.md\` (${pkg.homepage}/AGENTS.md): Detailed integration & framework playbook for AI coding agents`,
  `- \`${pkg.name}/theme.schema.json\` (${pkg.homepage}/theme.schema.json): JSON Schema (Draft 2020-12) for \`BeThemeSpec\``,
  `- \`${pkg.name}/custom-elements.json\`: Standard Custom Elements Manifest for IDE tooling`,
  '',
);

const llmsOut = resolve('dist/llms.txt');
writeFileSync(llmsOut, llmsLines.join('\n'), 'utf8');

// 6. Generate dist/llms-full.txt (complete compact Markdown API reference)
const fullLines = [
  `# ${pkg.name} — Complete AI Reference (v${pkg.version})`,
  '',
  'Auto-generated from `dist/custom-elements.json`, `src/theme/tokens.css`, and `THEME_JSON_SCHEMA`.',
  '',
  '## Imperative Helpers',
  '',
  `- \`confirmDialog(options)\` (\`${pkg.name}/components/dialog\`): Promise-based confirmation modal returning \`Promise<boolean>\`.`,
  `- \`toast.show(options)\` / \`toast.dismiss(id)\` (\`${pkg.name}/components/toast\`): Programmatic toast stack.`,
  `- \`notifications\` store (\`${pkg.name}/components/notification-center\`): Shared reactive inbox store (\`add\`, \`markRead\`, \`markAllRead\`, \`dismiss\`, \`clear\`).`,
  `- \`registerIcon(name, svg)\` / \`registerIconLibrary(name, resolver, opts)\` (\`${pkg.name}/components/icon\`): Register custom SVG icons or icon libraries.`,
  `- \`applyTheme(spec)\`, \`compileTheme(spec)\`, \`validateThemeSpec(input)\`, \`resetTheme()\`, \`setThemeMode(mode)\`, \`setThemeDensity(density)\`, \`getThemePromptTemplate(brief)\` (\`${pkg.name}/theme\`).`,
  '',
  '## Components',
  '',
];

for (const c of components) {
  fullLines.push(`### \`<${c.tagName}>\` (\`${c.className}\`)`);
  fullLines.push(`- **Import**: \`import '${c.importPath}';\``);
  if (c.description) fullLines.push(`- **Description**: ${c.description}`);

  if (c.attrs.length) {
    fullLines.push('- **Attributes**:');
    for (const a of c.attrs) {
      const def = a.default !== undefined ? ` (default: \`${a.default}\`)` : '';
      const desc = a.description ? ` — ${a.description}` : '';
      fullLines.push(`  - \`${a.name}\`: \`${a.type}\`${def}${desc}`);
    }
  }

  if (c.props.length) {
    fullLines.push('- **JS Properties**:');
    for (const p of c.props) {
      const desc = p.description ? ` — ${p.description}` : '';
      fullLines.push(`  - \`${p.name}\`: \`${p.type}\`${desc}`);
    }
  }

  if (c.events.length) {
    fullLines.push('- **Events**:');
    for (const e of c.events) {
      const desc = e.description ? ` — ${e.description}` : '';
      fullLines.push(`  - \`${e.name}\` (\`${e.type}\`)${desc}`);
    }
  }

  if (c.slots.length) {
    fullLines.push('- **Slots**:');
    for (const s of c.slots) {
      const desc = s.description ? ` — ${s.description}` : '';
      fullLines.push(`  - \`${s.name}\`${desc}`);
    }
  }

  if (c.cssParts.length) {
    fullLines.push('- **CSS Parts**:');
    for (const p of c.cssParts) {
      const desc = p.description ? ` — ${p.description}` : '';
      fullLines.push(`  - \`::part(${p.name})\`${desc}`);
    }
  }

  if (c.cssProps.length) {
    fullLines.push('- **Component CSS Custom Properties**:');
    for (const p of c.cssProps) {
      const desc = p.description ? ` — ${p.description}` : '';
      fullLines.push(`  - \`${p.name}\`${desc}`);
    }
  }

  if (c.methods.length) {
    fullLines.push('- **Methods**:');
    for (const m of c.methods) {
      const desc = m.description ? ` — ${m.description}` : '';
      fullLines.push(`  - \`${m.signature}\`${desc}`);
    }
  }

  fullLines.push('');
}

fullLines.push('## Design Tokens (`@brainendeavor/be-kit/tokens.css`)', '');
for (const { section, tokens } of tokenSections) {
  fullLines.push(`### ${section}`);
  for (const t of tokens) {
    fullLines.push(`- \`${t.name}\`: \`${t.value}\``);
  }
  fullLines.push('');
}

fullLines.push(
  '## Theme JSON Schema (`BeThemeSpec`)',
  '',
  '```json',
  JSON.stringify(THEME_JSON_SCHEMA, null, 2),
  '```',
  '',
  '### Default Theme Spec (`DEFAULT_THEME_SPEC`)',
  '',
  '```json',
  JSON.stringify(DEFAULT_THEME_SPEC, null, 2),
  '```',
  '',
  '### Built-in Theme Presets (`THEME_PRESETS`)',
  '',
  'Available preset keys: ' + Object.keys(THEME_PRESETS).map((k) => `\`${k}\``).join(', ') + '.',
  '',
  '```json',
  JSON.stringify(THEME_PRESETS, null, 2),
  '```',
  '',
);

const llmsFullOut = resolve('dist/llms-full.txt');
writeFileSync(llmsFullOut, fullLines.join('\n'), 'utf8');

console.log(
  `Generated AI docs: dist/llms.txt (${Buffer.byteLength(llmsLines.join('\n'))} B), ` +
    `dist/llms-full.txt (${Buffer.byteLength(fullLines.join('\n'))} B), ` +
    `dist/theme.schema.json.`,
);
