import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeDataBarTone = 'accent' | 'neutral' | 'info' | 'success' | 'warn' | 'danger';
export type BeDataBarVariant = 'inline' | 'fill';

/**
 * `<be-data-bar>` renders a compact proportional bar alongside or behind a
 * tabular metric value — designed for `<be-data-table>` timing, latency,
 * score, and percentage cells.
 *
 * @slot - Optional custom formatted value content (overrides `label` / `value`).
 *
 * @csspart base - Outer meter container.
 * @csspart track - Bar track container.
 * @csspart bar - Filled proportional bar element.
 * @csspart value - Tabular text readout.
 *
 * @cssprop --be-data-bar-color - Override fill color of the bar.
 * @cssprop --be-data-bar-track - Override track background color.
 * @cssprop --be-data-bar-height - Bar height in `inline` mode (default `0.375rem`).
 */
export class BeDataBar extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        width: 100%;
        min-width: 0;
        --_bar-color: var(--be-data-bar-color, var(--be-chart-1, var(--be-accent-primary)));
      }

      :host([tone='neutral']) {
        --_bar-color: var(--be-data-bar-color, var(--be-status-neutral));
      }
      :host([tone='info']) {
        --_bar-color: var(--be-data-bar-color, var(--be-status-info));
      }
      :host([tone='success']) {
        --_bar-color: var(--be-data-bar-color, var(--be-status-success));
      }
      :host([tone='warn']) {
        --_bar-color: var(--be-data-bar-color, var(--be-status-warn));
      }
      :host([tone='danger']) {
        --_bar-color: var(--be-data-bar-color, var(--be-status-danger));
      }

      .base {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-width: 0;
      }

      .base.inline {
        flex-direction: row;
      }

      .track {
        flex: 1 1 2.5rem;
        min-width: 1.75rem;
        height: var(--be-data-bar-height, 0.375rem);
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-data-bar-track, var(--be-surface-sunken));
        overflow: hidden;
      }

      .bar {
        height: 100%;
        border-radius: inherit;
        background: var(--_bar-color);
        transition: width 160ms ease;
      }

      .value {
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-primary);
        white-space: nowrap;
      }

      .base.fill {
        padding: 0.125rem 0.375rem;
        border-radius: var(--be-radius-subtle, 0.25rem);
        overflow: hidden;
        justify-content: flex-end;
      }

      :host([align='left']) .base.fill {
        justify-content: flex-start;
      }

      .base.fill .fill-bg {
        position: absolute;
        inset: 0 auto 0 0;
        background: color-mix(in oklch, var(--_bar-color) 20%, transparent);
        border-right: 2px solid color-mix(in oklch, var(--_bar-color) 65%, transparent);
        pointer-events: none;
        transition: width 160ms ease;
      }

      .base.fill .value {
        position: relative;
        z-index: 1;
      }
    `,
  ];

  /** Numeric value to plot. */
  @property({ type: Number })
  value = 0;

  /** Lower bound of the scale (default `0`). */
  @property({ type: Number })
  min = 0;

  /** Upper bound of the scale (default `100`). */
  @property({ type: Number })
  max = 100;

  /** Optional formatted display text (e.g. `"142 ms"`). Defaults to `String(value)`. */
  @property({ type: String })
  label = '';

  /** Semantic color tone (`'accent' | 'neutral' | 'info' | 'success' | 'warn' | 'danger'`). */
  @property({ type: String, reflect: true })
  tone: BeDataBarTone = 'accent';

  /** Visual layout: `'inline'` (bar next to value) or `'fill'` (proportional background bar). */
  @property({ type: String, reflect: true })
  variant: BeDataBarVariant = 'inline';

  /** Value text alignment in `'fill'` mode (`'right' | 'left'`). */
  @property({ type: String, reflect: true })
  align: 'left' | 'right' = 'right';

  /** Hides the numeric text label and renders only the bar. */
  @property({ type: Boolean, attribute: 'hide-value' })
  hideValue = false;

  /** Accessible label for screen readers. */
  @property({ type: String, attribute: 'aria-label' })
  ariaLabelText = '';

  override render() {
    const span = this.max - this.min;
    const rawPct = span > 0 ? ((this.value - this.min) / span) * 100 : 0;
    const pct = Math.max(0, Math.min(100, rawPct));
    const displayText = this.label || String(this.value);
    const accessibleLabel = this.ariaLabelText || displayText;

    if (this.variant === 'fill') {
      return html`
        <div
          part="base"
          class="base fill"
          role="meter"
          aria-label=${accessibleLabel}
          aria-valuemin=${this.min}
          aria-valuemax=${this.max}
          aria-valuenow=${this.value}
        >
          <div part="bar" class="fill-bg" style="width:${pct.toFixed(1)}%"></div>
          ${this.hideValue
            ? nothing
            : html`<span part="value" class="value"><slot>${displayText}</slot></span>`}
        </div>
      `;
    }

    return html`
      <div
        part="base"
        class="base inline"
        role="meter"
        aria-label=${accessibleLabel}
        aria-valuemin=${this.min}
        aria-valuemax=${this.max}
        aria-valuenow=${this.value}
      >
        <div part="track" class="track">
          <div part="bar" class="bar" style="width:${pct.toFixed(1)}%"></div>
        </div>
        ${this.hideValue
          ? nothing
          : html`<span part="value" class="value"><slot>${displayText}</slot></span>`}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-data-bar': BeDataBar;
  }
}
