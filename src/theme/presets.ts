import { DEFAULT_THEME_SPEC, type BeThemeSpec } from './schema.js';

export type BeThemePresetId =
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'spectra'
  | 'crimson'
  | 'ink';

/**
 * Built-in WCAG 2.2 AA theme presets shipped with `@brainendeavor/be-kit`.
 * Pass any preset to `applyTheme()` or `compileTheme()`.
 */
export const THEME_PRESETS: Record<BeThemePresetId, BeThemeSpec> = {
  cobalt: DEFAULT_THEME_SPEC,
  emerald: {
    ...DEFAULT_THEME_SPEC,
    name: 'Emerald Ops',
    accent: '#059669',
    neutral: { hue: 165, chroma: 0.01 },
    fontPreset: 'ibm-plex',
  },
  amber: {
    ...DEFAULT_THEME_SPEC,
    name: 'Amber Telemetry',
    accent: '#d97706',
    neutral: { hue: 55, chroma: 0.012 },
    fontPreset: 'atkinson',
  },
  violet: {
    ...DEFAULT_THEME_SPEC,
    name: 'Violet Console',
    accent: '#7c3aed',
    neutral: { hue: 280, chroma: 0.014 },
    fontPreset: 'red-hat',
  },
  spectra: {
    ...DEFAULT_THEME_SPEC,
    name: 'Spectra Cut',
    accent: '#0891b2',
    neutral: { hue: 225, chroma: 0.015 },
    radius: 'cut-lg',
    fontPreset: 'hud',
  },
  crimson: {
    ...DEFAULT_THEME_SPEC,
    name: 'Crimson Forge',
    accent: '#e11d48',
    neutral: { hue: 18, chroma: 0.008 },
    radius: 'sm',
    fontPreset: 'source',
  },
  ink: {
    ...DEFAULT_THEME_SPEC,
    name: 'Ink Minimal',
    accent: '#18181b',
    neutral: { hue: 240, chroma: 0.003 },
    radius: 'sm',
    fontPreset: 'geist',
  },
};

export const THEME_PRESET_IDS: readonly BeThemePresetId[] = Object.keys(
  THEME_PRESETS,
) as BeThemePresetId[];
