import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-nav-group>` groups related `<be-nav-item>` elements under an optional
 * section heading inside `<be-app-shell>`.
 *
 * @slot - `<be-nav-item>` children.
 * @csspart heading - Section heading label.
 */
export class BeNavGroup extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      .heading {
        padding: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--be-text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      :host([collapsed]) .heading {
        height: 1px;
        padding: 0;
        margin: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        background: var(--be-border-subtle);
        color: transparent;
        overflow: hidden;
      }

      .items {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
      }
    `,
  ];

  /** Section heading text. */
  @property({ type: String })
  heading = '';

  /** Reflected from parent `<be-app-shell>` when in icon-only mode. */
  @property({ type: Boolean, reflect: true })
  collapsed = false;

  private readonly headingId = createUniqueId('be-nav-group');

  override render() {
    return html`
      <div role="group" aria-labelledby=${this.heading ? this.headingId : ''}>
        ${this.heading
          ? html`<div part="heading" id=${this.headingId} class="heading">${this.heading}</div>`
          : null}
        <div class="items">
          <slot></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-nav-group': BeNavGroup;
  }
}
