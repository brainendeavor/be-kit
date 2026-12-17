import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeCloseReason = 'escape' | 'backdrop' | 'close-button';

export interface BeRequestCloseDetail {
  reason: BeCloseReason;
}

/**
 * `<be-dialog>` is an accessible modal dialog built on native `<dialog>`
 * (`showModal()`), providing top-layer inertness, light-dismiss backdrop
 * option, focus restoration, and Flux-friendly cancelable `be-request-close`.
 *
 * @slot header - Optional custom header content (defaults to `heading` prop).
 * @slot - Main dialog body content.
 * @slot footer - Action buttons row.
 *
 * @fires {CustomEvent<BeRequestCloseDetail>} be-request-close - Cancelable event emitted before closing (`{ reason }`).
 * @fires {CustomEvent<undefined>} be-close - Emitted after the dialog closes.
 *
 * @csspart dialog - Native `<dialog>` element.
 * @csspart header - Header bar.
 * @csspart body - Scrollable body region.
 * @csspart footer - Footer actions region.
 */
export class BeDialog extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('dialog', 'lg', {
      borderColor: 'var(--be-border-strong)',
      mode: 'overlay',
      setPositionRelative: false,
    }),
    css`
      dialog {
        width: min(32rem, calc(100vw - 2rem));
        max-height: calc(100vh - 2rem);
        margin: auto;
        padding: 0;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-lg, 0.75rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        box-shadow: var(--be-shadow-lg);
        overflow: hidden;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: oklch(10% 0.01 255 / 0.55);
        backdrop-filter: blur(2px);
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-3, 0.75rem);
        padding: var(--be-space-4, 1rem) var(--be-space-5, 1.25rem);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .heading {
        margin: 0;
        font-size: var(--be-text-md, 1rem);
        font-weight: 600;
        line-height: var(--be-leading-tight, 1.25);
      }

      .close-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.75rem;
        min-height: 1.75rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
      }

      .close-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .body {
        padding: var(--be-space-5, 1.25rem);
        overflow-y: auto;
        flex: 1;
        font-size: var(--be-text-sm, 0.875rem);
      }

      .footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-5, 1.25rem);
        border-top: 1px solid var(--be-border-subtle);
        background: var(--be-surface-sunken);
      }
    `,
  ];

  private readonly titleId = createUniqueId('be-dlg-title');
  private previouslyFocused: HTMLElement | null = null;

  @query('dialog')
  private dialogEl?: HTMLDialogElement;

  /** Controls modal visibility (supports controlled Flux state). */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Accessible dialog title. */
  @property({ type: String })
  heading = '';

  /** Enables closing by clicking the backdrop (light dismiss). */
  @property({ type: Boolean, attribute: 'light-dismiss' })
  lightDismiss = true;

  /** Hides the top-right close button. */
  @property({ type: Boolean, attribute: 'hide-close' })
  hideClose = false;

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open')) {
      this.syncDialogState();
    }
  }

  private syncDialogState(): void {
    const dialog = this.dialogEl;
    if (!dialog) return;

    if (this.open) {
      if (!dialog.open) {
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      dialog.close();
      this.previouslyFocused?.focus();
      this.previouslyFocused = null;
      emitEvent(this, 'be-close');
    }
  }

  private requestClose(reason: BeCloseReason): void {
    const allowed = emitCancelableEvent<BeRequestCloseDetail>(this, 'be-request-close', {
      reason,
    });
    if (allowed) {
      this.open = false;
    }
  }

  private handleNativeCancel(event: Event): void {
    // Always intercept native Escape close so cancelable `be-request-close` decides.
    event.preventDefault();
    this.requestClose('escape');
  }

  private handleDialogClick(event: MouseEvent): void {
    if (!this.lightDismiss || event.target !== this.dialogEl) return;
    const rect = this.dialogEl.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) {
      this.requestClose('backdrop');
    }
  }

  override render() {
    return html`
      <dialog
        part="dialog"
        aria-labelledby=${this.heading ? this.titleId : ''}
        @cancel=${this.handleNativeCancel}
        @click=${this.handleDialogClick}
      >
        <div part="header" class="header">
          <slot name="header">
            <h2 id=${this.titleId} class="heading">${this.heading}</h2>
          </slot>
          ${this.hideClose
            ? null
            : html`
                <button
                  class="close-btn"
                  type="button"
                  aria-label="Close dialog"
                  @click=${() => this.requestClose('close-button')}
                >
                  ${unsafeSVG(getChromeIconSvgString('x', 16))}
                </button>
              `}
        </div>
        <div part="body" class="body">
          <slot></slot>
        </div>
        <div part="footer" class="footer">
          <slot name="footer"></slot>
        </div>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-dialog': BeDialog;
  }
}
