import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-tab>` represents a single tab button inside `<be-tabs>`.
 * Assign `slot="tab"` and `panel="<panel-name>"`.
 *
 * @slot - Tab label text (and optional leading/trailing icons or badges).
 * @csspart base - Inner tab styling wrapper.
 */
export class BeTab extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-2, 0.5rem);
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-space-3, 0.75rem);
        border-bottom: 2px solid transparent;
        margin-bottom: -1px;
        color: var(--be-text-secondary);
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
      }

      :host(:hover:not([disabled])) {
        color: var(--be-text-primary);
      }

      :host([active]) {
        color: var(--be-accent-text);
        border-bottom-color: var(--be-accent-primary);
        font-weight: 600;
      }

      :host([disabled]) {
        opacity: 0.45;
        cursor: not-allowed;
      }

      :host(:focus-visible) {
        outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
        outline-offset: -2px;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
      }

      @media (forced-colors: active) {
        :host([active]) {
          border-bottom-color: Highlight;
        }
      }
    `,
  ];

  /** Matches the `name` attribute of the corresponding `<be-tab-panel>`. */
  @property({ type: String, reflect: true })
  panel = '';

  /** Controlled by parent `<be-tabs>`. */
  @property({ type: Boolean, reflect: true })
  active = false;

  /** Disables tab selection. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'tab');
    }
    if (!this.hasAttribute('slot')) {
      this.setAttribute('slot', 'tab');
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('active')) {
      this.setAttribute('aria-selected', this.active ? 'true' : 'false');
    }
    if (changed.has('disabled')) {
      if (this.disabled) {
        this.setAttribute('aria-disabled', 'true');
      } else {
        this.removeAttribute('aria-disabled');
      }
    }
  }

  override render() {
    return html`<span part="base"><slot></slot></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-tab': BeTab;
  }
}
