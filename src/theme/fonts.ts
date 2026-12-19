export type BeFontLicense = 'OFL-1.1' | 'MIT' | 'Apache-2.0';

export type BeFontFamilyId =
  | 'geist'
  | 'geist-mono'
  | 'ibm-plex-sans'
  | 'ibm-plex-mono'
  | 'atkinson-hyperlegible-next'
  | 'atkinson-hyperlegible-mono'
  | 'red-hat-text'
  | 'red-hat-mono'
  | 'space-grotesk'
  | 'fira-code'
  | 'source-sans-3'
  | 'source-code-pro'
  | 'inter'
  | 'jetbrains-mono'
  | 'intel-one-mono';

export type BeFontPresetId =
  | 'geist'
  | 'ibm-plex'
  | 'atkinson'
  | 'red-hat'
  | 'hud'
  | 'source'
  | 'inter'
  | 'mono'
  | 'system';

export interface BeFontFamilyMeta {
  id: BeFontFamilyId;
  /** CSS family name (e.g., "Geist", "IBM Plex Mono"). */
  name: string;
  category: 'sans' | 'mono';
  /** Complete CSS font-family stack with graceful OS fallbacks. */
  stack: string;
  license: BeFontLicense;
  licenseUrl: string;
  author: string;
  copyright: string;
  homepage: string;
  /** Self-hosted npm package name for offline/air-gapped bundling via Fontsource. */
  fontsourcePackage: string;
  /** Google Fonts CSS2 family parameter (for opt-in CDN loading). */
  googleFontsFamily: string;
}

export interface BeFontPreset {
  id: BeFontPresetId;
  label: string;
  description: string;
  sansFamily: BeFontFamilyId | null;
  monoFamily: BeFontFamilyId | null;
  sans: string;
  mono: string;
}

export const SYSTEM_SANS_FALLBACK =
  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const SYSTEM_MONO_FALLBACK =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

const OFL_1_1_URL = 'https://openfontlicense.org/open-font-license-official-text/';

/**
 * Registry of curated, freely licensed open-source typefaces supported by
 * `@brainendeavor/be-kit`, complete with attribution and self-hosting metadata.
 */
export const BE_FONT_FAMILIES: Record<BeFontFamilyId, BeFontFamilyMeta> = {
  geist: {
    id: 'geist',
    name: 'Geist',
    category: 'sans',
    stack: `Geist, "Geist Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Vercel',
    copyright: 'Copyright 2023 Vercel Inc.',
    homepage: 'https://vercel.com/font',
    fontsourcePackage: '@fontsource-variable/geist',
    googleFontsFamily: 'Geist:wght@400;500;600;700',
  },
  'geist-mono': {
    id: 'geist-mono',
    name: 'Geist Mono',
    category: 'mono',
    stack: `"Geist Mono", "Geist Mono Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Vercel',
    copyright: 'Copyright 2023 Vercel Inc.',
    homepage: 'https://vercel.com/font',
    fontsourcePackage: '@fontsource-variable/geist-mono',
    googleFontsFamily: 'Geist+Mono:wght@400;500;600;700',
  },
  'ibm-plex-sans': {
    id: 'ibm-plex-sans',
    name: 'IBM Plex Sans',
    category: 'sans',
    stack: `"IBM Plex Sans", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'IBM',
    copyright: 'Copyright © 2017 IBM Corp.',
    homepage: 'https://github.com/IBM/plex',
    fontsourcePackage: '@fontsource/ibm-plex-sans',
    googleFontsFamily: 'IBM+Plex+Sans:wght@400;500;600;700',
  },
  'ibm-plex-mono': {
    id: 'ibm-plex-mono',
    name: 'IBM Plex Mono',
    category: 'mono',
    stack: `"IBM Plex Mono", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'IBM',
    copyright: 'Copyright © 2017 IBM Corp.',
    homepage: 'https://github.com/IBM/plex',
    fontsourcePackage: '@fontsource/ibm-plex-mono',
    googleFontsFamily: 'IBM+Plex+Mono:wght@400;500;600;700',
  },
  'atkinson-hyperlegible-next': {
    id: 'atkinson-hyperlegible-next',
    name: 'Atkinson Hyperlegible Next',
    category: 'sans',
    stack: `"Atkinson Hyperlegible Next", "Atkinson Hyperlegible Next Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Braille Institute of America',
    copyright: 'Copyright 2024 The Atkinson Hyperlegible Next Project Authors (Braille Institute of America)',
    homepage: 'https://www.brailleinstitute.org/freefont/',
    fontsourcePackage: '@fontsource-variable/atkinson-hyperlegible-next',
    googleFontsFamily: 'Atkinson+Hyperlegible+Next:wght@400;500;600;700',
  },
  'atkinson-hyperlegible-mono': {
    id: 'atkinson-hyperlegible-mono',
    name: 'Atkinson Hyperlegible Mono',
    category: 'mono',
    stack: `"Atkinson Hyperlegible Mono", "Atkinson Hyperlegible Mono Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Braille Institute of America',
    copyright: 'Copyright 2024 The Atkinson Hyperlegible Mono Project Authors (Braille Institute of America)',
    homepage: 'https://www.brailleinstitute.org/freefont/',
    fontsourcePackage: '@fontsource-variable/atkinson-hyperlegible-mono',
    googleFontsFamily: 'Atkinson+Hyperlegible+Mono:wght@400;500;600;700',
  },
  'red-hat-text': {
    id: 'red-hat-text',
    name: 'Red Hat Text',
    category: 'sans',
    stack: `"Red Hat Text", "Red Hat Text Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Red Hat',
    copyright: 'Copyright 2019 The Red Hat Font Project Authors (Red Hat, Inc.)',
    homepage: 'https://github.com/RedHatOfficial/RedHatFont',
    fontsourcePackage: '@fontsource-variable/red-hat-text',
    googleFontsFamily: 'Red+Hat+Text:wght@400;500;600;700',
  },
  'red-hat-mono': {
    id: 'red-hat-mono',
    name: 'Red Hat Mono',
    category: 'mono',
    stack: `"Red Hat Mono", "Red Hat Mono Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Red Hat',
    copyright: 'Copyright 2020 The Red Hat Mono Project Authors (Red Hat, Inc.)',
    homepage: 'https://github.com/RedHatOfficial/RedHatFont',
    fontsourcePackage: '@fontsource-variable/red-hat-mono',
    googleFontsFamily: 'Red+Hat+Mono:wght@400;500;600;700',
  },
  'space-grotesk': {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    category: 'sans',
    stack: `"Space Grotesk", "Space Grotesk Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Florian Karsten',
    copyright: 'Copyright 2018 The Space Grotesk Project Authors (Florian Karsten)',
    homepage: 'https://github.com/floriankarsten/space-grotesk',
    fontsourcePackage: '@fontsource-variable/space-grotesk',
    googleFontsFamily: 'Space+Grotesk:wght@400;500;600;700',
  },
  'fira-code': {
    id: 'fira-code',
    name: 'Fira Code',
    category: 'mono',
    stack: `"Fira Code", "Fira Code Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Nikita Prokopov',
    copyright: 'Copyright (c) 2014–2024 The Fira Code Project Authors (Nikita Prokopov)',
    homepage: 'https://github.com/tonsky/FiraCode',
    fontsourcePackage: '@fontsource-variable/fira-code',
    googleFontsFamily: 'Fira+Code:wght@400;500;600;700',
  },
  'source-sans-3': {
    id: 'source-sans-3',
    name: 'Source Sans 3',
    category: 'sans',
    stack: `"Source Sans 3", "Source Sans 3 Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Adobe',
    copyright: 'Copyright 2010–2023 Adobe (Paul D. Hunt)',
    homepage: 'https://github.com/adobe-fonts/source-sans',
    fontsourcePackage: '@fontsource-variable/source-sans-3',
    googleFontsFamily: 'Source+Sans+3:wght@400;500;600;700',
  },
  'source-code-pro': {
    id: 'source-code-pro',
    name: 'Source Code Pro',
    category: 'mono',
    stack: `"Source Code Pro", "Source Code Pro Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Adobe',
    copyright: 'Copyright 2010–2023 Adobe (Paul D. Hunt)',
    homepage: 'https://github.com/adobe-fonts/source-code-pro',
    fontsourcePackage: '@fontsource-variable/source-code-pro',
    googleFontsFamily: 'Source+Code+Pro:wght@400;500;600;700',
  },
  inter: {
    id: 'inter',
    name: 'Inter',
    category: 'sans',
    stack: `Inter, "Inter Variable", ${SYSTEM_SANS_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Rasmus Andersson',
    copyright: 'Copyright 2020 The Inter Project Authors (Rasmus Andersson)',
    homepage: 'https://rsms.me/inter/',
    fontsourcePackage: '@fontsource-variable/inter',
    googleFontsFamily: 'Inter:wght@400;500;600;700',
  },
  'jetbrains-mono': {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    category: 'mono',
    stack: `"JetBrains Mono", "JetBrains Mono Variable", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'JetBrains',
    copyright: 'Copyright 2020 The JetBrains Mono Project Authors (JetBrains s.r.o.)',
    homepage: 'https://www.jetbrains.com/lp/mono/',
    fontsourcePackage: '@fontsource-variable/jetbrains-mono',
    googleFontsFamily: 'JetBrains+Mono:wght@400;500;600;700',
  },
  'intel-one-mono': {
    id: 'intel-one-mono',
    name: 'Intel One Mono',
    category: 'mono',
    stack: `"Intel One Mono", ${SYSTEM_MONO_FALLBACK}`,
    license: 'OFL-1.1',
    licenseUrl: OFL_1_1_URL,
    author: 'Intel',
    copyright: 'Copyright 2023 Intel Corporation',
    homepage: 'https://github.com/intel/intel-one-mono',
    fontsourcePackage: '@fontsource/intel-one-mono',
    googleFontsFamily: 'Intel+One+Mono:wght@400;500;600;700',
  },
};

export const DEFAULT_FONT_PRESET_ID: BeFontPresetId = 'geist';

/**
 * Decoupled, console-focused typography pairings. Pass any preset ID via
 * `BeThemeSpec.fontPreset` to combine freely with any color theme.
 */
export const FONT_PRESETS: Record<BeFontPresetId, BeFontPreset> = {
  geist: {
    id: 'geist',
    label: 'Geist Console',
    description: 'Crisp Swiss-geometric developer console pairing (Geist + Geist Mono).',
    sansFamily: 'geist',
    monoFamily: 'geist-mono',
    sans: BE_FONT_FAMILIES.geist.stack,
    mono: BE_FONT_FAMILIES['geist-mono'].stack,
  },
  'ibm-plex': {
    id: 'ibm-plex',
    label: 'IBM Plex Ops',
    description: 'Engineered technical clarity for SRE and operations (IBM Plex Sans + Mono).',
    sansFamily: 'ibm-plex-sans',
    monoFamily: 'ibm-plex-mono',
    sans: BE_FONT_FAMILIES['ibm-plex-sans'].stack,
    mono: BE_FONT_FAMILIES['ibm-plex-mono'].stack,
  },
  atkinson: {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    description: 'Maximum glyph distinction with native slashed zero (Atkinson Hyperlegible Next + Mono).',
    sansFamily: 'atkinson-hyperlegible-next',
    monoFamily: 'atkinson-hyperlegible-mono',
    sans: BE_FONT_FAMILIES['atkinson-hyperlegible-next'].stack,
    mono: BE_FONT_FAMILIES['atkinson-hyperlegible-mono'].stack,
  },
  'red-hat': {
    id: 'red-hat',
    label: 'Red Hat Console',
    description: 'Open, spacious enterprise console pairing with native slashed zero (Red Hat Text + Mono).',
    sansFamily: 'red-hat-text',
    monoFamily: 'red-hat-mono',
    sans: BE_FONT_FAMILIES['red-hat-text'].stack,
    mono: BE_FONT_FAMILIES['red-hat-mono'].stack,
  },
  hud: {
    id: 'hud',
    label: 'Technical HUD',
    description: 'Subtle angular character paired with crisp code glyphs (Space Grotesk + Fira Code).',
    sansFamily: 'space-grotesk',
    monoFamily: 'fira-code',
    sans: BE_FONT_FAMILIES['space-grotesk'].stack,
    mono: BE_FONT_FAMILIES['fira-code'].stack,
  },
  source: {
    id: 'source',
    label: 'Source Forge',
    description: 'Calm, rock-solid Adobe developer pairing (Source Sans 3 + Source Code Pro).',
    sansFamily: 'source-sans-3',
    monoFamily: 'source-code-pro',
    sans: BE_FONT_FAMILIES['source-sans-3'].stack,
    mono: BE_FONT_FAMILIES['source-code-pro'].stack,
  },
  inter: {
    id: 'inter',
    label: 'Inter & JetBrains',
    description: 'High x-height neutral UI paired with JetBrains IDE monospace (Inter + JetBrains Mono).',
    sansFamily: 'inter',
    monoFamily: 'jetbrains-mono',
    sans: BE_FONT_FAMILIES.inter.stack,
    mono: BE_FONT_FAMILIES['jetbrains-mono'].stack,
  },
  mono: {
    id: 'mono',
    label: 'Pure Terminal (Intel One)',
    description: 'Full-monospace console aesthetic powered by Intel One Mono.',
    sansFamily: 'intel-one-mono',
    monoFamily: 'intel-one-mono',
    sans: BE_FONT_FAMILIES['intel-one-mono'].stack,
    mono: BE_FONT_FAMILIES['intel-one-mono'].stack,
  },
  system: {
    id: 'system',
    label: 'OS Native (System)',
    description: 'Zero-webfont system UI and monospace stacks.',
    sansFamily: null,
    monoFamily: null,
    sans: SYSTEM_SANS_FALLBACK,
    mono: SYSTEM_MONO_FALLBACK,
  },
};

export const FONT_PRESET_IDS: readonly BeFontPresetId[] = Object.keys(
  FONT_PRESETS,
) as BeFontPresetId[];

export interface FontSpecInput {
  fontPreset?: BeFontPresetId;
  fonts?: {
    sans?: string;
    mono?: string;
  };
}

/**
 * Resolves effective `--be-font-sans` and `--be-font-mono` stacks with precedence:
 * explicit `fonts.sans`/`fonts.mono` > `fontPreset` > `FONT_PRESETS.geist`.
 */
export function resolveThemeFonts(input?: FontSpecInput): { sans: string; mono: string } {
  const preset = FONT_PRESETS[input?.fontPreset ?? DEFAULT_FONT_PRESET_ID] ?? FONT_PRESETS[DEFAULT_FONT_PRESET_ID];
  return {
    sans: input?.fonts?.sans?.trim() || preset.sans,
    mono: input?.fonts?.mono?.trim() || preset.mono,
  };
}

function matchRegisteredFamilies(stack: string): BeFontFamilyMeta[] {
  const parts = stack
    .toLowerCase()
    .split(',')
    .map((p) => p.trim().replace(/^["']|["']$/g, ''));
  const matches: BeFontFamilyMeta[] = [];
  for (const meta of Object.values(BE_FONT_FAMILIES)) {
    const token = meta.name.toLowerCase();
    if (parts.includes(token) || parts.includes(`${token} variable`)) {
      matches.push(meta);
    }
  }
  return matches;
}

/**
 * Returns deduplicated license & copyright attributions for all registered
 * open-source fonts referenced by a `BeThemeSpec` or `BeFontPresetId`.
 */
export function getThemeFontAttributions(
  input?: BeFontPresetId | FontSpecInput,
): BeFontFamilyMeta[] {
  const spec: FontSpecInput =
    typeof input === 'string' ? { fontPreset: input } : (input ?? {});
  const resolved = resolveThemeFonts(spec);
  const seen = new Map<BeFontFamilyId, BeFontFamilyMeta>();

  for (const meta of [...matchRegisteredFamilies(resolved.sans), ...matchRegisteredFamilies(resolved.mono)]) {
    if (!seen.has(meta.id)) {
      seen.set(meta.id, meta);
    }
  }

  return [...seen.values()];
}

/**
 * Opt-in helper returning a Google Fonts CSS2 stylesheet URL for the registered
 * fonts in a `BeThemeSpec` or `BeFontPresetId`. Returns `null` if no registered
 * webfonts are referenced (e.g., `fontPreset: 'system'`).
 */
export function getThemeFontStylesheetUrl(
  input?: BeFontPresetId | FontSpecInput,
): string | null {
  const families = getThemeFontAttributions(input);
  if (families.length === 0) return null;
  const query = families.map((f) => `family=${f.googleFontsFamily}`).join('&');
  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

const FONT_LINK_ATTR = 'data-be-theme-fonts';

/**
 * Opt-in runtime helper that loads the Google Fonts stylesheet for a theme or
 * font preset by managing a single `<link rel="stylesheet" data-be-theme-fonts>`
 * element. Never invoked automatically by `applyTheme()` so `@brainendeavor/be-kit`
 * remains offline-safe and zero-network by default.
 *
 * For air-gapped or privacy-strict apps, import the corresponding `@fontsource`
 * packages listed in `BE_FONT_FAMILIES[id].fontsourcePackage` instead.
 */
export function loadThemeFonts(
  input?: BeFontPresetId | FontSpecInput,
  doc: Document = document,
): string | null {
  const url = getThemeFontStylesheetUrl(input);
  const existing = doc.head.querySelector<HTMLLinkElement>(`link[${FONT_LINK_ATTR}]`);

  if (!url) {
    existing?.remove();
    return null;
  }

  if (existing) {
    if (existing.href !== url) {
      existing.href = url;
    }
    return url;
  }

  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  link.setAttribute(FONT_LINK_ATTR, '');
  doc.head.append(link);
  return url;
}
