export type BeRadiusPreset =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'
  | 'full'
  | 'cut-sm'
  | 'cut'
  | 'cut-lg'
  | 'cut-xl';
export type BeDensityMode = 'comfortable' | 'compact';

export interface BeThemeSpec {
  /** Human-readable theme name (e.g., "BrainEndeavor Default"). */
  name: string;
  /** Primary brand accent hex color (e.g., "#2563eb"). */
  accent: string;
  /** Optional neutral tint hue (0..360) and chroma (0..0.035) for cool/warm grays. */
  neutral?: {
    hue?: number;
    chroma?: number;
  };
  /** Optional status color hex overrides. */
  status?: {
    success?: string;
    warn?: string;
    danger?: string;
    info?: string;
  };
  /** Corner radius preset. Defaults to `'md'`. */
  radius?: BeRadiusPreset;
  /** Font family overrides. */
  fonts?: {
    sans?: string;
    mono?: string;
  };
  /** Default density mode. Defaults to `'comfortable'`. */
  density?: BeDensityMode;
}

export const DEFAULT_THEME_SPEC: BeThemeSpec = {
  name: 'BrainEndeavor Default',
  accent: '#2563eb',
  neutral: {
    hue: 255,
    chroma: 0.012,
  },
  status: {
    success: '#16a34a',
    warn: '#d97706',
    danger: '#dc2626',
    info: '#0284c7',
  },
  radius: 'md',
  fonts: {
    sans: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
  },
  density: 'comfortable',
};

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const VALID_RADII: readonly BeRadiusPreset[] = [
  'none',
  'sm',
  'md',
  'lg',
  'full',
  'cut-sm',
  'cut',
  'cut-lg',
  'cut-xl',
];
const VALID_DENSITIES: readonly BeDensityMode[] = ['comfortable', 'compact'];

export type ThemeValidationResult =
  | { valid: true; spec: BeThemeSpec }
  | { valid: false; errors: string[] };

/**
 * Validates an arbitrary JSON object (such as an AI-generated theme) against
 * `BeThemeSpec` and merges safe defaults for omitted optional fields.
 */
export function validateThemeSpec(input: unknown): ThemeValidationResult {
  const errors: string[] = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Theme spec must be a JSON object.'] };
  }

  const raw = input as Record<string, unknown>;

  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    errors.push('`name` must be a non-empty string.');
  }

  if (typeof raw.accent !== 'string' || !HEX_PATTERN.test(raw.accent.trim())) {
    errors.push('`accent` must be a valid hex color (e.g., "#2563eb").');
  }

  let neutralHue = DEFAULT_THEME_SPEC.neutral!.hue!;
  let neutralChroma = DEFAULT_THEME_SPEC.neutral!.chroma!;
  if (raw.neutral !== undefined) {
    if (!raw.neutral || typeof raw.neutral !== 'object' || Array.isArray(raw.neutral)) {
      errors.push('`neutral` must be an object with optional `hue` and `chroma`.');
    } else {
      const n = raw.neutral as Record<string, unknown>;
      if (n.hue !== undefined) {
        if (typeof n.hue !== 'number' || !Number.isFinite(n.hue) || n.hue < 0 || n.hue > 360) {
          errors.push('`neutral.hue` must be a number between 0 and 360.');
        } else {
          neutralHue = n.hue;
        }
      }
      if (n.chroma !== undefined) {
        if (
          typeof n.chroma !== 'number' ||
          !Number.isFinite(n.chroma) ||
          n.chroma < 0 ||
          n.chroma > 0.04
        ) {
          errors.push('`neutral.chroma` must be a number between 0 and 0.04.');
        } else {
          neutralChroma = n.chroma;
        }
      }
    }
  }

  const status = { ...DEFAULT_THEME_SPEC.status! };
  if (raw.status !== undefined) {
    if (!raw.status || typeof raw.status !== 'object' || Array.isArray(raw.status)) {
      errors.push('`status` must be an object of hex colors.');
    } else {
      const s = raw.status as Record<string, unknown>;
      for (const key of ['success', 'warn', 'danger', 'info'] as const) {
        if (s[key] !== undefined) {
          if (typeof s[key] !== 'string' || !HEX_PATTERN.test((s[key] as string).trim())) {
            errors.push(`\`status.${key}\` must be a valid hex color.`);
          } else {
            status[key] = (s[key] as string).trim();
          }
        }
      }
    }
  }

  let radius: BeRadiusPreset = DEFAULT_THEME_SPEC.radius!;
  if (raw.radius !== undefined) {
    if (typeof raw.radius !== 'string' || !VALID_RADII.includes(raw.radius as BeRadiusPreset)) {
      errors.push(`\`radius\` must be one of: ${VALID_RADII.join(', ')}.`);
    } else {
      radius = raw.radius as BeRadiusPreset;
    }
  }

  const fonts = { ...DEFAULT_THEME_SPEC.fonts! };
  if (raw.fonts !== undefined) {
    if (!raw.fonts || typeof raw.fonts !== 'object' || Array.isArray(raw.fonts)) {
      errors.push('`fonts` must be an object with optional `sans` and `mono` strings.');
    } else {
      const f = raw.fonts as Record<string, unknown>;
      if (f.sans !== undefined) {
        if (typeof f.sans !== 'string' || !f.sans.trim()) {
          errors.push('`fonts.sans` must be a non-empty string.');
        } else {
          fonts.sans = f.sans.trim();
        }
      }
      if (f.mono !== undefined) {
        if (typeof f.mono !== 'string' || !f.mono.trim()) {
          errors.push('`fonts.mono` must be a non-empty string.');
        } else {
          fonts.mono = f.mono.trim();
        }
      }
    }
  }

  let density: BeDensityMode = DEFAULT_THEME_SPEC.density!;
  if (raw.density !== undefined) {
    if (
      typeof raw.density !== 'string' ||
      !VALID_DENSITIES.includes(raw.density as BeDensityMode)
    ) {
      errors.push(`\`density\` must be one of: ${VALID_DENSITIES.join(', ')}.`);
    } else {
      density = raw.density as BeDensityMode;
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    spec: {
      name: (raw.name as string).trim(),
      accent: (raw.accent as string).trim(),
      neutral: { hue: neutralHue, chroma: neutralChroma },
      status,
      radius,
      fonts,
      density,
    },
  };
}

/** JSON Schema (Draft 2020-12) for LLM structured theme generation. */
export const THEME_JSON_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'BeThemeSpec',
  type: 'object',
  required: ['name', 'accent'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 1 },
    accent: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
    neutral: {
      type: 'object',
      additionalProperties: false,
      properties: {
        hue: { type: 'number', minimum: 0, maximum: 360 },
        chroma: { type: 'number', minimum: 0, maximum: 0.04 },
      },
    },
    status: {
      type: 'object',
      additionalProperties: false,
      properties: {
        success: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
        warn: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
        danger: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
        info: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
      },
    },
    radius: {
      type: 'string',
      enum: ['none', 'sm', 'md', 'lg', 'full', 'cut-sm', 'cut', 'cut-lg', 'cut-xl'],
    },
    fonts: {
      type: 'object',
      additionalProperties: false,
      properties: {
        sans: { type: 'string', minLength: 1 },
        mono: { type: 'string', minLength: 1 },
      },
    },
    density: { type: 'string', enum: ['comfortable', 'compact'] },
  },
} as const;

/** Returns a ready-to-paste system prompt for generating valid `be-kit` themes with an LLM. */
export function getThemePromptTemplate(userBrief = 'Create a crisp observability console theme'): string {
  return [
    'Generate a valid JSON theme for @brainendeavor/be-kit matching this JSON Schema.',
    'Return ONLY raw JSON (no markdown fences). The theme engine will automatically derive OKLCH 50-950 ramps, light/dark modes, 6 WCAG-checked chart colors, and enforce WCAG 2.2 AA contrast.',
    '',
    'JSON Schema:',
    JSON.stringify(THEME_JSON_SCHEMA, null, 2),
    '',
    `Brief: ${userBrief}`,
  ].join('\n');
}
