import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeKvListLayout = 'horizontal' | 'stacked';

/**
 * `<be-kv-list>` renders a structured key-value inspector list for detail
 * drawers, span inspectors, and metadata panels. Compose with `<be-kv-item>`.
 *
 * @slot - `<be-kv-item>` children.
 *
 * @csspart list - Outer `role="list"` container.
 *
 * @cssprop --be-kv-label-width - Fixed width of the label column in `horizontal` layout (default `9rem`).
 * @cssprop --be-kv-gap - Horizontal gap between label and value columns (default `var(--be-space-3, 0.75rem)`).
 */
export class BeKvList extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
        --_kv-columns: var(--be-kv-label-width, 9rem) minmax(0, 1fr);
        --_kv-gap: var(--be-kv-gap, var(--be-space-3, 0.75rem));
        --_kv-row-gap: 0.125rem;
        --_kv-border: 1px solid var(--be-border-subtle);
      }

      :host([layout='stacked']) {
        --_kv-columns: minmax(0, 1fr);
        --_kv-row-gap: 0.25rem;
      }

      :host([borderless]) {
        --_kv-border: none;
      }

      .list {
        display: flex;
        flex-direction: column;
      }
    `,
  ];

  /** Key-value layout direction (`'horizontal'` two-column grid or `'stacked'`). */
  @property({ type: String, reflect: true })
  layout: BeKvListLayout = 'horizontal';

  /** Hides divider lines between `<be-kv-item>` rows. */
  @property({ type: Boolean, reflect: true })
  borderless = false;

  override render() {
    return html`
      <div part="list" class="list" role="list">
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-kv-list': BeKvList;
  }
}
