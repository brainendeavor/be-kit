import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-empty-state>` presents a structured placeholder when a view, table, or
 * search result has no data to display.
 *
 * @slot icon - Optional decorative illustration or `<be-icon>`.
 * @slot - Optional extra body content.
 * @slot action - Optional call-to-action button(s).
 *
 * @csspart base - Outer centered container.
 * @csspart icon - Icon wrapper.
 * @csspart heading - Heading text.
 * @csspart description - Secondary description text.
 * @csspart actions - Action buttons wrapper.
 */
export class BeEmptyState extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: var(--be-space-8, 2rem) var(--be-space-4, 1rem);
        gap: var(--be-space-2, 0.5rem);
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.75rem;
        height: 2.75rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-sunken);
        color: var(--be-text-muted);
        margin-bottom: var(--be-space-1, 0.25rem);
      }

      .heading {
        margin: 0;
        font-size: var(--be-text-md, 1rem);
        font-weight: 600;
        color: var(--be-text-primary);
      }

      .description {
        margin: 0;
        max-width: 28rem;
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-muted);
      }

      .actions {
        margin-top: var(--be-space-2, 0.5rem);
        display: flex;
        flex-wrap: wrap;
        gap: var(--be-space-2, 0.5rem);
        justify-content: center;
      }
    `,
  ];

  /** Primary empty-state heading. */
  @property({ type: String })
  heading = 'No results';

  /** Optional explanatory copy. */
  @property({ type: String })
  description = '';

  override render() {
    return html`
      <div part="base" class="empty">
        <div part="icon" class="icon" aria-hidden="true">
          <slot name="icon"></slot>
        </div>
        <h3 part="heading" class="heading">${this.heading}</h3>
        ${this.description
          ? html`<p part="description" class="description">${this.description}</p>`
          : null}
        <slot></slot>
        <div part="actions" class="actions">
          <slot name="action"></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-empty-state': BeEmptyState;
  }
}
