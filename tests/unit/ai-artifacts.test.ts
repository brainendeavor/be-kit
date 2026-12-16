import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_JSON_SCHEMA } from '../../src/theme/schema.js';

const ROOT = resolve(import.meta.dirname, '../..');

describe('AI agent artifacts & type metadata', () => {
  it('generates compact dist/llms.txt covering every custom element', () => {
    const cem = JSON.parse(readFileSync(resolve(ROOT, 'dist/custom-elements.json'), 'utf8'));
    const llmsTxt = readFileSync(resolve(ROOT, 'dist/llms.txt'), 'utf8');

    expect(Buffer.byteLength(llmsTxt, 'utf8')).toBeLessThan(12 * 1024);

    const tagNames: string[] = [];
    for (const mod of cem.modules ?? []) {
      for (const decl of mod.declarations ?? []) {
        if (decl.customElement && decl.tagName) {
          tagNames.push(decl.tagName);
        }
      }
    }

    expect(tagNames.length).toBeGreaterThanOrEqual(39);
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
  });
});
