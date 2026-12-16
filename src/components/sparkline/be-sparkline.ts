import { LitElement, css, html, svg } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-sparkline>` renders a zero-dependency inline SVG trend sparkline using
 * `--be-chart-*` or custom CSS color tokens.
 */
export class BeSparkline extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-block;
        width: 100%;
        color: var(--be-chart-1, var(--be-accent-primary));
      }

      svg {
        display: block;
        width: 100%;
        height: auto;
        overflow: visible;
      }
    `,
  ];

  /** Ordered numeric series to plot. */
  @property({ attribute: false })
  values: number[] = [];

  @property({ type: Number })
  width = 140;

  @property({ type: Number })
  height = 32;

  /** Adds a subtle translucent area fill beneath the line. */
  @property({ type: Boolean })
  fill = true;

  /** Accessible description for screen readers. */
  @property({ type: String })
  label = 'Trend sparkline';

  override render() {
    const pts = this.values;
    const w = Math.max(16, this.width);
    const h = Math.max(12, this.height);
    const pad = 2;

    if (pts.length === 0) {
      return html`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label=${this.label}></svg>`;
    }

    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const range = max - min || 1;
    const stepX = pts.length > 1 ? (w - pad * 2) / (pts.length - 1) : 0;

    const coords = pts.map((v, i) => {
      const x = pad + i * stepX;
      const y = pad + (1 - (v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const linePoints = coords.join(' ');
    const areaPoints = `${pad},${h - pad} ${linePoints} ${(pad + (pts.length - 1) * stepX).toFixed(1)},${h - pad}`;

    return html`
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label=${this.label}>
        ${this.fill
          ? svg`<polygon points=${areaPoints} fill="currentColor" fill-opacity="0.14" />`
          : null}
        ${svg`<polyline points=${linePoints} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />`}
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-sparkline': BeSparkline;
  }
}
