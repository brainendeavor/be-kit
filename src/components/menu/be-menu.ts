import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import type { BePlacement } from '../../internal/anchor-fallback.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { RovingTabindexController } from '../../internal/roving-tabindex.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import type { BeMenuItem } from './be-menu-item.js';

export interface BeMenuSelectDetail {
  value: string;
}

/**
 * `<be-menu>` is a semantic ARIA `role="menu"` action dropdown built on
 * Popover API + CSS Anchor Positioning (with lazy fallback), roving tabindex,
 * type-ahead search, and focus restoration.
 *
 * @slot trigger - Trigger button element.
 * @slot - `<be-menu-item>` and `<be-menu-divider>` children.
 *
 * @fires {CustomEvent<BeMenuSelectDetail>} be-menu-select - Emitted when an enabled menu item is activated (`{ value }`).
 * @fires {CustomEvent<{ open: boolean }>} be-open-change - Cancelable event emitted when menu opens or closes (`{ open }`).
 */
export class BeMenu extends LitElement {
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
        anchor-name: --be-menu-anchor;
      }

      .surface {
        margin: 0;
        min-width: 11rem;
        padding: var(--be-space-1, 0.25rem);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        box-shadow: var(--be-shadow-md);
      }

      @supports (position-anchor: --be-menu-anchor) {
        .surface {
          position: fixed;
          position-anchor: --be-menu-anchor;
          position-try-fallbacks: flip-block, flip-inline;
          inset: auto;
        }

        :host([placement='bottom-start']) .surface,
        :host(:not([placement])) .surface {
          position-area: bottom span-right;
          margin-top: 0.25rem;
        }

        :host([placement='bottom-end']) .surface {
          position-area: bottom span-left;
          margin-top: 0.25rem;
        }

        :host([placement='top-start']) .surface {
          position-area: top span-right;
          margin-bottom: 0.25rem;
        }

        :host([placement='top-end']) .surface {
          position-area: top span-left;
          margin-bottom: 0.25rem;
        }
      }
    `,
  ];

  @query('.trigger-wrap')
  private triggerWrapEl?: HTMLElement;

  @query('.surface')
  private surfaceEl?: HTMLElement;

  private cleanupFallback?: () => void;
  private readonly roving: RovingTabindexController;

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: String, reflect: true })
  placement: BePlacement = 'bottom-start';

  @property({ type: String })
  label = 'Actions';

  constructor() {
    super();
    this.roving = new RovingTabindexController(this, {
      getItems: () => this.getItems(),
      orientation: 'vertical',
      loop: true,
      typeahead: true,
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('pointerdown', this.handleOutsidePointer);
    this.addEventListener('keydown', this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('pointerdown', this.handleOutsidePointer);
    this.removeEventListener('keydown', this.handleKeyDown);
    this.cleanupFallback?.();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open') || changed.has('placement')) {
      void this.syncMenuState();
    }
  }

  private getItems(): BeMenuItem[] {
    return Array.from(this.children).filter(
      (el): el is BeMenuItem => el.tagName.toLowerCase() === 'be-menu-item',
    );
  }

  private async syncMenuState(): Promise<void> {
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
          // Ignore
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

      this.roving.setActive(0, true);
    } else if (typeof surface.hidePopover === 'function') {
      try {
        if (surface.matches(':popover-open')) {
          surface.hidePopover();
        }
      } catch {
        // Ignore
      }
    }
  }

  private setOpen(next: boolean, restoreFocus = false): void {
    if (next === this.open) return;
    const allowed = emitCancelableEvent(this, 'be-open-change', { open: next });
    if (allowed) {
      this.open = next;
      if (!next && restoreFocus) {
        this.querySelector<HTMLElement>('[slot="trigger"]')?.focus();
      }
    }
  }

  private activateItem(item: BeMenuItem): void {
    if (item.disabled) return;
    const value = item.value || item.textContent?.trim() || '';
    emitEvent<BeMenuSelectDetail>(this, 'be-menu-select', { value });
    this.setOpen(false, true);
  }

  private handleTriggerClick(): void {
    this.setOpen(!this.open);
  }

  private handleMenuClick(event: MouseEvent): void {
    const item = (event.target as HTMLElement | null)?.closest('be-menu-item') as BeMenuItem | null;
    if (!item || item.parentElement !== this) return;
    this.activateItem(item);
  }

  private readonly handleOutsidePointer = (event: PointerEvent): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) {
      this.setOpen(false);
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.setOpen(false, true);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const item = (event.target as HTMLElement | null)?.closest('be-menu-item') as BeMenuItem | null;
      if (item && item.parentElement === this) {
        event.preventDefault();
        this.activateItem(item);
      }
    }
  };

  override render() {
    return html`
      <span class="trigger-wrap" @click=${this.handleTriggerClick}>
        <slot name="trigger"></slot>
      </span>
      <div
        part="surface"
        class="surface"
        role="menu"
        aria-label=${this.label}
        popover="manual"
        ?hidden=${!this.open}
        @click=${this.handleMenuClick}
      >
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-menu': BeMenu;
  }
}
