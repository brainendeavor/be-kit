---
name: be-kit-theming
description: Design, validate, contrast-audit, and apply OKLCH light/dark themes for @brainendeavor/be-kit using BeThemeSpec, THEME_JSON_SCHEMA, validateThemeSpec(), compileTheme(), and applyTheme(). Use when creating brand themes, customizing --be-* tokens, or generating static theme CSS.
---

# `@brainendeavor/be-kit` OKLCH Theming Skill

`@brainendeavor/be-kit` includes an AI-ready OKLCH theme engine that takes a compact `BeThemeSpec` JSON object and automatically generates:
- Perceptual 50–950 OKLCH color ramps with sRGB gamut clamping
- Automatic `light-dark()` tokens for light and dark modes
- A 6-color qualitative data-visualization palette (`--be-chart-1..6`)
- WCAG 2.2 AA contrast enforcement (≥ 4.5:1 text, ≥ 3:1 UI & charts) with a full audit report

## Schema (`BeThemeSpec`)

See `node_modules/@brainendeavor/be-kit/dist/theme.schema.json` for the Draft 2020-12 JSON Schema.

Required fields:
- `name`: non-empty string
- `accent`: hex color (`#rgb` or `#rrggbb`)

Optional fields:
- `neutral`: `{ hue?: 0..360, chroma?: 0..0.04 }` (keep `chroma` subtle, typically `0.004–0.018`)
- `status`: `{ success?: hex, warn?: hex, danger?: hex, info?: hex }`
- `radius`: `'none' | 'sm' | 'md' | 'lg' | 'full' | 'cut-sm' | 'cut' | 'cut-lg' | 'cut-xl'` (default `'md'`; `cut*` applies 45° diagonal chamfers to upper-left & lower-right corners in 4 sizes from subtle to bold)
- `fonts`: `{ sans?: string, mono?: string }`
- `density`: `'comfortable' | 'compact'` (default `'comfortable'`)

## Workflow

1. **Draft a `BeThemeSpec`** matching the user's brand hex, mood, typography, and density.
   - Cool/technical UIs: `neutral.hue` around `220–260`, `chroma: 0.008–0.014`.
   - Warm/editorial UIs: `neutral.hue` around `55–85`, `chroma: 0.006–0.012`.
   - Pure monochrome neutrals: `chroma: 0`.
2. **Validate & compile** using `@brainendeavor/be-kit/theme`:
   ```ts
   import { THEME_PRESETS, validateThemeSpec, compileTheme, applyTheme } from '@brainendeavor/be-kit/theme';

   // Use a shipped preset directly (`cobalt`, `emerald`, `amber`, `violet`, `spectra`, `crimson`):
   applyTheme(THEME_PRESETS.spectra);

   // Or validate & compile a custom spec:
   const check = validateThemeSpec(spec);
   if (!check.valid) {
     throw new Error(check.errors.join('; '));
   }

   const compiled = compileTheme(check.spec);
   const failing = compiled.audit.filter((entry) => !entry.passed);
   // Inspect `failing` if any pair fails WCAG 2.2 AA
   ```
3. **Apply at runtime OR emit static CSS**:
   - **Runtime (SPA / theme switcher)**: `applyTheme(compiled)` (injects `<style data-be-theme-override>`).
   - **Static CSS (SSR / zero-FOUC)**: write `compiled.css` to a `.css` file imported *after* `@brainendeavor/be-kit/tokens.css`.
4. **Control mode & density**:
   - Runtime: `setThemeMode('system' | 'light' | 'dark')` and `setThemeDensity('comfortable' | 'compact')`.
   - Declarative: `<html data-theme="dark" data-density="compact">`.
5. **Fine-grained token overrides**:
   - Because `@brainendeavor/be-kit/tokens.css` uses `@layer be-tokens`, unlayered `:root { --be-*: ...; }` rules in consumer CSS override individual tokens cleanly without `!important`.
