import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeSplitOrientation = 'horizontal' | 'vertical';

export interface BeSplitResizeDetail {
  position: number;
}

/**
 * `<be-split-pane>` is a keyboard- and pointer-accessible resizable split
 * container with min/max bounds and optional panel collapse.
 *
 * @slot start - First (left or top) pane.
 * @slot end - Second (right or bottom) pane.
 *
 * @fires {CustomEvent<BeSplitResizeDetail>} be-resize - Cancelable event emitted when divider position changes (`{ position }`).
 *
 * @csspart divider - Interactive `role="separator"` resize handle.
 */
export class BeSplitPane extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.container', 'md', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: block;
        width: 100%;
        height: 100%;
        min-height: 12rem;
      }

      .container {
        display: grid;
        width: 100%;
        height: 100%;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        overflow: hidden;
        background: var(--be-surface-bg);
      }

      .pane {
        min-width: 0;
        min-height: 0;
        overflow: auto;
      }

      .divider {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--be-border-subtle);
        touch-action: none;
        user-select: none;
      }

      :host([orientation='horizontal']) .divider,
      :host(:not([orientation])) .divider {
        cursor: col-resize;
        width: 8px;
      }

      :host([orientation='vertical']) .divider {
        cursor: row-resize;
        height: 8px;
      }

      .divider:hover,
      .divider:focus-visible {
        background: var(--be-accent-primary);
      }

      .grip {
        width: 2px;
        height: 1.5rem;
        border-radius: 9999px;
        background: var(--be-border-strong);
      }

      :host([orientation='vertical']) .grip {
        width: 1.5rem;
        height: 2px;
      }
    `,
  ];

  @property({ type: String, reflect: true })
  orientation: BeSplitOrientation = 'horizontal';

  /** Percentage [0..100] allocated to the `start` pane. */
  @property({ type: Number })
  position = 50;

  @property({ type: Number })
  min = 15;

  @property({ type: Number })
  max = 85;

  @property({ type: Boolean })
  collapsible = false;

  @property({ type: String })
  label = 'Resize panels';

  private lastNonZeroPosition = 50;

  private updatePosition(nextRaw: number): void {
    const clamped =
      this.collapsible && nextRaw <= 0
        ? 0
        : Math.max(this.min, Math.min(this.max, Math.round(nextRaw)));
    if (clamped === this.position) return;

    const allowed = emitCancelableEvent<BeSplitResizeDetail>(this, 'be-resize', {
      position: clamped,
    });
    if (allowed) {
      if (clamped > 0) this.lastNonZeroPosition = clamped;
      this.position = clamped;
    }
  }

  private handlePointerDown(event: PointerEvent): void {
    event.preventDefault();
    const rect = this.getBoundingClientRect();
    const horizontal = this.orientation !== 'vertical';

    const onMove = (e: PointerEvent) => {
      const ratio = horizontal
        ? ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100
        : ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      this.updatePosition(ratio);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const step = event.shiftKey ? 1 : 5;
    const horizontal = this.orientation !== 'vertical';

    switch (event.key) {
      case 'ArrowLeft':
        if (horizontal) {
          event.preventDefault();
          this.updatePosition(this.position - step);
        }
        break;
      case 'ArrowRight':
        if (horizontal) {
          event.preventDefault();
          this.updatePosition(this.position + step);
        }
        break;
      case 'ArrowUp':
        if (!horizontal) {
          event.preventDefault();
          this.updatePosition(this.position - step);
        }
        break;
      case 'ArrowDown':
        if (!horizontal) {
          event.preventDefault();
          this.updatePosition(this.position + step);
        }
        break;
      case 'Home':
        event.preventDefault();
        this.updatePosition(this.collapsible ? 0 : this.min);
        break;
      case 'End':
        event.preventDefault();
        this.updatePosition(this.max);
        break;
      case 'Enter':
        if (this.collapsible) {
          event.preventDefault();
          this.updatePosition(this.position === 0 ? this.lastNonZeroPosition : 0);
        }
        break;
      default:
        break;
    }
  }

  override render() {
    const horizontal = this.orientation !== 'vertical';
    const template = `${this.position}% 8px minmax(0, 1fr)`;
    const gridStyle = horizontal
      ? `grid-template-columns:${template}`
      : `grid-template-rows:${template}`;

    return html`
      <div class="container" style=${gridStyle}>
        <div class="pane"><slot name="start"></slot></div>
        <div
          part="divider"
          class="divider"
          role="separator"
          tabindex="0"
          aria-label=${this.label}
          aria-orientation=${horizontal ? 'vertical' : 'horizontal'}
          aria-valuemin=${this.collapsible ? 0 : this.min}
          aria-valuemax=${this.max}
          aria-valuenow=${this.position}
          @pointerdown=${this.handlePointerDown}
          @keydown=${this.handleKeyDown}
        >
          <span class="grip" aria-hidden="true"></span>
        </div>
        <div class="pane"><slot name="end"></slot></div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-split-pane': BeSplitPane;
  }
}
