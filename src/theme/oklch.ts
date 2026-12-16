/**
 * Pure TypeScript OKLCH <-> sRGB math, sRGB gamut clamping, and WCAG 2.1/2.2
 * relative luminance & contrast ratio utilities (zero dependencies).
 */

export interface OklchColor {
  /** Perceptual lightness in [0, 1]. */
  l: number;
  /** Chroma (>= 0, typically 0..0.37). */
  c: number;
  /** Hue angle in degrees [0, 360). */
  h: number;
}

export interface RgbColor {
  /** Red channel in [0, 1]. */
  r: number;
  /** Green channel in [0, 1]. */
  g: number;
  /** Blue channel in [0, 1]. */
  b: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const GAMUT_EPSILON = 1e-4;

export function normalizeHue(h: number): number {
  if (!Number.isFinite(h)) return 0;
  return ((h % 360) + 360) % 360;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function srgbToLinearChannel(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgbChannel(c: number): number {
  if (c <= 0) return 0;
  if (c >= 1) return 1;
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

/** Converts OKLCH to unclamped linear sRGB. */
export function oklchToLinearSrgb(color: OklchColor): RgbColor {
  const rad = normalizeHue(color.h) * DEG_TO_RAD;
  const a = color.c * Math.cos(rad);
  const b = color.c * Math.sin(rad);

  const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.l - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

/** Converts linear sRGB to OKLCH. */
export function linearSrgbToOklch(rgb: RgbColor): OklchColor {
  const l = 0.4122214708 * rgb.r + 0.5363325363 * rgb.g + 0.0514459929 * rgb.b;
  const m = 0.2119034982 * rgb.r + 0.6806995451 * rgb.g + 0.1073969566 * rgb.b;
  const s = 0.0883024619 * rgb.r + 0.2817188376 * rgb.g + 0.6299787005 * rgb.b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + b * b);
  const H = C < 1e-6 ? 0 : normalizeHue(Math.atan2(b, a) * RAD_TO_DEG);

  return { l: clamp01(L), c: C, h: H };
}

export function isInSrgbGamut(rgb: RgbColor): boolean {
  return (
    rgb.r >= -GAMUT_EPSILON &&
    rgb.r <= 1 + GAMUT_EPSILON &&
    rgb.g >= -GAMUT_EPSILON &&
    rgb.g <= 1 + GAMUT_EPSILON &&
    rgb.b >= -GAMUT_EPSILON &&
    rgb.b <= 1 + GAMUT_EPSILON
  );
}

/**
 * Clamps an OKLCH color into the sRGB gamut by binary-searching chroma down
 * while preserving perceptual lightness `L` and hue `H`.
 */
export function clampOklchToSrgb(color: OklchColor): OklchColor {
  const l = clamp01(color.l);
  const h = normalizeHue(color.h);
  const c = Math.max(0, color.c);

  if (l <= 0 || l >= 1 || c === 0) {
    return { l, c: 0, h };
  }

  if (isInSrgbGamut(oklchToLinearSrgb({ l, c, h }))) {
    return { l, c, h };
  }

  let low = 0;
  let high = c;
  for (let i = 0; i < 20; i += 1) {
    const mid = (low + high) / 2;
    if (isInSrgbGamut(oklchToLinearSrgb({ l, c: mid, h }))) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return { l, c: low, h };
}

/** Converts OKLCH (gamut-clamped) to gamma-encoded sRGB [0, 1]. */
export function oklchToSrgb(color: OklchColor): RgbColor {
  const clamped = clampOklchToSrgb(color);
  const lin = oklchToLinearSrgb(clamped);
  return {
    r: linearToSrgbChannel(lin.r),
    g: linearToSrgbChannel(lin.g),
    b: linearToSrgbChannel(lin.b),
  };
}

/** Parses `#rgb` or `#rrggbb` hex strings into OKLCH. */
export function hexToOklch(hex: string): OklchColor {
  const cleaned = hex.trim().replace(/^#/, '');
  let rStr: string;
  let gStr: string;
  let bStr: string;

  if (cleaned.length === 3) {
    rStr = cleaned[0]! + cleaned[0]!;
    gStr = cleaned[1]! + cleaned[1]!;
    bStr = cleaned[2]! + cleaned[2]!;
  } else if (cleaned.length === 6) {
    rStr = cleaned.slice(0, 2);
    gStr = cleaned.slice(2, 4);
    bStr = cleaned.slice(4, 6);
  } else {
    throw new Error(`Invalid hex color: "${hex}"`);
  }

  const r = parseInt(rStr, 16) / 255;
  const g = parseInt(gStr, 16) / 255;
  const b = parseInt(bStr, 16) / 255;

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }

  return linearSrgbToOklch({
    r: srgbToLinearChannel(r),
    g: srgbToLinearChannel(g),
    b: srgbToLinearChannel(b),
  });
}

/** Converts OKLCH (gamut-clamped) to `#rrggbb` hex string. */
export function oklchToHex(color: OklchColor): string {
  const rgb = oklchToSrgb(color);
  const toByte = (v: number) =>
    Math.round(clamp01(v) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

/** Formats a gamut-clamped OKLCH color as a CSS `oklch(...)` string. */
export function formatOklch(color: OklchColor): string {
  const clamped = clampOklchToSrgb(color);
  const lPct = (clamped.l * 100).toFixed(2).replace(/\.?0+$/, '');
  const cVal = clamped.c.toFixed(4).replace(/\.?0+$/, '') || '0';
  const hVal = normalizeHue(clamped.h).toFixed(1).replace(/\.0$/, '');
  return `oklch(${lPct}% ${cVal} ${hVal})`;
}

/** Computes WCAG 2.1 relative luminance from an OKLCH color. */
export function relativeLuminance(color: OklchColor): number {
  const clamped = clampOklchToSrgb(color);
  const lin = oklchToLinearSrgb(clamped);
  const r = clamp01(lin.r);
  const g = clamp01(lin.g);
  const b = clamp01(lin.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Computes WCAG 2.1/2.2 contrast ratio (1..21) between two OKLCH colors. */
export function contrastRatio(a: OklchColor, b: OklchColor): number {
  const lumA = relativeLuminance(a);
  const lumB = relativeLuminance(b);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Adjusts `fg`'s lightness (preserving hue and gamut-clamping chroma) until
 * `contrastRatio(result, bg) >= minRatio`.
 */
export function ensureContrast(
  fg: OklchColor,
  bg: OklchColor,
  minRatio: number,
  direction?: 'darker' | 'lighter',
): OklchColor {
  const initial = clampOklchToSrgb(fg);
  if (contrastRatio(initial, bg) >= minRatio) {
    return initial;
  }

  const bgLum = relativeLuminance(bg);
  const preferredDir = direction ?? (bgLum > 0.35 ? 'darker' : 'lighter');

  const search = (dir: 'darker' | 'lighter'): OklchColor | null => {
    const targetL = dir === 'darker' ? 0 : 1;
    const extreme = clampOklchToSrgb({ l: targetL, c: 0, h: initial.h });
    if (contrastRatio(extreme, bg) < minRatio) {
      return null;
    }

    let low = dir === 'darker' ? 0 : initial.l;
    let high = dir === 'darker' ? initial.l : 1;
    let best = extreme;

    for (let i = 0; i < 22; i += 1) {
      const mid = (low + high) / 2;
      const candidate = clampOklchToSrgb({ l: mid, c: initial.c, h: initial.h });
      if (contrastRatio(candidate, bg) >= minRatio) {
        best = candidate;
        if (dir === 'darker') {
          low = mid;
        } else {
          high = mid;
        }
      } else if (dir === 'darker') {
        high = mid;
      } else {
        low = mid;
      }
    }

    return best;
  };

  const primary = search(preferredDir);
  if (primary) return primary;

  const fallback = search(preferredDir === 'darker' ? 'lighter' : 'darker');
  if (fallback) return fallback;

  // Absolute fallback: pure black or pure white whichever has higher contrast.
  const black: OklchColor = { l: 0, c: 0, h: 0 };
  const white: OklchColor = { l: 1, c: 0, h: 0 };
  return contrastRatio(black, bg) >= contrastRatio(white, bg) ? black : white;
}
