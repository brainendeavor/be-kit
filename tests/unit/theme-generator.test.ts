import { describe, expect, it } from 'vitest';
import {
  BE_FONT_FAMILIES,
  DEFAULT_THEME_SPEC,
  FONT_PRESETS,
  FONT_PRESET_IDS,
  RAMP_STEPS,
  THEME_PRESETS,
  THEME_PRESET_IDS,
  compileTheme,
  getThemeFontAttributions,
  getThemeFontStylesheetUrl,
  getThemePromptTemplate,
  resolveThemeFonts,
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
    expect(prompt).toContain('"cut"');
  });

  it('compiles all cut corner radius sizes with bevel corner-shape and polygon clip fallbacks', () => {
    const cutPresets = [
      { radius: 'cut-sm', md: '0.5rem 0', lg: '0.75rem 0' },
      { radius: 'cut', md: '0.875rem 0', lg: '1.25rem 0' },
      { radius: 'cut-lg', md: '1.125rem 0', lg: '1.75rem 0' },
      { radius: 'cut-xl', md: '1.5rem 0', lg: '2.25rem 0' },
    ] as const;

    for (const preset of cutPresets) {
      const check = validateThemeSpec({ name: `Cut ${preset.radius}`, accent: '#0891b2', radius: preset.radius });
      expect(check.valid).toBe(true);

      const compiled = compileTheme({ name: `Cut ${preset.radius}`, accent: '#0891b2', radius: preset.radius });
      expect(compiled.passed).toBe(true);
      expect(compiled.shared['--be-corner-shape']).toBe('bevel');
      expect(compiled.shared['--be-radius-md']).toBe(preset.md);
      expect(compiled.shared['--be-radius-lg']).toBe(preset.lg);
      expect(compiled.shared['--be-clip-md']).toContain('polygon(');
      expect(compiled.shared['--be-clip-badge']).toContain('polygon(');
      expect(compiled.shared['--be-cut-stroke']).toBe('1.5px');
      expect(compiled.shared['--be-cut-md']).not.toBe('0px');
      expect(compiled.css).toContain('--be-corner-shape: bevel;');
    }

    const rounded = compileTheme({ name: 'Rounded', accent: '#2563eb', radius: 'md' });
    expect(rounded.shared['--be-cut-stroke']).toBe('0px');
    expect(rounded.shared['--be-cut-md']).toBe('0px');
    expect(rounded.shared['--be-clip-badge']).toBe('none');
  });

  it('compiles all built-in THEME_PRESETS with 100% WCAG 2.2 AA contrast pass rate', () => {
    expect(THEME_PRESET_IDS).toEqual(
      expect.arrayContaining(['cobalt', 'emerald', 'amber', 'violet', 'spectra', 'crimson', 'ink']),
    );

    for (const id of THEME_PRESET_IDS) {
      const spec = THEME_PRESETS[id];
      const compiled = compileTheme(spec);
      const failures = compiled.audit.filter((entry) => !entry.passed);
      expect(failures, `Failures for preset ${id}: ${JSON.stringify(failures)}`).toEqual([]);
      expect(compiled.passed).toBe(true);
    }
  });

  it('supports decoupled fontPreset selection, overrides, and license attributions', () => {
    expect(DEFAULT_THEME_SPEC.fontPreset).toBe('geist');
    expect(FONT_PRESET_IDS).toEqual(
      expect.arrayContaining(['geist', 'ibm-plex', 'atkinson', 'red-hat', 'hud', 'source', 'inter', 'mono', 'system']),
    );

    // Every registered font family carries an allowed OSS license and complete attribution metadata
    for (const meta of Object.values(BE_FONT_FAMILIES)) {
      expect(['OFL-1.1', 'MIT', 'Apache-2.0']).toContain(meta.license);
      expect(meta.author.length).toBeGreaterThan(0);
      expect(meta.copyright.length).toBeGreaterThan(0);
      expect(meta.homepage).toMatch(/^https:\/\//);
      expect(meta.fontsourcePackage).toMatch(/^@fontsource/);
    }

    // Precedence: explicit fonts > fontPreset > default (geist)
    const defaultCompiled = compileTheme(DEFAULT_THEME_SPEC);
    expect(defaultCompiled.shared['--be-font-sans']).toContain('Geist');
    expect(defaultCompiled.shared['--be-font-mono']).toContain('Geist Mono');

    const mixedCompiled = compileTheme({ ...THEME_PRESETS.spectra, fontPreset: 'mono' });
    expect(mixedCompiled.shared['--be-font-sans']).toContain('Intel One Mono');
    expect(mixedCompiled.shared['--be-font-mono']).toContain('Intel One Mono');

    const overrideCompiled = compileTheme({
      ...THEME_PRESETS.emerald,
      fonts: { mono: '"Custom Mono", monospace' },
    });
    expect(overrideCompiled.shared['--be-font-sans']).toContain('IBM Plex Sans');
    expect(overrideCompiled.shared['--be-font-mono']).toBe('"Custom Mono", monospace');

    // Validation rejects unknown fontPreset values
    const badPreset = validateThemeSpec({
      name: 'Bad Font',
      accent: '#2563eb',
      fontPreset: 'comic-sans-nonexistent',
    });
    expect(badPreset.valid).toBe(false);

    // Attributions & opt-in stylesheet URL
    const geistAttribs = getThemeFontAttributions(THEME_PRESETS.cobalt);
    expect(geistAttribs.map((a) => a.id)).toEqual(['geist', 'geist-mono']);

    const monoAttribs = getThemeFontAttributions('mono');
    expect(monoAttribs.map((a) => a.id)).toEqual(['intel-one-mono']);

    expect(getThemeFontAttributions('system')).toEqual([]);
    expect(getThemeFontStylesheetUrl('system')).toBeNull();
    expect(getThemeFontStylesheetUrl('red-hat')).toContain('Red+Hat+Text');
    expect(getThemeFontStylesheetUrl('red-hat')).toContain('Red+Hat+Mono');

    // resolveThemeFonts handles omitted input cleanly
    expect(resolveThemeFonts().sans).toBe(FONT_PRESETS.geist.sans);
  });
});
