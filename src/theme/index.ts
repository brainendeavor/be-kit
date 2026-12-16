export {
  clampOklchToSrgb,
  contrastRatio,
  ensureContrast,
  formatOklch,
  hexToOklch,
  isInSrgbGamut,
  linearSrgbToOklch,
  normalizeHue,
  oklchToHex,
  oklchToLinearSrgb,
  oklchToSrgb,
  relativeLuminance,
} from './oklch.js';
export type { OklchColor, RgbColor } from './oklch.js';

export {
  DEFAULT_THEME_SPEC,
  THEME_JSON_SCHEMA,
  getThemePromptTemplate,
  validateThemeSpec,
} from './schema.js';
export type {
  BeDensityMode,
  BeRadiusPreset,
  BeThemeSpec,
  ThemeValidationResult,
} from './schema.js';

export { THEME_PRESETS, THEME_PRESET_IDS } from './presets.js';
export type { BeThemePresetId } from './presets.js';

export {
  RAMP_STEPS,
  compileTheme,
  generateChartPalette,
  generateOklchRamp,
} from './generator.js';
export type { CompiledTheme, ContrastAuditEntry, RampStep } from './generator.js';

export {
  applyTheme,
  resetTheme,
  setThemeDensity,
  setThemeMode,
} from './apply.js';
export type { BeThemeMode } from './apply.js';
