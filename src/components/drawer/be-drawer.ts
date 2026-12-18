import { LitElement, css, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';
import type { BeCloseReason, BeRequestCloseDetail } from '../dialog/be-dialog.js';

export type BeDrawerPlacement = 'right' | 'left';

export interface BeDrawerResizeDetail {
  width: number;
}

/**
 * `<be-drawer>` is a slide-over side panel built on native `<dialog>`
 * (`showModal()`) for dashboard detail views, filters, and inspectors.
 *
 * @slot header - Optional custom header content (defaults to `heading`).
 * @slot - Scrollable drawer body content.
 * @slot footer - Optional sticky footer actions.
 *
 * @fires {CustomEvent<BeRequestCloseDetail>} be-request-close - Cancelable event emitted before closing (`{ reason }`).
 * @fires {CustomEvent<undefined>} be-close - Emitted after the drawer closes.
 * @fires {CustomEvent<BeDrawerResizeDetail>} be-resize - Cancelable event emitted when the drawer width is resized (`{ width }`).
 *
 * @csspart dialog - Native `<dialog>` panel.
 * @csspart resizer - Interactive inner-edge resize handle when `resizable` is enabled.
 * @cssprop --be-drawer-width - Width of the drawer (default `min(28rem, 100vw)`).
 */
export class BeDrawer extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      dialog {
        position: fixed;
        inset: 0 0 0 auto;
        width: var(--be-drawer-width, min(28rem, 100vw));
        height: 100dvh;
        max-width: 100vw;
        max-height: 100dvh;
        margin: 0;
        padding: 0;
        border: 0;
        border-left: 1px solid var(--be-border-strong);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        box-shadow: var(--be-shadow-lg);
      }

      :host([placement='left']) dialog {
        inset: 0 auto 0 0;
        border-left: 0;
        border-right: 1px solid var(--be-border-strong);
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: oklch(10% 0.01 255 / 0.45);
      }

      .resizer {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        width: 6px;
        cursor: col-resize;
        touch-action: none;
        user-select: none;
        z-index: 2;
        transition: background-color 120ms ease;
      }

      :host([placement='left']) .resizer {
        left: auto;
        right: 0;
      }

      .resizer:hover,
      .resizer:focus-visible,
      .resizer[data-resizing='true'] {
        background: var(--be-accent-primary);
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

  private readonly titleId = createUniqueId('be-drawer-title');
  private previouslyFocused: HTMLElement | null = null;

  @query('dialog')
  private dialogEl?: HTMLDialogElement;

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String })
  heading = '';

  @property({ type: String, reflect: true })
  placement: BeDrawerPlacement = 'right';

  @property({ type: Boolean, attribute: 'light-dismiss' })
  lightDismiss = true;

  /** Enables an interactive inner-edge slider bar to dynamically resize the drawer width. */
  @property({ type: Boolean, reflect: true })
  resizable = false;

  /** Minimum drawer width in pixels when `resizable` is enabled. */
  @property({ type: Number, attribute: 'min-width' })
  minWidth = 280;

  /** Maximum drawer width in pixels when `resizable` is enabled. */
  @property({ type: Number, attribute: 'max-width' })
  maxWidth = 960;

  @state()
  private resizing = false;

  @state()
  private currentWidth = 448;

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open')) {
      this.syncState();
    }
  }

  private syncState(): void {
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
    event.preventDefault();
    this.requestClose('escape');
  }

  private handleClick(event: MouseEvent): void {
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

  private applyDrawerWidth(nextRaw: number): void {
    const clamped = Math.max(this.minWidth, Math.min(this.maxWidth, Math.round(nextRaw)));
    if (clamped === this.currentWidth) return;
    const allowed = emitCancelableEvent<BeDrawerResizeDetail>(this, 'be-resize', {
      width: clamped,
    });
    if (allowed) {
      this.currentWidth = clamped;
      this.style.setProperty('--be-drawer-width', `${clamped}px`);
    }
  }

  private handleResizePointerDown(event: PointerEvent): void {
    if (!this.resizable || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handleEl = event.currentTarget as HTMLElement | null;
    try {
      handleEl?.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore synthetic events
    }

    const startWidth = Math.round(this.dialogEl?.getBoundingClientRect().width || this.currentWidth);
    this.currentWidth = startWidth;
    const startX = event.clientX;
    const sign = this.placement === 'left' ? 1 : -1;
    this.resizing = true;

    const onMove = (e: PointerEvent) => {
      this.applyDrawerWidth(startWidth + (e.clientX - startX) * sign);
    };

    const onUp = (e: PointerEvent) => {
      this.resizing = false;
      try {
        handleEl?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  private handleResizeKeyDown(event: KeyboardEvent): void {
    if (!this.resizable) return;
    const step = event.shiftKey ? 4 : 16;
    const sign = this.placement === 'left' ? 1 : -1;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.applyDrawerWidth(this.currentWidth - step * sign);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.applyDrawerWidth(this.currentWidth + step * sign);
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.applyDrawerWidth(this.minWidth);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.applyDrawerWidth(this.maxWidth);
    }
  }

  override render() {
    return html`
      <dialog
        part="dialog"
        aria-labelledby=${this.heading ? this.titleId : ''}
        @cancel=${this.handleNativeCancel}
        @click=${this.handleClick}
      >
        ${this.resizable
          ? html`
              <div
                part="resizer"
                class="resizer"
                role="separator"
                tabindex="0"
                aria-label="Resize drawer"
                aria-orientation="vertical"
                aria-valuemin=${this.minWidth}
                aria-valuemax=${this.maxWidth}
                aria-valuenow=${this.currentWidth}
                data-resizing=${this.resizing ? 'true' : 'false'}
                @pointerdown=${this.handleResizePointerDown}
                @keydown=${this.handleResizeKeyDown}
              ></div>
            `
          : nothing}
        <div part="header" class="header">
          <slot name="header">
            <h2 id=${this.titleId} class="heading">${this.heading}</h2>
          </slot>
          <button
            class="close-btn"
            type="button"
            aria-label="Close drawer"
            @click=${() => this.requestClose('close-button')}
          >
            ${unsafeSVG(getChromeIconSvgString('x', 16))}
          </button>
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
    'be-drawer': BeDrawer;
  }
}
