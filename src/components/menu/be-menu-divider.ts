import { LitElement, css, html } from 'lit';

/**
 * `<be-menu-divider>` renders a semantic separator (`role="separator"`) inside `<be-menu>`.
 */
export class BeMenuDivider extends LitElement {
  static override styles = css`
    :host {
      display: block;
      height: 1px;
      margin: var(--be-space-1, 0.25rem) 0;
      background: var(--be-border-subtle);
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'separator');
    }
  }

  override render() {
    return html``;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-menu-divider': BeMenuDivider;
  }
}
