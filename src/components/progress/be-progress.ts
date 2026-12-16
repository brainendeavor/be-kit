import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeProgressTone = 'accent' | 'success' | 'warn' | 'danger';

/**
 * `<be-progress>` renders an accessible determinate or indeterminate progress
 * and saturation meter (`role="progressbar"`).
 */
export class BeProgress extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .wrap {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-secondary);
      }

      .track {
        position: relative;
        width: 100%;
        height: 0.5rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-sunken);
        border: 1px solid var(--be-border-subtle);
        overflow: hidden;
      }

      .bar {
        height: 100%;
        border-radius: inherit;
        background: var(--be-accent-primary);
        transition: width 160ms ease;
      }

      :host([tone='success']) .bar {
        background: var(--be-status-success);
      }
      :host([tone='warn']) .bar {
        background: var(--be-status-warn);
      }
      :host([tone='danger']) .bar {
        background: var(--be-status-danger);
      }

      :host([indeterminate]) .bar {
        width: 40% !important;
        animation: be-progress-indeterminate 1.4s ease-in-out infinite;
      }

      @keyframes be-progress-indeterminate {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(300%);
        }
      }

      @media (forced-colors: active) {
        .track {
          border-color: CanvasText;
        }
        .bar {
          background: Highlight;
        }
      }
    `,
  ];

  @property({ type: Number })
  value = 0;

  @property({ type: Number })
  max = 100;

  @property({ type: Boolean, reflect: true })
  indeterminate = false;

  @property({ type: String, reflect: true })
  tone: BeProgressTone = 'accent';

  @property({ type: String })
  label = 'Progress';

  @property({ type: Boolean, attribute: 'show-value' })
  showValue = false;

  override render() {
    const safeMax = this.max > 0 ? this.max : 100;
    const clamped = Math.max(0, Math.min(safeMax, this.value));
    const pct = Math.round((clamped / safeMax) * 100);

    return html`
      <div class="wrap">
        ${this.showValue
          ? html`
              <div class="meta">
                <span>${this.label}</span>
                <span class="be-tabular be-mono">${this.indeterminate ? '…' : `${pct}%`}</span>
              </div>
            `
          : null}
        <div
          part="track"
          class="track"
          role="progressbar"
          aria-label=${this.label}
          aria-valuemin="0"
          aria-valuemax=${safeMax}
          aria-valuenow=${ifDefined(this.indeterminate ? undefined : clamped)}
        >
          <div part="bar" class="bar" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-progress': BeProgress;
  }
}
