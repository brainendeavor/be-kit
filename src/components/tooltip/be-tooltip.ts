import { LitElement, css, html } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import type { BePlacement } from '../../internal/anchor-fallback.js';
import { createUniqueId } from '../../internal/aria.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-tooltip>` displays a non-interactive text hint anchored to its slotted
 * trigger on hover or keyboard focus, dismissible via Escape (WCAG 1.4.13).
 *
 * @slot - Trigger element.
 * @csspart surface - Floating tooltip bubble (`role="tooltip"`).
 */
export class BeTooltip extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-block;
      }

      .trigger-wrap {
        display: inline-flex;
        anchor-name: --be-tooltip-anchor;
      }

      .surface {
        margin: 0;
        padding: 0.25rem 0.5rem;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-text-primary);
        color: var(--be-surface-bg);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        line-height: 1.3;
        max-width: 18rem;
        border: 1px solid transparent;
        box-shadow: var(--be-shadow-sm);
        pointer-events: none;
      }

      @supports not (corner-shape: bevel) {
        .surface {
          clip-path: var(--be-clip-sm, none);
        }
      }

      @supports (position-anchor: --be-tooltip-anchor) {
        .surface {
          position: fixed;
          position-anchor: --be-tooltip-anchor;
          position-try-fallbacks: flip-block, flip-inline;
          inset: auto;
        }

        :host([placement='top']) .surface,
        :host(:not([placement])) .surface {
          position-area: top;
          margin-bottom: 0.375rem;
        }

        :host([placement='bottom']) .surface {
          position-area: bottom;
          margin-top: 0.375rem;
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

      @media (forced-colors: active) {
        .surface {
          border-color: CanvasText;
        }
      }
    `,
  ];

  private readonly tooltipId = createUniqueId('be-tooltip');

  @query('.trigger-wrap')
  private triggerWrapEl?: HTMLElement;

  @query('.surface')
  private surfaceEl?: HTMLElement;

  private cleanupFallback?: () => void;

  /** Tooltip text content. */
  @property({ type: String })
  content = '';

  /** Preferred placement relative to the trigger. */
  @property({ type: String, reflect: true })
  placement: BePlacement = 'top';

  /** Disables showing the tooltip. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  @state()
  private visible = false;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.cleanupFallback?.();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('visible') || changed.has('placement')) {
      void this.syncTooltipPopover();
    }
  }

  private async syncTooltipPopover(): Promise<void> {
    const surface = this.surfaceEl;
    if (!surface) return;

    this.cleanupFallback?.();
    this.cleanupFallback = undefined;

    if (this.visible && !this.disabled && this.content) {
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
        if (this.visible && this.triggerWrapEl && this.surfaceEl) {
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
        // Ignore
      }
    }
  }

  private show(): void {
    if (this.disabled || !this.content) return;
    this.visible = true;
  }

  private hide(): void {
    this.visible = false;
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.visible) {
      this.hide();
    }
  }

  override render() {
    return html`
      <span
        class="trigger-wrap"
        aria-describedby=${this.visible ? this.tooltipId : ''}
        @mouseenter=${this.show}
        @mouseleave=${this.hide}
        @focusin=${this.show}
        @focusout=${this.hide}
        @keydown=${this.handleKeyDown}
      >
        <slot></slot>
      </span>
      <div
        part="surface"
        id=${this.tooltipId}
        class="surface"
        role="tooltip"
        popover="manual"
        ?hidden=${!this.visible}
      >
        ${this.content}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-tooltip': BeTooltip;
  }
}
