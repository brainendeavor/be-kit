import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeMenuItemVariant = 'default' | 'danger';

/**
 * `<be-menu-item>` represents an actionable item (`role="menuitem"`) inside
 * `<be-menu>`, supporting icon/shortcut slots and `variant="danger"`.
 *
 * @slot icon - Leading icon.
 * @slot - Action label text.
 * @slot shortcut - Trailing keyboard shortcut hint.
 */
export class BeMenuItem extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0.25rem var(--be-space-2, 0.5rem);
        border-radius: var(--be-radius-subtle, 0.25rem);
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-primary);
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
      }

      :host(:hover:not([disabled])),
      :host(:focus-visible) {
        background: var(--be-surface-hover);
      }

      :host([variant='danger']) {
        color: var(--be-status-danger);
      }

      :host([variant='danger']:hover:not([disabled])),
      :host([variant='danger']:focus-visible) {
        background: var(--be-status-danger-bg);
      }

      :host([disabled]) {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .icon {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }

      .label {
        flex: 1;
        min-width: 0;
      }

      .shortcut {
        margin-left: var(--be-space-4, 1rem);
        font-size: var(--be-text-xs, 0.75rem);
        font-family: var(--be-font-mono);
        color: var(--be-text-muted);
      }
    `,
  ];

  @property({ type: String })
  value = '';

  @property({ type: String, reflect: true })
  variant: BeMenuItemVariant = 'default';

  @property({ type: Boolean, reflect: true })
  disabled = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'menuitem');
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('disabled')) {
      if (this.disabled) {
        this.setAttribute('aria-disabled', 'true');
      } else {
        this.removeAttribute('aria-disabled');
      }
    }
  }

  override render() {
    return html`
      <span class="icon"><slot name="icon"></slot></span>
      <span class="label"><slot></slot></span>
      <span class="shortcut"><slot name="shortcut"></slot></span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-menu-item': BeMenuItem;
  }
}
