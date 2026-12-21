import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeStatTone = 'neutral' | 'success' | 'warn' | 'danger' | 'info';
export type BeStatTrend = 'up' | 'down' | 'flat';
export type BeStatLayout = 'stacked' | 'horizontal';

/**
 * `<be-stat>` renders a compact KPI metric tile with `tabular-nums` value,
 * optional unit, trend/delta indicator, status tone, and sparkline slot.
 *
 * Supports `layout="stacked"` (default two-row KPI card) and
 * `layout="horizontal"` (compact single-row metric strip).
 *
 * @slot - Optional trailing/bottom visualization (e.g., `<be-sparkline>` or `<be-progress>`).
 *
 * @csspart base - Outer stat container.
 * @csspart label - Metric label text.
 * @csspart value - Primary numeric/value text.
 * @csspart unit - Optional unit or secondary descriptor text.
 * @csspart delta - Optional trend arrow and delta indicator.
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

      :host([layout='horizontal']) .stat {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
      }

      :host([layout='horizontal']) .top {
        display: contents;
      }

      :host([layout='horizontal']) .label {
        order: 1;
        margin-inline-end: auto;
      }

      :host([layout='horizontal']) .value-row {
        order: 2;
        min-width: 0;
      }

      :host([layout='horizontal']) .value {
        font-size: var(--be-text-base, 1rem);
      }

      :host([layout='horizontal']) .delta {
        order: 3;
      }

      :host([layout='horizontal']) ::slotted(*) {
        order: 4;
        flex: 1 0 100%;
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

  /** Card layout direction (`'stacked'` two-row KPI tile or `'horizontal'` compact single-row strip). */
  @property({ type: String, reflect: true })
  layout: BeStatLayout = 'stacked';

  override render() {
    const arrow = this.trend === 'up' ? '▲' : this.trend === 'down' ? '▼' : '•';
    return html`
      <div part="base" class="stat">
        <div class="top">
          <span part="label" class="label">${this.label}</span>
          ${this.delta
            ? html`<span part="delta" class="delta" data-tone=${this.tone}>
                <span aria-hidden="true">${arrow}</span> ${this.delta}
              </span>`
            : null}
        </div>
        <div class="value-row">
          <span part="value" class="value">${this.value}</span>
          ${this.unit ? html`<span part="unit" class="unit">${this.unit}</span>` : null}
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
