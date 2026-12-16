import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME_SPEC,
  RAMP_STEPS,
  compileTheme,
  getThemePromptTemplate,
  validateThemeSpec,
} from '../../src/theme/index.js';

describe('Theme schema & WCAG 2.2 AA generator', () => {
  it('validates valid theme specs and rejects invalid ones', () => {
    const ok = validateThemeSpec({ name: 'Test', accent: '#0ea5e9', radius: 'lg' });
    expect(ok.valid).toBe(true);

    const bad = validateThemeSpec({ name: '', accent: 'not-a-color', radius: 'huge' });
    expect(bad.valid).toBe(false);
    if (!bad.valid) {
      expect(bad.errors.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('compiles default theme with all 4.5:1 text and 3:1 non-text/chart pairs passing', () => {
    const compiled = compileTheme(DEFAULT_THEME_SPEC);
    expect(compiled.passed).toBe(true);
    expect(compiled.audit.length).toBeGreaterThanOrEqual(38);
    expect(compiled.css).toContain('@layer be-tokens');
    expect(compiled.css).toContain('light-dark(');
    expect(compiled.css).toContain('--be-font-mono:');
    expect(compiled.css).toContain('--be-status-info:');
    expect(compiled.css).toContain('--be-status-neutral:');
    for (let i = 1; i <= 6; i += 1) {
      expect(compiled.css).toContain(`--be-chart-${i}:`);
    }
    for (const step of RAMP_STEPS) {
      expect(compiled.ramps.accent[step]).toBeDefined();
      expect(compiled.ramps.neutral[step]).toBeDefined();
    }
  });

  it('guarantees WCAG AA contrast even for extreme/challenging AI seed colors', () => {
    const seeds = ['#ffff00', '#00ff88', '#ff00ff', '#111111', '#eeeeee', '#f97316'];
    for (const accent of seeds) {
      const compiled = compileTheme({ name: `Seed ${accent}`, accent });
      const failures = compiled.audit.filter((entry) => !entry.passed);
      expect(failures, `Failures for ${accent}: ${JSON.stringify(failures)}`).toEqual([]);
      expect(compiled.passed).toBe(true);
    }
  });

  it('generates a copyable LLM prompt template containing the JSON schema', () => {
    const prompt = getThemePromptTemplate('Dark observability console');
    expect(prompt).toContain('BeThemeSpec');
    expect(prompt).toContain('Dark observability console');
  });
});
