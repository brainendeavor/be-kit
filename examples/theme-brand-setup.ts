/**
 * Custom brand theming & WCAG 2.2 AA audit example for `@brainendeavor/be-kit`.
 *
 * Demonstrates:
 * 1. Validating an untrusted or AI-generated `BeThemeSpec` JSON object
 * 2. Compiling OKLCH ramps & inspecting the WCAG 2.2 AA contrast audit
 * 3. Applying at runtime (`applyTheme`) or exporting static zero-FOUC CSS (`compiled.css`)
 */
import '@brainendeavor/be-kit/tokens.css';
import {
  THEME_PRESETS,
  applyTheme,
  compileTheme,
  setThemeDensity,
  setThemeMode,
  validateThemeSpec,
} from '@brainendeavor/be-kit/theme';

export function setupBrandTheme(rawSpec: unknown = THEME_PRESETS.emerald) {
  const result = validateThemeSpec(rawSpec);
  if (!result.valid) {
    throw new Error(`Invalid BeThemeSpec: ${result.errors.join('; ')}`);
  }

  const compiled = compileTheme(result.spec);
  const failures = compiled.audit.filter((entry) => !entry.passed);
  if (failures.length > 0) {
    console.warn('Theme contrast audit warnings:', failures);
  }

  // Runtime application (injects `<style data-be-theme-override>`)
  applyTheme(compiled);
  setThemeMode('system');
  setThemeDensity(result.spec.density ?? 'comfortable');

  // For SSR / zero-FOUC builds, write `compiled.css` to a static `.css` file
  return compiled.css;
}
