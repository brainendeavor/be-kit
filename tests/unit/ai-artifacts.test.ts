import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileTheme } from '../../src/theme/generator.js';
import { THEME_PRESETS } from '../../src/theme/presets.js';
import { THEME_JSON_SCHEMA, validateThemeSpec } from '../../src/theme/schema.js';

const ROOT = resolve(import.meta.dirname, '../..');

describe('AI agent artifacts & type metadata', () => {
  it('generates compact dist/llms.txt covering every custom element', () => {
    const cem = JSON.parse(readFileSync(resolve(ROOT, 'dist/custom-elements.json'), 'utf8'));
    const llmsTxt = readFileSync(resolve(ROOT, 'dist/llms.txt'), 'utf8');

    expect(Buffer.byteLength(llmsTxt, 'utf8')).toBeLessThan(16 * 1024);

    const tagNames: string[] = [];
    for (const mod of cem.modules ?? []) {
      for (const decl of mod.declarations ?? []) {
        if (decl.customElement && decl.tagName) {
          tagNames.push(decl.tagName);
        }
      }
    }

    expect(tagNames.length).toBeGreaterThanOrEqual(47);
    expect(tagNames).toContain('be-page-header');
    expect(tagNames).toContain('be-kv-list');
    expect(tagNames).toContain('be-kv-item');
    expect(tagNames).toContain('be-resize-handle');
    expect(tagNames).toContain('be-json-viewer');
    expect(tagNames).toContain('be-frame');
    expect(tagNames).toContain('be-tile');
    expect(tagNames).toContain('be-flow');
    for (const tag of tagNames) {
      expect(llmsTxt).toContain(`\`<${tag}>\``);
    }
  });

  it('generates dist/llms-full.txt with all components and semantic design tokens', () => {
    const cem = JSON.parse(readFileSync(resolve(ROOT, 'dist/custom-elements.json'), 'utf8'));
    const tokensCss = readFileSync(resolve(ROOT, 'src/theme/tokens.css'), 'utf8');
    const llmsFull = readFileSync(resolve(ROOT, 'dist/llms-full.txt'), 'utf8');

    for (const mod of cem.modules ?? []) {
      for (const decl of mod.declarations ?? []) {
        if (decl.customElement && decl.tagName) {
          expect(llmsFull).toContain(`### \`<${decl.tagName}>\``);
          for (const ev of decl.events ?? []) {
            expect(ev.type?.text).toBeTruthy();
            expect(llmsFull).toContain(`\`${ev.name}\``);
          }
        }
      }
    }

    const tokenNames = new Set(
      [...tokensCss.matchAll(/(--be-[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
    );
    for (const token of tokenNames) {
      expect(llmsFull).toContain(`\`${token}\``);
    }
  });

  it('emits dist/theme.schema.json matching THEME_JSON_SCHEMA', () => {
    const schemaJson = JSON.parse(readFileSync(resolve(ROOT, 'dist/theme.schema.json'), 'utf8'));
    expect(schemaJson).toEqual(THEME_JSON_SCHEMA);
  });

  it('ships consumer dist/AGENTS.md and portable Agent Skills', () => {
    const distAgents = readFileSync(resolve(ROOT, 'dist/AGENTS.md'), 'utf8');
    const aiGuide = readFileSync(resolve(ROOT, 'docs/AI_GUIDE.md'), 'utf8');
    expect(distAgents).toBe(aiGuide);

    for (const skillPath of ['skills/be-kit/SKILL.md', 'skills/be-kit-theming/SKILL.md']) {
      const fullPath = resolve(ROOT, skillPath);
      expect(existsSync(fullPath)).toBe(true);
      const content = readFileSync(fullPath, 'utf8');
      expect(content).toMatch(/^---\nname: [a-z0-9-]+\ndescription: .+\n---/s);
    }
  });

  it('generates strict dist/jsx.d.ts without static field leaks', () => {
    const jsxDts = readFileSync(resolve(ROOT, 'dist/jsx.d.ts'), 'utf8');
    expect(jsxDts).not.toContain('shadowRootOptions');
    expect(jsxDts).toContain('BeButtonVariant');
    expect(jsxDts).toContain('BeTableColumn<any>');
    expect(jsxDts).toContain('CustomEvent<BeRowClickDetail<any>>');
    expect(jsxDts).toContain('CustomEvent<BeCommandSelectDetail>');
    expect(jsxDts).toContain('CustomEvent<BeNavGroupToggleDetail>');
    expect(jsxDts).toContain('CustomEvent<BeKvCopyDetail>');
    expect(jsxDts).toContain('CustomEvent<BeResizeDetail>');
    expect(jsxDts).toContain('CustomEvent<BeJsonQueryChangeDetail>');
    expect(jsxDts).toContain('CustomEvent<BeFrameToggleDetail>');
    expect(jsxDts).toContain('CustomEvent<BeFlowNodeSelectDetail>');
    expect(jsxDts).toContain("'be-page-header'");
    expect(jsxDts).toContain("'be-kv-list'");
    expect(jsxDts).toContain("'be-kv-item'");
    expect(jsxDts).toContain("'be-resize-handle'");
    expect(jsxDts).toContain("'be-json-viewer'");
    expect(jsxDts).toContain("'be-frame'");
    expect(jsxDts).toContain("'be-tile'");
    expect(jsxDts).toContain("'be-flow'");
  });

  it('validates all curated THEME_PRESETS and passes WCAG 2.2 AA contrast audits', () => {
    const entries = Object.entries(THEME_PRESETS);
    expect(entries.length).toBeGreaterThanOrEqual(6);

    for (const [key, spec] of entries) {
      const check = validateThemeSpec(spec);
      expect(check.valid, `Preset ${key} should be valid`).toBe(true);
      if (check.valid) {
        const compiled = compileTheme(check.spec);
        const failing = compiled.audit.filter((a) => !a.passed);
        expect(failing, `Preset ${key} failed WCAG pairs`).toEqual([]);
      }
    }
  });

  it('runs zero-dep CLI commands (docs, theme presets/validate/build, init-ai)', () => {
    const cli = resolve(ROOT, 'bin/be-kit.mjs');
    const docsOut = execFileSync(process.execPath, [cli, 'docs', 'be-data-table'], {
      encoding: 'utf8',
    });
    expect(docsOut).toContain('### `<be-data-table>`');
    expect(docsOut).toContain('be-row-click');

    const presetJson = execFileSync(
      process.execPath,
      [cli, 'theme', 'presets', '--json', 'emerald'],
      { encoding: 'utf8' },
    );
    expect(JSON.parse(presetJson).accent).toBe('#059669');

    const dir = mkdtempSync(join(tmpdir(), 'be-kit-cli-'));
    try {
      const specPath = join(dir, 'theme.json');
      const cssOutPath = join(dir, 'theme.css');
      writeFileSync(specPath, presetJson, 'utf8');

      const valOut = execFileSync(process.execPath, [cli, 'theme', 'validate', specPath], {
        encoding: 'utf8',
      });
      expect(valOut).toContain('is valid');

      execFileSync(process.execPath, [cli, 'theme', 'build', specPath, '--out', cssOutPath], {
        encoding: 'utf8',
      });
      expect(readFileSync(cssOutPath, 'utf8')).toContain('--be-accent-primary');

      execFileSync(process.execPath, [cli, 'init-ai', '--dir', dir], { encoding: 'utf8' });
      expect(existsSync(join(dir, '.agents/skills/be-kit/SKILL.md'))).toBe(true);
      expect(existsSync(join(dir, '.agents/skills/be-kit-theming/SKILL.md'))).toBe(true);
      expect(readFileSync(join(dir, 'AGENTS.md'), 'utf8')).toContain('be-kit-ai-guide');

      // Invalid spec must exit non-zero
      const badPath = join(dir, 'bad.json');
      writeFileSync(badPath, JSON.stringify({ name: '', accent: 'not-a-hex' }), 'utf8');
      expect(() =>
        execFileSync(process.execPath, [cli, 'theme', 'validate', badPath], { stdio: 'pipe' }),
      ).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
