import { describe, expect, it } from 'vitest';
import {
  clampOklchToSrgb,
  contrastRatio,
  ensureContrast,
  formatOklch,
  hexToOklch,
  isInSrgbGamut,
  oklchToHex,
  oklchToLinearSrgb,
} from '../../src/theme/oklch.js';

describe('OKLCH color math & contrast guard', () => {
  it('round-trips hex <-> OKLCH accurately', () => {
    for (const hex of ['#000000', '#ffffff', '#2563eb', '#16a34a', '#dc2626', '#d97706']) {
      const oklch = hexToOklch(hex);
      const back = oklchToHex(oklch);
      expect(back).toBe(hex);
    }
  });

  it('clamps out-of-gamut high chroma OKLCH colors into sRGB while preserving L and H', () => {
    const outOfGamut = { l: 0.75, c: 0.4, h: 145 };
    expect(isInSrgbGamut(oklchToLinearSrgb(outOfGamut))).toBe(false);

    const clamped = clampOklchToSrgb(outOfGamut);
    expect(clamped.l).toBeCloseTo(outOfGamut.l, 5);
    expect(clamped.h).toBeCloseTo(outOfGamut.h, 5);
    expect(isInSrgbGamut(oklchToLinearSrgb(clamped))).toBe(true);
  });

  it('computes WCAG 2.1 contrast ratio (black vs white = 21:1)', () => {
    const black = hexToOklch('#000000');
    const white = hexToOklch('#ffffff');
    expect(contrastRatio(black, white)).toBeCloseTo(21, 1);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 3);
  });

  it('enforces >= 4.5:1 text contrast and >= 3:1 non-text contrast', () => {
    const lightBg = hexToOklch('#fcfcfd');
    const darkBg = hexToOklch('#111318');
    const lowContrastYellow = hexToOklch('#facc15');

    const adjustedLight = ensureContrast(lowContrastYellow, lightBg, 4.5);
    expect(contrastRatio(adjustedLight, lightBg)).toBeGreaterThanOrEqual(4.5);

    const adjustedDark = ensureContrast(hexToOklch('#1e3a8a'), darkBg, 3.0);
    expect(contrastRatio(adjustedDark, darkBg)).toBeGreaterThanOrEqual(3.0);
  });

  it('formats valid CSS oklch() strings', () => {
    const formatted = formatOklch(hexToOklch('#2563eb'));
    expect(formatted).toMatch(/^oklch\(\d+(\.\d+)?% \d+(\.\d+)? \d+(\.\d+)?\)$/);
  });
});
