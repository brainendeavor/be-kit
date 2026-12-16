import { compileTheme, type CompiledTheme } from './generator.js';
import type { BeDensityMode, BeThemeSpec } from './schema.js';

export type BeThemeMode = 'system' | 'light' | 'dark';

const STYLE_ATTR = 'data-be-theme-override';

/**
 * Compiles and applies a `BeThemeSpec` (or pre-compiled `CompiledTheme`) to the
 * document by updating a managed `<style data-be-theme-override>` tag.
 */
export function applyTheme(
  input: Partial<BeThemeSpec> | CompiledTheme,
  doc: Document = document,
): CompiledTheme {
  const compiled: CompiledTheme =
    'audit' in input && 'css' in input ? input : compileTheme(input);

  let styleEl = doc.head.querySelector<HTMLStyleElement>(`style[${STYLE_ATTR}]`);
  if (!styleEl) {
    styleEl = doc.createElement('style');
    styleEl.setAttribute(STYLE_ATTR, '');
    doc.head.append(styleEl);
  }
  styleEl.textContent = compiled.css;

  if (compiled.spec.density) {
    setThemeDensity(compiled.spec.density, doc.documentElement);
  }

  return compiled;
}

/** Removes any runtime-applied theme override style element. */
export function resetTheme(doc: Document = document): void {
  doc.head.querySelector(`style[${STYLE_ATTR}]`)?.remove();
}

/** Sets light, dark, or system-automatic theme mode via `data-theme`. */
export function setThemeMode(
  mode: BeThemeMode,
  target: HTMLElement = document.documentElement,
): void {
  if (mode === 'system') {
    target.removeAttribute('data-theme');
  } else {
    target.setAttribute('data-theme', mode);
  }
}

/** Sets UI density mode (`comfortable` or `compact`) via `data-density`. */
export function setThemeDensity(
  density: BeDensityMode,
  target: HTMLElement = document.documentElement,
): void {
  target.setAttribute('data-density', density);
}
