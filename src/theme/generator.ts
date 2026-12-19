import { resolveThemeFonts } from './fonts.js';
import {
  clampOklchToSrgb,
  contrastRatio,
  ensureContrast,
  formatOklch,
  hexToOklch,
  normalizeHue,
  type OklchColor,
} from './oklch.js';
import {
  DEFAULT_THEME_SPEC,
  validateThemeSpec,
  type BeRadiusPreset,
  type BeThemeSpec,
} from './schema.js';

export const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type RampStep = (typeof RAMP_STEPS)[number];

const RAMP_LIGHTNESS: Record<RampStep, number> = {
  50: 0.975,
  100: 0.945,
  200: 0.885,
  300: 0.8,
  400: 0.695,
  500: 0.59,
  600: 0.495,
  700: 0.41,
  800: 0.33,
  900: 0.255,
  950: 0.175,
};

const RAMP_CHROMA_SCALE: Record<RampStep, number> = {
  50: 0.14,
  100: 0.26,
  200: 0.48,
  300: 0.72,
  400: 0.92,
  500: 1.0,
  600: 0.96,
  700: 0.86,
  800: 0.72,
  900: 0.56,
  950: 0.42,
};

interface RadiusPresetTokens {
  subtle: string;
  sm: string;
  md: string;
  lg: string;
  full: string;
  badge: string;
  cornerShape: 'round' | 'bevel';
  clipSm: string;
  clipMd: string;
  clipLg: string;
  clipBadge: string;
  cutSm: string;
  cutMd: string;
  cutLg: string;
  cutBadge: string;
  cutStroke: string;
}

const cutPolygon = (size: string): string =>
  `polygon(${size} 0, 100% 0, 100% calc(100% - ${size}), calc(100% - ${size}) 100%, 0 100%, 0 ${size})`;

const ROUND_CUT_DEFAULTS = {
  cornerShape: 'round' as const,
  clipSm: 'none',
  clipMd: 'none',
  clipLg: 'none',
  clipBadge: 'none',
  cutSm: '0px',
  cutMd: '0px',
  cutLg: '0px',
  cutBadge: '0px',
  cutStroke: '0px',
};

const makeCutPreset = (sm: string, md: string, lg: string, badge: string): RadiusPresetTokens => ({
  subtle: '0rem',
  sm: `${sm} 0`,
  md: `${md} 0`,
  lg: `${lg} 0`,
  full: '9999px',
  badge: `${badge} 0`,
  cornerShape: 'bevel',
  clipSm: cutPolygon(sm),
  clipMd: cutPolygon(md),
  clipLg: cutPolygon(lg),
  clipBadge: cutPolygon(badge),
  cutSm: sm,
  cutMd: md,
  cutLg: lg,
  cutBadge: badge,
  cutStroke: '1.5px',
});

const RADIUS_PRESETS: Record<BeRadiusPreset, RadiusPresetTokens> = {
  none: {
    subtle: '0rem',
    sm: '0rem',
    md: '0rem',
    lg: '0rem',
    full: '0rem',
    badge: '0rem',
    ...ROUND_CUT_DEFAULTS,
  },
  sm: {
    subtle: '0.1875rem',
    sm: '0.1875rem',
    md: '0.25rem',
    lg: '0.375rem',
    full: '9999px',
    badge: '9999px',
    ...ROUND_CUT_DEFAULTS,
  },
  md: {
    subtle: '0.25rem',
    sm: '0.25rem',
    md: '0.5rem',
    lg: '0.75rem',
    full: '9999px',
    badge: '9999px',
    ...ROUND_CUT_DEFAULTS,
  },
  lg: {
    subtle: '0.25rem',
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    full: '9999px',
    badge: '9999px',
    ...ROUND_CUT_DEFAULTS,
  },
  full: {
    subtle: '0.25rem',
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
    full: '9999px',
    badge: '9999px',
    ...ROUND_CUT_DEFAULTS,
  },
  'cut-sm': makeCutPreset('0.3125rem', '0.5rem', '0.75rem', '0.25rem'),
  cut: makeCutPreset('0.5rem', '0.875rem', '1.25rem', '0.375rem'),
  'cut-lg': makeCutPreset('0.625rem', '1.125rem', '1.75rem', '0.4375rem'),
  'cut-xl': makeCutPreset('0.75rem', '1.5rem', '2.25rem', '0.5rem'),
};

export interface ContrastAuditEntry {
  mode: 'light' | 'dark';
  pair: string;
  kind: 'text' | 'non-text';
  ratio: number;
  required: number;
  passed: boolean;
}

export interface CompiledTheme {
  spec: BeThemeSpec;
  ramps: {
    accent: Record<RampStep, OklchColor>;
    neutral: Record<RampStep, OklchColor>;
  };
  light: Record<string, string>;
  dark: Record<string, string>;
  shared: Record<string, string>;
  css: string;
  audit: ContrastAuditEntry[];
  passed: boolean;
}

/** Generates a gamut-clamped 50–950 OKLCH scale from a seed color. */
export function generateOklchRamp(seed: OklchColor): Record<RampStep, OklchColor> {
  const result = {} as Record<RampStep, OklchColor>;
  const baseChroma = Math.max(0, seed.c);
  const hue = normalizeHue(seed.h);

  for (const step of RAMP_STEPS) {
    result[step] = clampOklchToSrgb({
      l: RAMP_LIGHTNESS[step],
      c: baseChroma * RAMP_CHROMA_SCALE[step],
      h: hue,
    });
  }

  return result;
}

/**
 * Generates a 6-color qualitative chart palette (`--be-chart-1..6`) evenly spaced
 * around the OKLCH hue wheel from the accent hue, guaranteed >= 3:1 contrast
 * against both light and dark surfaces.
 */
export function generateChartPalette(
  accentSeed: OklchColor,
  lightSurface: OklchColor,
  darkSurface: OklchColor,
): { light: OklchColor[]; dark: OklchColor[] } {
  const hueOffsets = [0, 145, 45, 290, 195, 345];
  const baseChroma = Math.max(0.12, Math.min(0.18, accentSeed.c || 0.15));

  const light: OklchColor[] = [];
  const dark: OklchColor[] = [];

  for (const offset of hueOffsets) {
    const h = normalizeHue(accentSeed.h + offset);
    light.push(ensureContrast({ l: 0.54, c: baseChroma, h }, lightSurface, 3.1, 'darker'));
    dark.push(ensureContrast({ l: 0.72, c: baseChroma, h }, darkSurface, 3.1, 'lighter'));
  }

  return { light, dark };
}

interface ModeColorSet {
  surfaceBg: OklchColor;
  surfaceRaised: OklchColor;
  surfaceSunken: OklchColor;
  surfaceHover: OklchColor;
  textPrimary: OklchColor;
  textSecondary: OklchColor;
  textMuted: OklchColor;
  borderSubtle: OklchColor;
  borderStrong: OklchColor;
  accentPrimary: OklchColor;
  accentHover: OklchColor;
  accentSubtle: OklchColor;
  accentText: OklchColor;
  accentOnSolid: OklchColor;
  focusRing: OklchColor;
  statusSuccess: OklchColor;
  statusSuccessBg: OklchColor;
  statusWarn: OklchColor;
  statusWarnBg: OklchColor;
  statusDanger: OklchColor;
  statusDangerBg: OklchColor;
  statusInfo: OklchColor;
  statusInfoBg: OklchColor;
  statusNeutral: OklchColor;
  statusNeutralBg: OklchColor;
  charts: OklchColor[];
}

function buildAuditEntries(mode: 'light' | 'dark', c: ModeColorSet): ContrastAuditEntry[] {
  const checks: Array<{ pair: string; fg: OklchColor; bg: OklchColor; kind: 'text' | 'non-text'; min: number }> = [
    { pair: 'text-primary / surface-bg', fg: c.textPrimary, bg: c.surfaceBg, kind: 'text', min: 4.5 },
    { pair: 'text-secondary / surface-bg', fg: c.textSecondary, bg: c.surfaceBg, kind: 'text', min: 4.5 },
    { pair: 'text-muted / surface-bg', fg: c.textMuted, bg: c.surfaceBg, kind: 'text', min: 4.5 },
    { pair: 'text-primary / surface-raised', fg: c.textPrimary, bg: c.surfaceRaised, kind: 'text', min: 4.5 },
    { pair: 'accent-text / surface-bg', fg: c.accentText, bg: c.surfaceBg, kind: 'text', min: 4.5 },
    { pair: 'accent-on-solid / accent-primary', fg: c.accentOnSolid, bg: c.accentPrimary, kind: 'text', min: 4.5 },
    { pair: 'status-success / status-success-bg', fg: c.statusSuccess, bg: c.statusSuccessBg, kind: 'text', min: 4.5 },
    { pair: 'status-warn / status-warn-bg', fg: c.statusWarn, bg: c.statusWarnBg, kind: 'text', min: 4.5 },
    { pair: 'status-danger / status-danger-bg', fg: c.statusDanger, bg: c.statusDangerBg, kind: 'text', min: 4.5 },
    { pair: 'status-info / status-info-bg', fg: c.statusInfo, bg: c.statusInfoBg, kind: 'text', min: 4.5 },
    { pair: 'status-neutral / status-neutral-bg', fg: c.statusNeutral, bg: c.statusNeutralBg, kind: 'text', min: 4.5 },
    { pair: 'border-strong / surface-bg', fg: c.borderStrong, bg: c.surfaceBg, kind: 'non-text', min: 3.0 },
    { pair: 'focus-ring / surface-bg', fg: c.focusRing, bg: c.surfaceBg, kind: 'non-text', min: 3.0 },
  ];

  c.charts.forEach((chartColor, idx) => {
    checks.push({
      pair: `chart-${idx + 1} / surface-bg`,
      fg: chartColor,
      bg: c.surfaceBg,
      kind: 'non-text',
      min: 3.0,
    });
  });

  return checks.map((item) => {
    const ratio = Number(contrastRatio(item.fg, item.bg).toFixed(2));
    return {
      mode,
      pair: item.pair,
      kind: item.kind,
      ratio,
      required: item.min,
      passed: ratio >= item.min,
    };
  });
}

function serializeModeTokens(c: ModeColorSet): Record<string, string> {
  const tokens: Record<string, string> = {
    '--be-surface-bg': formatOklch(c.surfaceBg),
    '--be-surface-raised': formatOklch(c.surfaceRaised),
    '--be-surface-sunken': formatOklch(c.surfaceSunken),
    '--be-surface-hover': formatOklch(c.surfaceHover),
    '--be-text-primary': formatOklch(c.textPrimary),
    '--be-text-secondary': formatOklch(c.textSecondary),
    '--be-text-muted': formatOklch(c.textMuted),
    '--be-border-subtle': formatOklch(c.borderSubtle),
    '--be-border-strong': formatOklch(c.borderStrong),
    '--be-accent-primary': formatOklch(c.accentPrimary),
    '--be-accent-hover': formatOklch(c.accentHover),
    '--be-accent-subtle': formatOklch(c.accentSubtle),
    '--be-accent-text': formatOklch(c.accentText),
    '--be-accent-on-solid': formatOklch(c.accentOnSolid),
    '--be-focus-ring': formatOklch(c.focusRing),
    '--be-status-success': formatOklch(c.statusSuccess),
    '--be-status-success-bg': formatOklch(c.statusSuccessBg),
    '--be-status-warn': formatOklch(c.statusWarn),
    '--be-status-warn-bg': formatOklch(c.statusWarnBg),
    '--be-status-danger': formatOklch(c.statusDanger),
    '--be-status-danger-bg': formatOklch(c.statusDangerBg),
    '--be-status-info': formatOklch(c.statusInfo),
    '--be-status-info-bg': formatOklch(c.statusInfoBg),
    '--be-status-neutral': formatOklch(c.statusNeutral),
    '--be-status-neutral-bg': formatOklch(c.statusNeutralBg),
  };

  c.charts.forEach((col, i) => {
    tokens[`--be-chart-${i + 1}`] = formatOklch(col);
  });

  return tokens;
}

/**
 * Compiles a `BeThemeSpec` into accessible light/dark semantic tokens,
 * 50–950 OKLCH ramps, a WCAG 2.2 AA contrast audit, and ready-to-use CSS
 * powered by `light-dark()`.
 */
export function compileTheme(input: Partial<BeThemeSpec> = DEFAULT_THEME_SPEC): CompiledTheme {
  const mergedInput: Partial<BeThemeSpec> = {
    ...DEFAULT_THEME_SPEC,
    ...input,
    neutral: { ...DEFAULT_THEME_SPEC.neutral, ...input.neutral },
    status: { ...DEFAULT_THEME_SPEC.status, ...input.status },
    ...(input.fonts ? { fonts: { ...input.fonts } } : {}),
  };

  const validation = validateThemeSpec(mergedInput);
  if (!validation.valid) {
    throw new Error(`Invalid BeThemeSpec:\n- ${validation.errors.join('\n- ')}`);
  }

  const spec = validation.spec;
  const accentSeed = hexToOklch(spec.accent);
  const neutralSeed: OklchColor = {
    l: 0.55,
    c: spec.neutral?.chroma ?? 0.012,
    h: spec.neutral?.hue ?? accentSeed.h,
  };

  const accentRamp = generateOklchRamp(accentSeed);
  const neutralRamp = generateOklchRamp(neutralSeed);

  const successSeed = hexToOklch(spec.status!.success!);
  const warnSeed = hexToOklch(spec.status!.warn!);
  const dangerSeed = hexToOklch(spec.status!.danger!);
  const infoSeed = hexToOklch(spec.status!.info!);

  // Light mode surfaces
  const lightBg: OklchColor = clampOklchToSrgb({ l: 0.992, c: neutralSeed.c * 0.25, h: neutralSeed.h });
  const lightRaised: OklchColor = { l: 1, c: 0, h: neutralSeed.h };
  const lightSunken: OklchColor = neutralRamp[100];
  const lightHover: OklchColor = neutralRamp[100];

  // Dark mode surfaces
  const darkBg: OklchColor = clampOklchToSrgb({ l: 0.16, c: neutralSeed.c * 0.9, h: neutralSeed.h });
  const darkRaised: OklchColor = clampOklchToSrgb({ l: 0.21, c: neutralSeed.c * 0.95, h: neutralSeed.h });
  const darkSunken: OklchColor = clampOklchToSrgb({ l: 0.125, c: neutralSeed.c * 0.8, h: neutralSeed.h });
  const darkHover: OklchColor = clampOklchToSrgb({ l: 0.255, c: neutralSeed.c, h: neutralSeed.h });

  const charts = generateChartPalette(accentSeed, lightBg, darkBg);

  const white: OklchColor = { l: 1, c: 0, h: 0 };
  const nearBlack: OklchColor = { l: 0.14, c: 0, h: 0 };

  const pickOnSolid = (solidBg: OklchColor): OklchColor =>
    contrastRatio(white, solidBg) >= contrastRatio(nearBlack, solidBg)
      ? ensureContrast(white, solidBg, 4.5, 'lighter')
      : ensureContrast(nearBlack, solidBg, 4.5, 'darker');

  const lightAccentPrimary = ensureContrast(accentRamp[600], lightBg, 3.2, 'darker');
  const darkAccentPrimary = ensureContrast(accentRamp[400], darkBg, 3.5, 'lighter');

  // Tinted status backgrounds (light & dark)
  const lightSuccessBg = clampOklchToSrgb({ l: 0.955, c: Math.min(0.05, successSeed.c * 0.35), h: successSeed.h });
  const lightWarnBg = clampOklchToSrgb({ l: 0.96, c: Math.min(0.055, warnSeed.c * 0.35), h: warnSeed.h });
  const lightDangerBg = clampOklchToSrgb({ l: 0.955, c: Math.min(0.05, dangerSeed.c * 0.35), h: dangerSeed.h });
  const lightInfoBg = clampOklchToSrgb({ l: 0.955, c: Math.min(0.05, infoSeed.c * 0.35), h: infoSeed.h });
  const lightNeutralBg = neutralRamp[100];

  const darkSuccessBg = clampOklchToSrgb({ l: 0.24, c: Math.min(0.06, successSeed.c * 0.4), h: successSeed.h });
  const darkWarnBg = clampOklchToSrgb({ l: 0.245, c: Math.min(0.065, warnSeed.c * 0.4), h: warnSeed.h });
  const darkDangerBg = clampOklchToSrgb({ l: 0.24, c: Math.min(0.065, dangerSeed.c * 0.4), h: dangerSeed.h });
  const darkInfoBg = clampOklchToSrgb({ l: 0.24, c: Math.min(0.06, infoSeed.c * 0.4), h: infoSeed.h });
  const darkNeutralBg = clampOklchToSrgb({ l: 0.26, c: neutralSeed.c, h: neutralSeed.h });

  const lightColors: ModeColorSet = {
    surfaceBg: lightBg,
    surfaceRaised: lightRaised,
    surfaceSunken: lightSunken,
    surfaceHover: lightHover,
    textPrimary: ensureContrast(neutralRamp[950], lightBg, 10, 'darker'),
    textSecondary: ensureContrast(neutralRamp[700], lightBg, 5.5, 'darker'),
    textMuted: ensureContrast(neutralRamp[600], lightBg, 4.6, 'darker'),
    borderSubtle: neutralRamp[200],
    borderStrong: ensureContrast(neutralRamp[400], lightBg, 3.1, 'darker'),
    accentPrimary: lightAccentPrimary,
    accentHover: ensureContrast(accentRamp[700], lightBg, 4.5, 'darker'),
    accentSubtle: accentRamp[100],
    accentText: ensureContrast(accentRamp[600], lightBg, 4.6, 'darker'),
    accentOnSolid: pickOnSolid(lightAccentPrimary),
    focusRing: ensureContrast(accentRamp[500], lightBg, 3.2, 'darker'),
    statusSuccess: ensureContrast(successSeed, lightSuccessBg, 4.6, 'darker'),
    statusSuccessBg: lightSuccessBg,
    statusWarn: ensureContrast(warnSeed, lightWarnBg, 4.6, 'darker'),
    statusWarnBg: lightWarnBg,
    statusDanger: ensureContrast(dangerSeed, lightDangerBg, 4.6, 'darker'),
    statusDangerBg: lightDangerBg,
    statusInfo: ensureContrast(infoSeed, lightInfoBg, 4.6, 'darker'),
    statusInfoBg: lightInfoBg,
    statusNeutral: ensureContrast(neutralRamp[600], lightNeutralBg, 4.6, 'darker'),
    statusNeutralBg: lightNeutralBg,
    charts: charts.light,
  };

  const darkColors: ModeColorSet = {
    surfaceBg: darkBg,
    surfaceRaised: darkRaised,
    surfaceSunken: darkSunken,
    surfaceHover: darkHover,
    textPrimary: ensureContrast(neutralRamp[50], darkBg, 10, 'lighter'),
    textSecondary: ensureContrast(neutralRamp[300], darkBg, 5.5, 'lighter'),
    textMuted: ensureContrast(neutralRamp[400], darkBg, 4.6, 'lighter'),
    borderSubtle: clampOklchToSrgb({ l: 0.29, c: neutralSeed.c, h: neutralSeed.h }),
    borderStrong: ensureContrast(neutralRamp[500], darkBg, 3.1, 'lighter'),
    accentPrimary: darkAccentPrimary,
    accentHover: ensureContrast(accentRamp[300], darkBg, 4.5, 'lighter'),
    accentSubtle: clampOklchToSrgb({ l: 0.26, c: Math.min(0.08, accentSeed.c * 0.45), h: accentSeed.h }),
    accentText: ensureContrast(accentRamp[300], darkBg, 4.6, 'lighter'),
    accentOnSolid: pickOnSolid(darkAccentPrimary),
    focusRing: ensureContrast(accentRamp[400], darkBg, 3.5, 'lighter'),
    statusSuccess: ensureContrast(successSeed, darkSuccessBg, 4.6, 'lighter'),
    statusSuccessBg: darkSuccessBg,
    statusWarn: ensureContrast(warnSeed, darkWarnBg, 4.6, 'lighter'),
    statusWarnBg: darkWarnBg,
    statusDanger: ensureContrast(dangerSeed, darkDangerBg, 4.6, 'lighter'),
    statusDangerBg: darkDangerBg,
    statusInfo: ensureContrast(infoSeed, darkInfoBg, 4.6, 'lighter'),
    statusInfoBg: darkInfoBg,
    statusNeutral: ensureContrast(neutralRamp[300], darkNeutralBg, 4.6, 'lighter'),
    statusNeutralBg: darkNeutralBg,
    charts: charts.dark,
  };

  const light = serializeModeTokens(lightColors);
  const dark = serializeModeTokens(darkColors);

  const radii = RADIUS_PRESETS[spec.radius ?? 'md'];
  const resolvedFonts = resolveThemeFonts(spec);
  const shared: Record<string, string> = {
    '--be-font-sans': resolvedFonts.sans,
    '--be-font-mono': resolvedFonts.mono,
    '--be-radius-subtle': radii.subtle,
    '--be-radius-sm': radii.sm,
    '--be-radius-md': radii.md,
    '--be-radius-lg': radii.lg,
    '--be-radius-full': radii.full,
    '--be-radius-badge': radii.badge,
    '--be-corner-shape': radii.cornerShape,
    '--be-clip-sm': radii.clipSm,
    '--be-clip-md': radii.clipMd,
    '--be-clip-lg': radii.clipLg,
    '--be-clip-badge': radii.clipBadge,
    '--be-cut-sm': radii.cutSm,
    '--be-cut-md': radii.cutMd,
    '--be-cut-lg': radii.cutLg,
    '--be-cut-badge': radii.cutBadge,
    '--be-cut-stroke': radii.cutStroke,
  };

  for (const step of RAMP_STEPS) {
    shared[`--be-accent-${step}`] = formatOklch(accentRamp[step]);
    shared[`--be-neutral-${step}`] = formatOklch(neutralRamp[step]);
  }

  const lines: string[] = [
    `/* Generated by @brainendeavor/be-kit theme engine: ${spec.name} */`,
    '@layer be-tokens {',
    '  :root {',
    '    color-scheme: light dark;',
  ];

  for (const [key, val] of Object.entries(shared)) {
    lines.push(`    ${key}: ${val};`);
  }
  for (const key of Object.keys(light)) {
    lines.push(`    ${key}: light-dark(${light[key]}, ${dark[key]});`);
  }

  lines.push(
    '  }',
    "  :root[data-theme='light'],",
    "  [data-theme='light'] {",
    '    color-scheme: light;',
    '  }',
    "  :root[data-theme='dark'],",
    "  [data-theme='dark'] {",
    '    color-scheme: dark;',
    '  }',
    '}',
  );

  const audit = [
    ...buildAuditEntries('light', lightColors),
    ...buildAuditEntries('dark', darkColors),
  ];

  return {
    spec,
    ramps: { accent: accentRamp, neutral: neutralRamp },
    light,
    dark,
    shared,
    css: lines.join('\n'),
    audit,
    passed: audit.every((entry) => entry.passed),
  };
}
