import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-tab-panel>` holds the content for a matching `<be-tab panel="...">`.
 *
 * @slot - Panel body content.
 */
export class BeTabPanel extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
        padding-top: var(--be-space-4, 1rem);
      }

      :host([hidden]) {
        display: none !important;
      }
    `,
  ];

  /** Identifier matching a sibling `<be-tab panel="...">`. */
  @property({ type: String, reflect: true })
  name = '';

  /** Controlled by parent `<be-tabs>`. */
  @property({ type: Boolean, reflect: true })
  active = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'tabpanel');
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('active')) {
      this.hidden = !this.active;
      this.tabIndex = this.active ? 0 : -1;
    }
  }

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-tab-panel': BeTabPanel;
  }
}
