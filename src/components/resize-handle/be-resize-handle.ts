import { LitElement, css, html } from 'lit';
import { property, state } from 'lit/decorators.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeResizeOrientation = 'vertical' | 'horizontal';
export type BeResizeEdge = 'start' | 'end' | 'auto';

export interface BeResizeStartDetail {
  size: number;
  orientation: BeResizeOrientation;
}

export interface BeResizeDetail {
  size: number;
  delta: number;
  orientation: BeResizeOrientation;
}

export interface BeResizeEndDetail {
  size: number;
  orientation: BeResizeOrientation;
}

/**
 * `<be-resize-handle>` is a standalone, accessible boundary slider bar
 * (`role="separator"`) that can be placed between sibling components in flex
 * or grid layouts—or bound to a CSS custom property via `css-var`—to resize
 * panels dynamically with pointer capture and keyboard controls.
 *
 * @fires {CustomEvent<BeResizeStartDetail>} be-resize-start - Emitted when a resize interaction begins (`{ size, orientation }`).
 * @fires {CustomEvent<BeResizeDetail>} be-resize - Cancelable event emitted as size changes (`{ size, delta, orientation }`).
 * @fires {CustomEvent<BeResizeEndDetail>} be-resize-end - Emitted when a resize interaction completes (`{ size, orientation }`).
 *
 * @csspart handle - Interactive `role="separator"` hit area and hairline track.
 * @csspart grip - Centered visual grip indicator.
 *
 * @cssprop --be-resize-handle-size - Thickness of the handle hit area (default `6px`).
 */
export class BeResizeHandle extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: flex;
        align-items: stretch;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        z-index: 2;
      }

      :host([orientation='vertical']),
      :host(:not([orientation])) {
        width: var(--be-resize-handle-size, 6px);
        min-height: 100%;
      }

      :host([orientation='horizontal']) {
        height: var(--be-resize-handle-size, 6px);
        width: 100%;
      }

      .handle {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        background: transparent;
        touch-action: none;
        user-select: none;
        transition: background-color 120ms ease;
      }

      /* Hairline boundary track */
      .handle::after {
        content: '';
        position: absolute;
        background: var(--be-border-subtle);
        transition: background-color 120ms ease;
      }

      :host([orientation='vertical']) .handle,
      :host(:not([orientation])) .handle {
        cursor: col-resize;
      }

      :host([orientation='vertical']) .handle::after,
      :host(:not([orientation])) .handle::after {
        top: 0;
        bottom: 0;
        left: 50%;
        width: 1px;
        transform: translateX(-50%);
      }

      :host([orientation='horizontal']) .handle {
        cursor: row-resize;
      }

      :host([orientation='horizontal']) .handle::after {
        left: 0;
        right: 0;
        top: 50%;
        height: 1px;
        transform: translateY(-50%);
      }

      .handle:hover,
      .handle:focus-visible,
      .handle[data-resizing='true'] {
        background: color-mix(in oklch, var(--be-accent-primary) 16%, transparent);
      }

      .handle:hover::after,
      .handle:focus-visible::after,
      .handle[data-resizing='true']::after {
        background: var(--be-accent-primary);
      }

      .grip {
        position: relative;
        z-index: 1;
        border-radius: 9999px;
        background: var(--be-border-strong);
        opacity: 0.7;
        transition: background-color 120ms ease, opacity 120ms ease;
      }

      :host([orientation='vertical']) .grip,
      :host(:not([orientation])) .grip {
        width: 2px;
        height: 1.5rem;
      }

      :host([orientation='horizontal']) .grip {
        width: 1.5rem;
        height: 2px;
      }

      .handle:hover .grip,
      .handle:focus-visible .grip,
      .handle[data-resizing='true'] .grip {
        background: var(--be-accent-primary);
        opacity: 1;
      }

      :host([disabled]) .handle {
        cursor: default;
        pointer-events: none;
        opacity: 0.45;
      }
    `,
  ];

  /** Bar orientation: `'vertical'` divides left/right panes, `'horizontal'` divides top/bottom panes. */
  @property({ type: String, reflect: true })
  orientation: BeResizeOrientation = 'vertical';

  /** Target panel to resize: `'previous'`, `'next'`, `'parent'`, or a CSS selector. */
  @property({ type: String })
  target = 'previous';

  /** Explicit JS element reference to resize (takes precedence over `target`). */
  @property({ attribute: false })
  targetElement: HTMLElement | null = null;

  /** Drag direction relative to target: `'end'`, `'start'`, or `'auto'` (infers `'start'` when `target="next"`). */
  @property({ type: String, reflect: true })
  edge: BeResizeEdge = 'auto';

  /** Optional CSS custom property name on the target to update (e.g. `--be-nav-width`). */
  @property({ type: String, attribute: 'css-var' })
  cssVar = '';

  /** Current panel size in pixels (auto-measured from target if omitted). */
  @property({ type: Number })
  value?: number;

  /** Minimum size in pixels. */
  @property({ type: Number })
  min = 120;

  /** Maximum size in pixels. */
  @property({ type: Number })
  max = 800;

  /** Keyboard arrow step in pixels (`Shift` uses a fine 4px step). */
  @property({ type: Number })
  step = 16;

  /** Optional default size in pixels restored on double-click or `Enter`. */
  @property({ type: Number, attribute: 'default-size' })
  defaultSize?: number;

  /** Disables pointer and keyboard resizing. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Accessible label for the `role="separator"` handle. */
  @property({ type: String })
  label = 'Resize panel';

  @state()
  private resizing = false;

  private resolveTarget(): HTMLElement | null {
    if (this.targetElement) return this.targetElement;
    if (this.target === 'previous') {
      return this.previousElementSibling instanceof HTMLElement ? this.previousElementSibling : null;
    }
    if (this.target === 'next') {
      return this.nextElementSibling instanceof HTMLElement ? this.nextElementSibling : null;
    }
    if (this.target === 'parent') {
      return this.parentElement;
    }
    const root = this.getRootNode();
    if (root instanceof Document || root instanceof ShadowRoot) {
      return root.querySelector<HTMLElement>(this.target);
    }
    return null;
  }

  private resolveEdge(): 'start' | 'end' {
    if (this.edge !== 'auto') return this.edge;
    return this.target === 'next' ? 'start' : 'end';
  }

  private measureCurrentSize(): number {
    if (this.value !== undefined && Number.isFinite(this.value)) {
      return Math.round(this.value);
    }
    const target = this.resolveTarget();
    if (target) {
      if (this.cssVar && typeof getComputedStyle === 'function') {
        const raw = getComputedStyle(target).getPropertyValue(this.cssVar).trim();
        if (raw.endsWith('px')) {
          const parsed = Number.parseFloat(raw);
          if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
        } else if (raw.endsWith('rem')) {
          const parsed = Number.parseFloat(raw);
          const rootSize =
            Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
          if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed * rootSize);
        }
      }
      const rect = target.getBoundingClientRect();
      const dim = this.orientation === 'horizontal' ? rect.height : rect.width;
      if (dim > 0) return Math.round(dim);
    }
    return this.defaultSize ?? this.min;
  }

  private applySize(nextRaw: number, previousSize: number): number {
    const clamped = Math.max(this.min, Math.min(this.max, Math.round(nextRaw)));
    if (clamped === previousSize) return previousSize;

    const allowed = emitCancelableEvent<BeResizeDetail>(this, 'be-resize', {
      size: clamped,
      delta: clamped - previousSize,
      orientation: this.orientation,
    });
    if (!allowed) return previousSize;

    this.value = clamped;
    const target = this.resolveTarget();
    if (target) {
      if (this.cssVar) {
        target.style.setProperty(this.cssVar, `${clamped}px`);
      } else if (this.orientation === 'horizontal') {
        target.style.height = `${clamped}px`;
      } else {
        target.style.width = `${clamped}px`;
      }
    }
    return clamped;
  }

  private handlePointerDown(event: PointerEvent): void {
    if (this.disabled || event.button !== 0) return;
    event.preventDefault();

    const handleEl = event.currentTarget as HTMLElement | null;
    try {
      handleEl?.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore synthetic PointerEvents without active pointerId
    }

    const isHorizontal = this.orientation === 'horizontal';
    const sign = this.resolveEdge() === 'start' ? -1 : 1;
    const startPos = isHorizontal ? event.clientY : event.clientX;
    const startSize = this.measureCurrentSize();
    let currentSize = startSize;

    this.resizing = true;
    emitEvent<BeResizeStartDetail>(this, 'be-resize-start', {
      size: startSize,
      orientation: this.orientation,
    });

    const onMove = (e: PointerEvent) => {
      const delta = ((isHorizontal ? e.clientY : e.clientX) - startPos) * sign;
      currentSize = this.applySize(startSize + delta, currentSize);
    };

    const onUp = (e: PointerEvent) => {
      this.resizing = false;
      try {
        handleEl?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if capture was already released
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      emitEvent<BeResizeEndDetail>(this, 'be-resize-end', {
        size: currentSize,
        orientation: this.orientation,
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  private handleDoubleClick(): void {
    if (this.disabled || this.defaultSize === undefined) return;
    const startSize = this.measureCurrentSize();
    emitEvent<BeResizeStartDetail>(this, 'be-resize-start', {
      size: startSize,
      orientation: this.orientation,
    });
    const nextSize = this.applySize(this.defaultSize, startSize);
    emitEvent<BeResizeEndDetail>(this, 'be-resize-end', {
      size: nextSize,
      orientation: this.orientation,
    });
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (this.disabled) return;
    const isHorizontal = this.orientation === 'horizontal';
    const sign = this.resolveEdge() === 'start' ? -1 : 1;
    const stepSize = event.shiftKey ? 4 : this.step;
    const currentSize = this.measureCurrentSize();
    let targetSize: number | null = null;

    switch (event.key) {
      case 'ArrowLeft':
        if (!isHorizontal) targetSize = currentSize - stepSize * sign;
        break;
      case 'ArrowRight':
        if (!isHorizontal) targetSize = currentSize + stepSize * sign;
        break;
      case 'ArrowUp':
        if (isHorizontal) targetSize = currentSize - stepSize * sign;
        break;
      case 'ArrowDown':
        if (isHorizontal) targetSize = currentSize + stepSize * sign;
        break;
      case 'Home':
        targetSize = this.min;
        break;
      case 'End':
        targetSize = this.max;
        break;
      case 'Enter':
        if (this.defaultSize !== undefined) targetSize = this.defaultSize;
        break;
      default:
        return;
    }

    if (targetSize === null) return;
    event.preventDefault();
    emitEvent<BeResizeStartDetail>(this, 'be-resize-start', {
      size: currentSize,
      orientation: this.orientation,
    });
    const nextSize = this.applySize(targetSize, currentSize);
    emitEvent<BeResizeEndDetail>(this, 'be-resize-end', {
      size: nextSize,
      orientation: this.orientation,
    });
  }

  override render() {
    const ariaNow = this.value ?? this.defaultSize ?? this.min;
    return html`
      <div
        part="handle"
        class="handle"
        role="separator"
        tabindex=${this.disabled ? -1 : 0}
        aria-label=${this.label}
        aria-orientation=${this.orientation}
        aria-valuemin=${this.min}
        aria-valuemax=${this.max}
        aria-valuenow=${ariaNow}
        aria-disabled=${this.disabled ? 'true' : 'false'}
        data-resizing=${this.resizing ? 'true' : 'false'}
        @pointerdown=${this.handlePointerDown}
        @dblclick=${this.handleDoubleClick}
        @keydown=${this.handleKeyDown}
      >
        <span part="grip" class="grip" aria-hidden="true"></span>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-resize-handle': BeResizeHandle;
  }
}
