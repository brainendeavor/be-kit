import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { defineElement } from '../../internal/define.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString, type ChromeIconName } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeToastTone = 'info' | 'success' | 'warning' | 'danger';

const TONE_ICONS: Record<BeToastTone, ChromeIconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

/**
 * `<be-toast>` renders a notification toast item (usable declaratively or via
 * the imperative `toast.show()` helper).
 *
 * @fires {CustomEvent<undefined>} be-dismiss - Cancelable event emitted when dismissed.
 */
export class BeToast extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.toast', 'md', { borderColor: 'var(--be-border-strong)' }),
    css`
      :host {
        display: block;
        width: min(22rem, calc(100vw - 2rem));
      }

      :host(:not([open])) {
        display: none;
      }

      .toast {
        display: flex;
        align-items: flex-start;
        gap: var(--be-space-3, 0.75rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-left-width: 4px;
        box-shadow: var(--be-shadow-md);
        font-size: var(--be-text-sm, 0.875rem);
      }

      :host([tone='info']) .toast,
      :host(:not([tone])) .toast {
        border-left-color: var(--be-status-info);
      }

      :host([tone='success']) .toast {
        border-left-color: var(--be-status-success);
      }

      :host([tone='warning']) .toast {
        border-left-color: var(--be-status-warn);
      }

      :host([tone='danger']) .toast {
        border-left-color: var(--be-status-danger);
      }

      .icon {
        display: inline-flex;
        margin-top: 0.125rem;
        flex-shrink: 0;
      }

      :host([tone='info']) .icon,
      :host(:not([tone])) .icon {
        color: var(--be-status-info);
      }
      :host([tone='success']) .icon {
        color: var(--be-status-success);
      }
      :host([tone='warning']) .icon {
        color: var(--be-status-warn);
      }
      :host([tone='danger']) .icon {
        color: var(--be-status-danger);
      }

      .content {
        flex: 1;
        min-width: 0;
      }

      .heading {
        font-weight: 600;
        margin-bottom: 0.125rem;
      }

      .message {
        color: var(--be-text-secondary);
      }

      .close-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        padding: 0;
        border: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        flex-shrink: 0;
      }

      .close-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }
    `,
  ];

  private autoCloseTimer?: ReturnType<typeof setTimeout>;

  @property({ type: String, reflect: true })
  tone: BeToastTone = 'info';

  @property({ type: String })
  heading = '';

  @property({ type: String })
  message = '';

  /** Auto-dismiss duration in ms (`0` disables auto-dismiss). */
  @property({ type: Number })
  duration = 5000;

  @property({ type: Boolean, reflect: true })
  open = true;

  override connectedCallback(): void {
    super.connectedCallback();
    this.scheduleAutoClose();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.autoCloseTimer !== undefined) clearTimeout(this.autoCloseTimer);
  }

  private scheduleAutoClose(): void {
    if (this.autoCloseTimer !== undefined) clearTimeout(this.autoCloseTimer);
    if (this.open && this.duration > 0) {
      this.autoCloseTimer = setTimeout(() => this.dismiss(), this.duration);
    }
  }

  dismiss(): void {
    const allowed = emitCancelableEvent(this, 'be-dismiss');
    if (allowed) {
      this.open = false;
    }
  }

  override render() {
    const role = this.tone === 'danger' || this.tone === 'warning' ? 'alert' : 'status';
    return html`
      <div part="base" class="toast" role=${role}>
        <span class="icon" aria-hidden="true">
          ${unsafeSVG(getChromeIconSvgString(TONE_ICONS[this.tone] ?? 'info', 18))}
        </span>
        <div class="content">
          ${this.heading ? html`<div class="heading">${this.heading}</div>` : null}
          <div class="message"><slot>${this.message}</slot></div>
        </div>
        <button
          class="close-btn"
          type="button"
          aria-label="Dismiss notification"
          @click=${this.dismiss}
        >
          ${unsafeSVG(getChromeIconSvgString('x', 14))}
        </button>
      </div>
    `;
  }
}

export interface ToastShowOptions {
  tone?: BeToastTone;
  heading?: string;
  message: string;
  duration?: number;
}

const STACK_ATTR = 'data-be-toast-stack';

function ensureToastStack(): HTMLDivElement {
  let stack = document.body.querySelector<HTMLDivElement>(`div[${STACK_ATTR}]`);
  if (!stack) {
    stack = document.createElement('div');
    stack.setAttribute(STACK_ATTR, '');
    stack.setAttribute(
      'style',
      'position:fixed;bottom:1rem;right:1rem;z-index:var(--be-z-toast,400);display:flex;flex-direction:column;gap:0.5rem;pointer-events:none;',
    );
    document.body.append(stack);
  }
  return stack;
}

/** Imperative notification stack API. */
export const toast = {
  show(options: ToastShowOptions): BeToast {
    defineElement('be-toast', BeToast);
    const stack = ensureToastStack();
    const el = document.createElement('be-toast');
    el.style.pointerEvents = 'auto';
    el.tone = options.tone ?? 'info';
    el.heading = options.heading ?? '';
    el.message = options.message;
    el.duration = options.duration ?? 5000;
    el.addEventListener('be-dismiss', () => {
      queueMicrotask(() => el.remove());
    });
    stack.append(el);

    const politeness =
      el.tone === 'danger' || el.tone === 'warning' ? 'assertive' : 'polite';
    announce(
      el.heading ? `${el.heading}: ${el.message}` : el.message,
      politeness,
    );
    return el;
  },
};

declare global {
  interface HTMLElementTagNameMap {
    'be-toast': BeToast;
  }
}
