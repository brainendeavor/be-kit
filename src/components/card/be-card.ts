import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-card>` is a surface container with optional header and footer regions.
 *
 * @slot header - Optional card header content.
 * @slot - Main card body content.
 * @slot footer - Optional card footer content.
 *
 * @csspart base - Outer card surface.
 * @csspart header - Header wrapper.
 * @csspart body - Body wrapper.
 * @csspart footer - Footer wrapper.
 */
export class BeCard extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.card', 'lg', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: block;
      }

      .card {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-lg, 0.75rem);
        corner-shape: var(--be-corner-shape, round);
        box-shadow: var(--be-shadow-sm);
        overflow: hidden;
      }

      :host([elevated]) .card {
        box-shadow: var(--be-shadow-md);
      }

      .header {
        padding: var(--be-space-4, 1rem) var(--be-space-5, 1.25rem);
        border-bottom: 1px solid var(--be-border-subtle);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-3, 0.75rem);
      }

      .body {
        padding: var(--be-space-5, 1.25rem);
        flex: 1;
      }

      :host([no-padding]) .body {
        padding: 0;
      }

      .footer {
        padding: var(--be-space-3, 0.75rem) var(--be-space-5, 1.25rem);
        border-top: 1px solid var(--be-border-subtle);
        background: var(--be-surface-sunken);
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--be-space-2, 0.5rem);
      }

      .header:not(.has-content),
      .footer:not(.has-content) {
        display: none;
      }
    `,
  ];

  /** Applies stronger elevation shadow. */
  @property({ type: Boolean, reflect: true })
  elevated = false;

  /** Removes default padding from the card body (useful for full-bleed tables). */
  @property({ type: Boolean, reflect: true, attribute: 'no-padding' })
  noPadding = false;

  private syncSlotPresence(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    const container = slot.parentElement;
    if (!container) return;
    const hasNodes = slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || (n.textContent?.trim().length ?? 0) > 0);
    container.classList.toggle('has-content', hasNodes);
  }

  override render() {
    return html`
      <div part="base" class="card">
        <div part="header" class="header">
          <slot name="header" @slotchange=${this.syncSlotPresence}></slot>
        </div>
        <div part="body" class="body">
          <slot></slot>
        </div>
        <div part="footer" class="footer">
          <slot name="footer" @slotchange=${this.syncSlotPresence}></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-card': BeCard;
  }
}
