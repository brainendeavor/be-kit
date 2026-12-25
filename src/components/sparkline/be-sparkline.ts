import { LitElement, css, html, svg } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeSparklineVariant = 'line' | 'bar' | 'win-loss';

/**
 * `<be-sparkline>` renders a zero-dependency inline SVG micro-visualization
 * (`line`, `bar`, or `win-loss`) using `--be-chart-*` and `--be-status-*` tokens.
 * Designed for dense `<be-data-table>` cells, KPI cards, and inline prose metrics.
 *
 * @csspart svg - Root `<svg>` graphic element.
 * @csspart area - Translucent area polygon beneath the `line` series.
 * @csspart line - Primary `<polyline>` path in `line` variant.
 * @csspart bar - Individual column `<rect>` in `bar` and `win-loss` variants.
 * @csspart reference - Optional dashed horizontal reference/baseline `<line>`.
 * @csspart last-dot - Highlight `<circle>` on the final data point when `show-last-dot` is set.
 *
 * @cssprop --be-sparkline-color - Override primary stroke/fill color (default `var(--be-chart-1, var(--be-accent-primary))`).
 * @cssprop --be-sparkline-positive - Override positive bar color in `win-loss` mode (default `var(--be-status-success)`).
 * @cssprop --be-sparkline-negative - Override negative bar color in `win-loss` mode (default `var(--be-status-danger)`).
 * @cssprop --be-sparkline-reference - Override reference line color (default `var(--be-border-strong)`).
 */
export class BeSparkline extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-block;
        width: 100%;
        color: var(--be-sparkline-color, var(--be-chart-1, var(--be-accent-primary)));
      }

      :host([inline]) {
        width: auto;
        height: 1em;
        vertical-align: -0.125em;
      }

      svg {
        display: block;
        width: 100%;
        height: auto;
        overflow: visible;
      }

      :host([inline]) svg {
        width: auto;
        height: 100%;
      }
    `,
  ];

  /** Ordered numeric series to plot. */
  @property({ attribute: false })
  values: number[] = [];

  /** Visual chart style: `'line'` (default), `'bar'`, or `'win-loss'`. */
  @property({ type: String, reflect: true })
  variant: BeSparklineVariant = 'line';

  @property({ type: Number })
  width = 140;

  @property({ type: Number })
  height = 32;

  /** Adds a subtle translucent area fill beneath the line (applies to `variant="line"`). */
  @property({ type: Boolean })
  fill = true;

  /** Optional explicit lower y-axis bound (useful for shared scales across table rows). */
  @property({ type: Number })
  min?: number;

  /** Optional explicit upper y-axis bound (useful for shared scales across table rows). */
  @property({ type: Number })
  max?: number;

  /** Optional horizontal reference/SLO threshold value rendered as a dashed line. */
  @property({ type: Number, attribute: 'reference-value' })
  referenceValue?: number;

  /** Highlights the final data point with a marker dot (`variant="line"`). */
  @property({ type: Boolean, attribute: 'show-last-dot' })
  showLastDot = false;

  /** Renders inline at `1em` height aligned to surrounding text baseline. */
  @property({ type: Boolean, reflect: true })
  inline = false;

  /** Accessible description for screen readers. */
  @property({ type: String })
  label = 'Trend sparkline';

  private resolveDomain(pts: number[]): { min: number; max: number } {
    const dataMin = Math.min(...pts);
    const dataMax = Math.max(...pts);

    if (this.variant === 'win-loss') {
      const absMax = Math.max(Math.abs(dataMin), Math.abs(dataMax), 1);
      return {
        min: this.min !== undefined ? this.min : -absMax,
        max: this.max !== undefined ? this.max : absMax,
      };
    }

    if (this.variant === 'bar') {
      return {
        min: this.min !== undefined ? this.min : Math.min(0, dataMin),
        max: this.max !== undefined ? this.max : Math.max(0, dataMax),
      };
    }

    return {
      min: this.min !== undefined ? this.min : dataMin,
      max: this.max !== undefined ? this.max : dataMax,
    };
  }

  private renderReferenceLine(
    w: number,
    h: number,
    pad: number,
    domainMin: number,
    domainMax: number,
  ) {
    if (this.referenceValue === undefined || Number.isNaN(this.referenceValue)) {
      return null;
    }
    const range = domainMax - domainMin || 1;
    const clamped = Math.max(domainMin, Math.min(domainMax, this.referenceValue));
    const y = pad + (1 - (clamped - domainMin) / range) * (h - pad * 2);
    return svg`
      <line
        part="reference"
        x1=${pad}
        y1=${y.toFixed(1)}
        x2=${(w - pad).toFixed(1)}
        y2=${y.toFixed(1)}
        stroke="var(--be-sparkline-reference, var(--be-border-strong))"
        stroke-width="1"
        stroke-dasharray="2.5 2.5"
        stroke-opacity="0.75"
      />
    `;
  }

  private renderBars(pts: number[], w: number, h: number, pad: number, min: number, max: number) {
    const plotW = w - pad * 2;
    const plotH = h - pad * 2;
    const range = max - min || 1;
    const slotW = plotW / pts.length;
    const gap = pts.length > 1 ? Math.min(2, slotW * 0.22) : 0;
    const barW = Math.max(1, slotW - gap);

    const zeroNorm = Math.max(0, Math.min(1, (0 - min) / range));
    const baselineY = pad + (1 - zeroNorm) * plotH;

    return svg`
      ${this.variant === 'win-loss'
        ? svg`<line
            part="reference"
            x1=${pad}
            y1=${baselineY.toFixed(1)}
            x2=${(w - pad).toFixed(1)}
            y2=${baselineY.toFixed(1)}
            stroke="var(--be-sparkline-reference, var(--be-border-subtle))"
            stroke-width="1"
          />`
        : null}
      ${pts.map((v, i) => {
        const clamped = Math.max(min, Math.min(max, v));
        const valY = pad + (1 - (clamped - min) / range) * plotH;
        const x = pad + i * slotW + gap / 2;

        let y: number;
        let barH: number;
        let fillColor = 'currentColor';

        if (this.variant === 'win-loss') {
          if (v > 0) {
            y = valY;
            barH = Math.max(1.5, baselineY - valY);
            fillColor = 'var(--be-sparkline-positive, var(--be-status-success))';
          } else if (v < 0) {
            y = baselineY;
            barH = Math.max(1.5, valY - baselineY);
            fillColor = 'var(--be-sparkline-negative, var(--be-status-danger))';
          } else {
            y = baselineY - 0.75;
            barH = 1.5;
            fillColor = 'var(--be-border-strong)';
          }
        } else {
          y = Math.min(valY, baselineY);
          barH = Math.max(1, Math.abs(baselineY - valY));
        }

        return svg`
          <rect
            part="bar"
            x=${x.toFixed(1)}
            y=${y.toFixed(1)}
            width=${barW.toFixed(1)}
            height=${barH.toFixed(1)}
            rx="1"
            fill=${fillColor}
          />
        `;
      })}
    `;
  }

  private renderLine(pts: number[], w: number, h: number, pad: number, min: number, max: number) {
    const plotH = h - pad * 2;
    const isFlat = max === min;
    const range = max - min || 1;
    const stepX = pts.length > 1 ? (w - pad * 2) / (pts.length - 1) : 0;

    const coords = pts.map((v, i) => {
      const x = pts.length === 1 ? w / 2 : pad + i * stepX;
      const clamped = Math.max(min, Math.min(max, v));
      const y = isFlat ? h / 2 : pad + (1 - (clamped - min) / range) * plotH;
      return { x, y };
    });

    const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const first = coords[0]!;
    const last = coords[coords.length - 1]!;
    const areaPoints = `${first.x.toFixed(1)},${(h - pad).toFixed(1)} ${linePoints} ${last.x.toFixed(1)},${(h - pad).toFixed(1)}`;

    return svg`
      ${this.fill && pts.length > 1
        ? svg`<polygon part="area" points=${areaPoints} fill="currentColor" fill-opacity="0.14" />`
        : null}
      ${pts.length > 1
        ? svg`<polyline
            part="line"
            points=${linePoints}
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />`
        : null}
      ${this.showLastDot || pts.length === 1
        ? svg`<circle
            part="last-dot"
            cx=${last.x.toFixed(1)}
            cy=${last.y.toFixed(1)}
            r="2.5"
            fill="currentColor"
          />`
        : null}
    `;
  }

  override render() {
    const pts = this.values;
    const w = Math.max(16, this.width);
    const h = Math.max(12, this.height);
    const pad = 2;

    if (pts.length === 0) {
      return html`<svg part="svg" viewBox="0 0 ${w} ${h}" role="img" aria-label=${this.label}></svg>`;
    }

    const { min, max } = this.resolveDomain(pts);
    const refLine = this.renderReferenceLine(w, h, pad, min, max);

    return html`
      <svg part="svg" viewBox="0 0 ${w} ${h}" role="img" aria-label=${this.label}>
        ${refLine}
        ${this.variant === 'line'
          ? this.renderLine(pts, w, h, pad, min, max)
          : this.renderBars(pts, w, h, pad, min, max)}
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-sparkline': BeSparkline;
  }
}
