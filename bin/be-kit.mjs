#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(__dirname, '..');

function printHelp() {
  console.log(`@brainendeavor/be-kit CLI

Usage:
  be-kit docs [tag-or-query]                    List components or print Markdown API docs
  be-kit theme presets [--json <name>]          List curated OKLCH presets or print preset JSON
  be-kit theme validate <spec.json>             Validate BeThemeSpec & run WCAG 2.2 AA contrast audit
  be-kit theme build <spec.json> [--out file]   Compile static zero-FOUC theme CSS
  be-kit init-ai [--target skills|agents|all] [--dir <path>]
                                                Install Agent Skills and/or AGENTS.md snippet

Examples:
  npx @brainendeavor/be-kit docs be-data-table
  npx @brainendeavor/be-kit theme presets --json emerald > be-theme.json
  npx @brainendeavor/be-kit theme validate be-theme.json
  npx @brainendeavor/be-kit theme build be-theme.json --out src/be-theme.css
  npx @brainendeavor/be-kit init-ai
`);
}

function runDocs(query) {
  const llmsFullPath = resolve(PKG_ROOT, 'dist/llms-full.txt');
  if (!existsSync(llmsFullPath)) {
    console.error('Error: dist/llms-full.txt not found. Run `npm run build` first.');
    process.exit(1);
  }
  const full = readFileSync(llmsFullPath, 'utf8');

  // Split into component sections starting with `### `<be-...>``
  const sectionRegex = /### `(<be-[a-z0-9-]+>)`[\s\S]*?(?=\n### `<be-|\n## |$)/g;
  const sections = [...full.matchAll(sectionRegex)].map((m) => ({
    tag: m[1].slice(1, -1),
    body: m[0].trim(),
  }));

  if (!query) {
    console.log(`Available @brainendeavor/be-kit components (${sections.length}):\n`);
    for (const s of sections) {
      const descMatch = s.body.match(/- \*\*Description\*\*: (.+)/);
      const summary = descMatch ? descMatch[1].split(/\.\s/)[0] + '.' : '';
      console.log(`  <${s.tag}>  ${summary}`);
    }
    console.log('\nRun `be-kit docs <tag>` for full attributes, properties, events, slots, and parts.');
    return;
  }

  const normalized = query.toLowerCase().replace(/^<|>$/g, '');
  const exact = sections.find(
    (s) => s.tag === normalized || s.tag === `be-${normalized}`,
  );
  const matches = exact
    ? [exact]
    : sections.filter((s) => s.tag.includes(normalized) || s.body.toLowerCase().includes(normalized));

  if (matches.length === 0) {
    console.error(`No component matched "${query}". Run \`be-kit docs\` to list all components.`);
    process.exit(1);
  }

  console.log(matches.map((m) => m.body).join('\n\n---\n\n'));
}

async function loadThemeModule() {
  const themeEntry = resolve(PKG_ROOT, 'dist/theme/index.js');
  if (!existsSync(themeEntry)) {
    console.error('Error: dist/theme/index.js not found. Run `npm run build` first.');
    process.exit(1);
  }
  return import(pathToFileURL(themeEntry).href);
}

function readJsonFile(filePath) {
  const abs = resolve(filePath);
  if (!existsSync(abs)) {
    console.error(`Error: File not found: ${abs}`);
    process.exit(1);
  }
  try {
    return JSON.parse(readFileSync(abs, 'utf8'));
  } catch (err) {
    console.error(`Error: Invalid JSON in ${abs}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

async function runTheme(args) {
  const [sub, ...rest] = args;
  const { THEME_PRESETS, compileTheme, validateThemeSpec } = await loadThemeModule();

  if (sub === 'presets') {
    const jsonIdx = rest.indexOf('--json');
    if (jsonIdx !== -1) {
      const name = rest[jsonIdx + 1];
      const preset = name ? THEME_PRESETS[name] : undefined;
      if (!preset) {
        console.error(
          `Unknown preset "${name ?? ''}". Available: ${Object.keys(THEME_PRESETS).join(', ')}`,
        );
        process.exit(1);
      }
      console.log(JSON.stringify(preset, null, 2));
      return;
    }

    console.log('Curated @brainendeavor/be-kit theme presets:\n');
    for (const [key, spec] of Object.entries(THEME_PRESETS)) {
      console.log(
        `  ${key.padEnd(15)} ${spec.name.padEnd(24)} accent=${spec.accent}  radius=${spec.radius ?? 'md'}  density=${spec.density ?? 'comfortable'}`,
      );
    }
    console.log('\nExport a preset as JSON: `be-kit theme presets --json emerald > be-theme.json`');
    return;
  }

  if (sub === 'validate') {
    const file = rest[0];
    if (!file) {
      console.error('Usage: be-kit theme validate <spec.json>');
      process.exit(1);
    }
    const raw = readJsonFile(file);
    const res = validateThemeSpec(raw);
    if (!res.valid) {
      console.error('Theme validation failed:');
      for (const e of res.errors) console.error(`  - ${e}`);
      process.exit(1);
    }

    const compiled = compileTheme(res.spec);
    const failing = compiled.audit.filter((entry) => !entry.passed);
    console.log(`Theme "${compiled.spec.name}" is valid (${compiled.audit.length} WCAG 2.2 AA pairs audited).`);
    for (const entry of compiled.audit) {
      const mark = entry.passed ? 'PASS' : 'FAIL';
      console.log(
        `  [${mark}] ${entry.mode.padEnd(5)} ${entry.pair.padEnd(32)} ${entry.ratio.toFixed(2)}:1 (min ${entry.required}:1)`,
      );
    }
    if (failing.length > 0) {
      console.error(`\n${failing.length} contrast pair(s) failed WCAG 2.2 AA.`);
      process.exit(1);
    }
    return;
  }

  if (sub === 'build') {
    const file = rest[0];
    if (!file) {
      console.error('Usage: be-kit theme build <spec.json> [--out <theme.css>]');
      process.exit(1);
    }
    const raw = readJsonFile(file);
    const res = validateThemeSpec(raw);
    if (!res.valid) {
      console.error('Theme validation failed:');
      for (const e of res.errors) console.error(`  - ${e}`);
      process.exit(1);
    }
    const compiled = compileTheme(res.spec);
    const outIdx = rest.indexOf('--out');
    if (outIdx !== -1 && rest[outIdx + 1]) {
      const outPath = resolve(rest[outIdx + 1]);
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, `${compiled.css}\n`, 'utf8');
      console.log(`Wrote compiled theme CSS for "${compiled.spec.name}" to ${outPath}`);
    } else {
      console.log(compiled.css);
    }
    return;
  }

  console.error('Usage: be-kit theme <presets|validate|build> ...');
  process.exit(1);
}

function runInitAi(args) {
  let target = 'all';
  let baseDir = process.cwd();

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--target' && args[i + 1]) {
      target = args[++i];
    } else if (args[i] === '--dir' && args[i + 1]) {
      baseDir = resolve(args[++i]);
    }
  }

  if (!['skills', 'agents', 'all'].includes(target)) {
    console.error('Invalid --target. Use one of: skills, agents, all');
    process.exit(1);
  }

  if (target === 'skills' || target === 'all') {
    for (const skillName of ['be-kit', 'be-kit-theming']) {
      const src = resolve(PKG_ROOT, 'skills', skillName, 'SKILL.md');
      const destDir = resolve(baseDir, '.agents/skills', skillName);
      const dest = resolve(destDir, 'SKILL.md');
      mkdirSync(destDir, { recursive: true });
      copyFileSync(src, dest);
      console.log(`Installed skill: ${dest}`);
    }
  }

  if (target === 'agents' || target === 'all') {
    const agentsPath = resolve(baseDir, 'AGENTS.md');
    const marker = '<!-- be-kit-ai-guide -->';
    const snippet = [
      '',
      marker,
      '## UI Components (`@brainendeavor/be-kit`)',
      '- Read `node_modules/@brainendeavor/be-kit/dist/llms.txt` and `dist/llms-full.txt` (or `https://be-kit.brainendeavor.com/llms.txt`) before using `be-*` components.',
      '- Import `@brainendeavor/be-kit/tokens.css` once at app entry, pass arrays/objects as JS properties, listen to `be-*` events, and customize via `--be-*` tokens or `::part()`.',
      '- Validate custom themes with `npx @brainendeavor/be-kit theme validate <spec.json>`.',
      '',
    ].join('\n');

    if (existsSync(agentsPath)) {
      const existing = readFileSync(agentsPath, 'utf8');
      if (!existing.includes(marker)) {
        writeFileSync(agentsPath, `${existing.trimEnd()}\n${snippet}`, 'utf8');
        console.log(`Appended be-kit guidance to ${agentsPath}`);
      } else {
        console.log(`be-kit guidance already present in ${agentsPath}`);
      }
    } else {
      writeFileSync(agentsPath, `# AGENTS.md\n${snippet}`, 'utf8');
      console.log(`Created ${agentsPath}`);
    }
  }
}

const [, , command, ...args] = process.argv;

if (!command || command === '-h' || command === '--help' || command === 'help') {
  printHelp();
} else if (command === 'docs') {
  runDocs(args[0]);
} else if (command === 'theme') {
  await runTheme(args);
} else if (command === 'init-ai') {
  runInitAi(args);
} else {
  console.error(`Unknown command: ${command}\n`);
  printHelp();
  process.exit(1);
}
