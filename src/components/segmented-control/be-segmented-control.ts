import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeSegmentedChangeDetail {
  value: string;
}

/**
 * `<be-segment>` represents an option inside `<be-segmented-control>`.
 *
 * @slot - Label or icon content for the segment.
 * @csspart button - Interactive segment button.
 * @csspart count - Optional numeric count pill.
 */
export class BeSegment extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
      }

      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.375rem;
        min-height: var(--_seg-h, var(--be-control-height-sm, 1.75rem));
        min-width: 1.75rem;
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid transparent;
        border-radius: calc(var(--be-radius-subtle, 0.25rem) - 1px);
        background: transparent;
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
      }

      button:hover:not(:disabled) {
        color: var(--be-text-primary);
        background: var(--be-surface-hover);
      }

      :host([selected]) button {
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        border-color: var(--be-border-strong);
        font-weight: 600;
        box-shadow: var(--be-shadow-xs, 0 1px 2px oklch(10% 0.01 255 / 0.08));
      }

      button:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .count {
        font-variant-numeric: tabular-nums;
        font-size: 0.6875rem;
        padding: 0 0.375rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-sunken);
        color: var(--be-text-muted);
      }

      :host([selected]) .count {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = '';

  @property({ type: Boolean, reflect: true })
  selected = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Optional count badge displayed beside the label. */
  @property({ type: String })
  count = '';

  /** Accessible label for icon-only segments. */
  @property({ type: String, attribute: 'aria-label' })
  ariaLabelText = '';

  focusSegment(): void {
    this.renderRoot.querySelector('button')?.focus();
  }

  override render() {
    return html`
      <button
        part="button"
        type="button"
        role="radio"
        aria-checked=${this.selected ? 'true' : 'false'}
        aria-label=${this.ariaLabelText || nothing}
        tabindex=${this.selected ? 0 : -1}
        ?disabled=${this.disabled}
      >
        <slot></slot>
        ${this.count !== ''
          ? html`<span part="count" class="count">${this.count}</span>`
          : nothing}
      </button>
    `;
  }
}

/**
 * `<be-segmented-control>` renders a single-selection segmented pill bar or
 * view-mode toggle group with keyboard arrow navigation and cancelable `be-change`.
 *
 * @slot - `<be-segment>` items.
 * @fires {CustomEvent<BeSegmentedChangeDetail>} be-change - Cancelable event emitted when the selected segment changes (`{ value }`).
 * @csspart base - Outer radiogroup track.
 */
export class BeSegmentedControl extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        max-width: 100%;
        --_seg-h: var(--be-control-height-sm, 1.75rem);
      }

      :host([size='md']) {
        --_seg-h: var(--be-control-height-md, 2.125rem);
      }

      .base {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.125rem;
        max-width: 100%;
        padding: 0.1875rem;
        background: var(--be-surface-sunken);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.25rem);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = '';

  @property({ type: String, reflect: true })
  size: 'sm' | 'md' = 'sm';

  @property({ type: String })
  label = 'Options';

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value')) {
      this.syncSegments();
    }
  }

  private getSegments(): BeSegment[] {
    return Array.from(this.children).filter(
      (el): el is BeSegment => el.tagName === 'BE-SEGMENT',
    );
  }

  private syncSegments(): void {
    const segs = this.getSegments();
    const activeVal = this.value || segs.find((s) => !s.disabled)?.value || '';
    for (const seg of segs) {
      seg.selected = seg.value === activeVal;
    }
  }

  private selectSegment(seg: BeSegment, focus = false): void {
    if (seg.disabled || seg.value === this.value) return;
    const allowed = emitCancelableEvent<BeSegmentedChangeDetail>(this, 'be-change', {
      value: seg.value,
    });
    if (allowed) {
      this.value = seg.value;
      this.syncSegments();
      if (focus) seg.focusSegment();
    }
  }

  private handleClick(event: MouseEvent): void {
    const seg = (event.target as HTMLElement | null)?.closest('be-segment') as BeSegment | null;
    if (seg) {
      this.selectSegment(seg);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const segs = this.getSegments().filter((s) => !s.disabled);
    if (segs.length === 0) return;
    const currentIdx = Math.max(
      0,
      segs.findIndex((s) => s.selected),
    );
    let nextIdx = currentIdx;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIdx = (currentIdx + 1) % segs.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIdx = (currentIdx - 1 + segs.length) % segs.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = segs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    this.selectSegment(segs[nextIdx]!, true);
  }

  override render() {
    return html`
      <div
        part="base"
        class="base"
        role="radiogroup"
        aria-label=${this.label}
        @click=${this.handleClick}
        @keydown=${this.handleKeyDown}
      >
        <slot @slotchange=${this.syncSegments}></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-segmented-control': BeSegmentedControl;
    'be-segment': BeSegment;
  }
}
