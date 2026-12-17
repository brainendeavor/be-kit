import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeStatTone = 'neutral' | 'success' | 'warn' | 'danger' | 'info';
export type BeStatTrend = 'up' | 'down' | 'flat';

/**
 * `<be-stat>` renders a compact KPI metric tile with `tabular-nums` value,
 * optional unit, trend/delta indicator, status tone, and sparkline slot.
 *
 * @slot - Optional trailing/bottom visualization (e.g., `<be-sparkline>`).
 */
export class BeStat extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.stat', 'md', { borderColor: 'var(--be-border-subtle)' }),
    css`
      :host {
        display: block;
      }

      .stat {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
      }

      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
      }

      .label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        color: var(--be-text-muted);
      }

      .value-row {
        display: flex;
        align-items: baseline;
        gap: 0.25rem;
      }

      .value {
        font-size: var(--be-text-xl, 1.25rem);
        font-weight: 700;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        font-family: var(--be-font-mono);
        color: var(--be-text-primary);
      }

      .unit {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .delta {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .delta[data-tone='neutral'] {
        color: var(--be-status-neutral);
      }
      .delta[data-tone='success'] {
        color: var(--be-status-success);
      }
      .delta[data-tone='warn'] {
        color: var(--be-status-warn);
      }
      .delta[data-tone='danger'] {
        color: var(--be-status-danger);
      }
      .delta[data-tone='info'] {
        color: var(--be-status-info);
      }
    `,
  ];

  @property({ type: String })
  label = '';

  @property({ type: String })
  value = '';

  @property({ type: String })
  unit = '';

  @property({ type: String })
  delta = '';

  @property({ type: String })
  trend: BeStatTrend = 'flat';

  @property({ type: String })
  tone: BeStatTone = 'neutral';

  override render() {
    const arrow = this.trend === 'up' ? '▲' : this.trend === 'down' ? '▼' : '•';
    return html`
      <div part="base" class="stat">
        <div class="top">
          <span class="label">${this.label}</span>
          ${this.delta
            ? html`<span class="delta" data-tone=${this.tone}>
                <span aria-hidden="true">${arrow}</span> ${this.delta}
              </span>`
            : null}
        </div>
        <div class="value-row">
          <span class="value">${this.value}</span>
          ${this.unit ? html`<span class="unit">${this.unit}</span>` : null}
        </div>
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-stat': BeStat;
  }
}
