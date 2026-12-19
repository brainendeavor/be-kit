import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import type { BePlacement } from '../../internal/anchor-fallback.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BePopoverTrigger = 'click' | 'hover';

export interface BeOpenChangeDetail {
  open: boolean;
}

/**
 * `<be-popover>` renders an anchored floating surface in the browser top layer
 * using the native Popover API + CSS Anchor Positioning (with an isolated
 * lazy-loaded fallback for pre-Baseline 2026 browsers).
 *
 * @slot trigger - Interactive element that toggles the popover.
 * @slot - Floating popover body content.
 *
 * @fires {CustomEvent<BeOpenChangeDetail>} be-open-change - Cancelable event emitted when open state changes (`{ open }`).
 *
 * @csspart trigger - Trigger slot wrapper (CSS anchor source).
 * @csspart surface - Floating popover surface.
 */
export class BePopover extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.surface', 'md', {
      borderColor: 'var(--be-border-strong)',
      setPositionRelative: false,
    }),
    css`
      :host {
        display: inline-block;
      }

      .trigger-wrap {
        display: inline-flex;
        anchor-name: --be-popover-anchor;
      }

      .surface {
        margin: 0;
        padding: var(--be-space-3, 0.75rem);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        box-shadow: var(--be-shadow-md);
        max-width: min(24rem, calc(100vw - 1rem));
        overflow: visible;
      }

      @supports (position-anchor: --be-popover-anchor) {
        .surface {
          position: fixed;
          position-anchor: --be-popover-anchor;
          position-try-fallbacks: flip-block, flip-inline;
          inset: auto;
        }

        :host([placement='bottom']) .surface,
        :host(:not([placement])) .surface {
          position-area: bottom;
          margin-top: 0.375rem;
        }

        :host([placement='bottom-start']) .surface {
          position-area: bottom span-right;
          margin-top: 0.375rem;
        }

        :host([placement='bottom-end']) .surface {
          position-area: bottom span-left;
          margin-top: 0.375rem;
        }

        :host([placement='top']) .surface {
          position-area: top;
          margin-bottom: 0.375rem;
        }

        :host([placement='top-start']) .surface {
          position-area: top span-right;
          margin-bottom: 0.375rem;
        }

        :host([placement='top-end']) .surface {
          position-area: top span-left;
          margin-bottom: 0.375rem;
        }

        :host([placement='left']) .surface {
          position-area: left;
          margin-right: 0.375rem;
        }

        :host([placement='right']) .surface {
          position-area: right;
          margin-left: 0.375rem;
        }
      }
    `,
  ];

  @query('.trigger-wrap')
  private triggerWrapEl?: HTMLElement;

  @query('.surface')
  private surfaceEl?: HTMLElement;

  private cleanupFallback?: () => void;
  private openTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;
  private pinned = false;

  /** Controls open state (supports Flux controlled mode). */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Interaction trigger (`'click'` or `'hover'` with grace period and click-to-pin). */
  @property({ type: String, reflect: true })
  trigger: BePopoverTrigger = 'click';

  /** Delay in milliseconds before opening on hover (when `trigger="hover"`). */
  @property({ type: Number, attribute: 'hover-delay' })
  hoverDelay = 120;

  /** Grace period in milliseconds before closing after pointer leaves (when `trigger="hover"`). */
  @property({ type: Number, attribute: 'close-delay' })
  closeDelay = 300;

  /** Preferred floating placement. */
  @property({ type: String, reflect: true })
  placement: BePlacement = 'bottom-start';

  /** Closes when clicking outside the trigger and surface. */
  @property({ type: Boolean, attribute: 'close-on-outside-click' })
  closeOnOutsideClick = true;

  /** Closes when pressing Escape. */
  @property({ type: Boolean, attribute: 'close-on-escape' })
  closeOnEscape = true;

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('pointerdown', this.handleOutsidePointer);
    document.addEventListener('keydown', this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('pointerdown', this.handleOutsidePointer);
    document.removeEventListener('keydown', this.handleKeyDown);
    this.clearTimers();
    this.cleanupFallback?.();
  }

  private clearTimers(): void {
    if (this.openTimer) {
      clearTimeout(this.openTimer);
      this.openTimer = undefined;
    }
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open') || changed.has('placement')) {
      void this.syncPopoverState();
    }
  }

  private async syncPopoverState(): Promise<void> {
    const surface = this.surfaceEl;
    if (!surface) return;

    this.cleanupFallback?.();
    this.cleanupFallback = undefined;

    if (this.open) {
      if (typeof surface.showPopover === 'function') {
        try {
          if (!surface.matches(':popover-open')) {
            surface.showPopover();
          }
        } catch {
          // Ignore if already open or detached.
        }
      }

      const supportsAnchor =
        typeof CSS !== 'undefined' && CSS.supports('position-anchor', '--a');
      if (!supportsAnchor && this.triggerWrapEl) {
        const { attachAnchorFallback } = await import('../../internal/anchor-fallback.js');
        if (this.open && this.triggerWrapEl && this.surfaceEl) {
          this.cleanupFallback = attachAnchorFallback(
            this.triggerWrapEl,
            this.surfaceEl,
            this.placement,
          );
        }
      }
    } else if (typeof surface.hidePopover === 'function') {
      try {
        if (surface.matches(':popover-open')) {
          surface.hidePopover();
        }
      } catch {
        // Ignore if already closed.
      }
    }
  }

  private requestOpenChange(next: boolean, restoreFocus = false): void {
    if (next === this.open) return;
    const allowed = emitCancelableEvent<BeOpenChangeDetail>(this, 'be-open-change', {
      open: next,
    });
    if (allowed) {
      this.open = next;
      if (!next && restoreFocus) {
        const trigger = this.querySelector<HTMLElement>('[slot="trigger"]');
        trigger?.focus();
      }
    }
  }

  private handleTriggerClick(): void {
    this.clearTimers();
    if (this.trigger === 'hover') {
      if (this.open && this.pinned) {
        this.pinned = false;
        this.requestOpenChange(false);
      } else {
        this.pinned = true;
        this.requestOpenChange(true);
      }
      return;
    }
    this.requestOpenChange(!this.open);
  }

  private handleHoverEnter(): void {
    if (this.trigger !== 'hover') return;
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
    if (!this.open && !this.openTimer) {
      this.openTimer = setTimeout(() => {
        this.openTimer = undefined;
        this.requestOpenChange(true);
      }, Math.max(0, this.hoverDelay));
    }
  }

  private handleHoverLeave(): void {
    if (this.trigger !== 'hover' || this.pinned) return;
    if (this.openTimer) {
      clearTimeout(this.openTimer);
      this.openTimer = undefined;
    }
    if (this.open && !this.closeTimer) {
      this.closeTimer = setTimeout(() => {
        this.closeTimer = undefined;
        this.requestOpenChange(false);
      }, Math.max(0, this.closeDelay));
    }
  }

  private readonly handleOutsidePointer = (event: PointerEvent): void => {
    if (!this.open || !this.closeOnOutsideClick) return;
    if (!event.composedPath().includes(this)) {
      this.pinned = false;
      this.clearTimers();
      this.requestOpenChange(false);
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || !this.closeOnEscape || event.key !== 'Escape') return;
    event.preventDefault();
    this.pinned = false;
    this.clearTimers();
    this.requestOpenChange(false, true);
  };

  override render() {
    return html`
      <span
        part="trigger"
        class="trigger-wrap"
        @click=${this.handleTriggerClick}
        @pointerenter=${this.handleHoverEnter}
        @pointerleave=${this.handleHoverLeave}
      >
        <slot name="trigger"></slot>
      </span>
      <div
        part="surface"
        class="surface"
        popover="manual"
        ?hidden=${!this.open}
        @pointerenter=${this.handleHoverEnter}
        @pointerleave=${this.handleHoverLeave}
      >
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-popover': BePopover;
  }
}
