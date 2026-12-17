import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString, type ChromeIconName } from '../../internal/icons-chrome.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeAlertTone = 'info' | 'success' | 'warning' | 'danger';

const TONE_ICON: Record<BeAlertTone, ChromeIconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

/**
 * `<be-alert>` displays a persistent inline callout/banner for warnings,
 * degraded-service notices, or active lockdown banners.
 *
 * @slot icon - Optional custom icon (defaults to tone-appropriate inline SVG).
 * @slot - Alert message body.
 * @slot action - Optional trailing action control(s).
 *
 * @fires {CustomEvent<undefined>} be-dismiss - Cancelable event emitted when the dismiss button is clicked.
 *
 * @csspart base - Outer alert banner.
 * @csspart icon - Leading icon wrapper.
 * @csspart content - Title and message container.
 * @csspart dismiss - Dismiss button.
 */
export class BeAlert extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.alert', 'md', { borderColor: 'currentColor' }),
    css`
      :host {
        display: block;
      }

      :host(:not([open])) {
        display: none;
      }

      .alert {
        display: flex;
        align-items: flex-start;
        gap: var(--be-space-3, 0.75rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        border: 1px solid currentColor;
        font-size: var(--be-text-sm, 0.875rem);
        line-height: var(--be-leading-normal, 1.5);
      }

      :host([tone='info']) .alert,
      :host(:not([tone])) .alert {
        color: var(--be-status-info);
        background: var(--be-status-info-bg);
      }

      :host([tone='success']) .alert {
        color: var(--be-status-success);
        background: var(--be-status-success-bg);
      }

      :host([tone='warning']) .alert {
        color: var(--be-status-warn);
        background: var(--be-status-warn-bg);
      }

      :host([tone='danger']) .alert {
        color: var(--be-status-danger);
        background: var(--be-status-danger-bg);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        margin-top: 0.125rem;
        flex-shrink: 0;
      }

      .content {
        flex: 1;
        min-width: 0;
      }

      .heading {
        font-weight: 600;
        margin-bottom: 0.125rem;
      }

      .actions {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        flex-shrink: 0;
      }

      .dismiss {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.75rem;
        min-height: 1.75rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: inherit;
        cursor: pointer;
        flex-shrink: 0;
      }

      .dismiss:hover {
        background: color-mix(in oklch, currentColor 12%, transparent);
      }
    `,
  ];

  /** Visual and semantic severity tone. */
  @property({ type: String, reflect: true })
  tone: BeAlertTone = 'info';

  /** Optional bold heading displayed above the message. */
  @property({ type: String })
  heading = '';

  /** Shows a dismiss button that emits cancelable `be-dismiss`. */
  @property({ type: Boolean, reflect: true })
  dismissible = false;

  /** Controls visibility (supports controlled Flux state). */
  @property({ type: Boolean, reflect: true })
  open = true;

  private handleDismiss(): void {
    const allowed = emitCancelableEvent(this, 'be-dismiss');
    if (allowed) {
      this.open = false;
    }
  }

  override render() {
    const role = this.tone === 'danger' || this.tone === 'warning' ? 'alert' : 'status';
    const iconName = TONE_ICON[this.tone] ?? 'info';

    return html`
      <div part="base" class="alert" role=${role}>
        <span part="icon" class="icon">
          <slot name="icon">${unsafeSVG(getChromeIconSvgString(iconName, 18))}</slot>
        </span>
        <div part="content" class="content">
          ${this.heading ? html`<div class="heading">${this.heading}</div>` : null}
          <slot></slot>
        </div>
        <div class="actions">
          <slot name="action"></slot>
          ${this.dismissible
            ? html`
                <button
                  part="dismiss"
                  class="dismiss"
                  type="button"
                  aria-label="Dismiss alert"
                  @click=${this.handleDismiss}
                >
                  ${unsafeSVG(getChromeIconSvgString('x', 16))}
                </button>
              `
            : null}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-alert': BeAlert;
  }
}
