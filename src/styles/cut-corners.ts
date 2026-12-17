import { css, unsafeCSS, type CSSResult } from 'lit';

export type BeCutSize = 'sm' | 'md' | 'lg' | 'badge';

export interface CutCornerFallbackOptions {
  /**
   * CSS color or custom property expression for the diagonal cut border stroke
   * (e.g. `'var(--be-border-subtle)'` or `'var(--_cut-border, transparent)'`).
   * Omit for borderless filled surfaces.
   */
  borderColor?: string;
  /**
   * `'background'` paints the 45° diagonal strokes via `background-image`
   * (ideal for flat controls like buttons, inputs, badges, and stats).
   * `'overlay'` paints them via an `::after` pseudo-element (`inset: -1px`,
   * `pointer-events: none`) so they remain visible over opaque child headers/footers.
   */
  mode?: 'background' | 'overlay';
  /**
   * For `'overlay'` mode, whether to add `position: relative` on the target.
   * Set `false` for elements that already use `position: fixed` or `absolute`.
   */
  setPositionRelative?: boolean;
}

/**
 * Generates `@supports not (corner-shape: bevel)` fallback rules that clip the
 * target selector to the active cut-corner polygon and (optionally) paint crisp
 * 1px 45° diagonal border strokes along the top-left and bottom-right chamfers.
 *
 * When a rounded theme is active (`--be-cut-*: 0px`, `--be-cut-stroke: 0px`,
 * `--be-clip-*: none`), both the clip-path and gradient stops collapse to no-ops.
 */
export function cutCornerFallback(
  selector: string,
  size: BeCutSize,
  options: CutCornerFallbackOptions = {},
): CSSResult {
  const s = unsafeCSS(selector);
  const clipVar = unsafeCSS(`var(--be-clip-${size}, none)`);

  if (!options.borderColor) {
    return css`
      @supports not (corner-shape: bevel) {
        ${s} {
          clip-path: ${clipVar};
        }
      }
    `;
  }

  const color = unsafeCSS(options.borderColor);
  const stop = unsafeCSS(`calc(var(--be-cut-${size}, 0px) * 0.7071 + var(--be-cut-stroke, 0px))`);
  const mode = options.mode ?? 'overlay';

  if (mode === 'background') {
    return css`
      @supports not (corner-shape: bevel) {
        ${s} {
          clip-path: ${clipVar};
          background-origin: border-box;
          background-image:
            linear-gradient(135deg, ${color} ${stop}, transparent ${stop}),
            linear-gradient(315deg, ${color} ${stop}, transparent ${stop});
        }
      }
    `;
  }

  const posRule = options.setPositionRelative === false ? unsafeCSS('') : unsafeCSS('position: relative;');

  return css`
    @supports not (corner-shape: bevel) {
      ${s} {
        ${posRule}
        clip-path: ${clipVar};
      }

      ${s}::after {
        content: '';
        position: absolute;
        inset: -1px;
        pointer-events: none;
        z-index: 10;
        background-image:
          linear-gradient(135deg, ${color} ${stop}, transparent ${stop}),
          linear-gradient(315deg, ${color} ${stop}, transparent ${stop});
      }
    }
  `;
}
