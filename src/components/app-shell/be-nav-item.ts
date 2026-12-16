import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeNavSelectDetail {
  value: string;
  href?: string;
}

/**
 * `<be-nav-item>` renders an accessible navigation link or button inside
 * `<be-app-shell>` / `<be-nav-group>` with icon, label, active state, and
 * trailing badge slot.
 *
 * @slot icon - Leading icon element (e.g., `<be-icon>`).
 * @slot - Navigation item label text.
 * @slot badge - Trailing badge or counter (e.g., `<be-badge>`).
 *
 * @fires {CustomEvent<BeNavSelectDetail>} be-nav-select - Cancelable event emitted when the item is activated.
 * @csspart control - The underlying `<a>` or `<button>` element.
 */
export class BeNavItem extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .control {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid transparent;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: transparent;
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 500;
        text-decoration: none;
        text-align: left;
        cursor: pointer;
      }

      @supports not (corner-shape: bevel) {
        .control {
          clip-path: var(--be-clip-sm, none);
        }

        .control:focus-visible {
          box-shadow: inset 0 0 0 var(--be-focus-ring-width, 2px) var(--be-focus-ring, currentColor);
        }
      }

      .control:hover:not([aria-disabled='true']) {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      :host([active]) .control {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        font-weight: 600;
      }

      :host([disabled]) .control {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.25rem;
        height: 1.25rem;
        flex-shrink: 0;
      }

      .label {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }

      :host([collapsed]) .control {
        justify-content: center;
        padding: 0;
      }

      :host([collapsed]) .label,
      :host([collapsed]) .badge {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
      }

      @media (forced-colors: active) {
        :host([active]) .control {
          border-color: Highlight;
        }
      }
    `,
  ];

  /** Identifier emitted in `be-nav-select`. */
  @property({ type: String })
  value = '';

  /** Optional URL; when set, renders an `<a>` instead of `<button>`. */
  @property({ type: String })
  href?: string;

  /** Marks this item as the current active page (`aria-current="page"`). */
  @property({ type: Boolean, reflect: true })
  active = false;

  /** Disables interaction. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Reflected from parent `<be-app-shell>` when in icon-only mode. */
  @property({ type: Boolean, reflect: true })
  collapsed = false;

  private handleClick(event: MouseEvent): void {
    if (this.disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const allowed = emitCancelableEvent<BeNavSelectDetail>(this, 'be-nav-select', {
      value: this.value || this.textContent?.trim() || '',
      href: this.href,
    });

    if (!allowed) {
      event.preventDefault();
    }
  }

  override render() {
    const tooltip = this.collapsed ? (this.textContent?.trim() ?? '') : '';
    const inner = html`
      <span class="icon"><slot name="icon"></slot></span>
      <span class="label"><slot></slot></span>
      <span class="badge"><slot name="badge"></slot></span>
    `;

    if (this.href) {
      return html`
        <a
          part="control"
          class="control"
          href=${this.disabled ? '' : this.href}
          aria-current=${this.active ? 'page' : 'false'}
          aria-disabled=${this.disabled ? 'true' : 'false'}
          tabindex=${this.disabled ? -1 : 0}
          title=${tooltip}
          @click=${this.handleClick}
        >
          ${inner}
        </a>
      `;
    }

    return html`
      <button
        part="control"
        class="control"
        type="button"
        ?disabled=${this.disabled}
        aria-current=${this.active ? 'page' : 'false'}
        title=${tooltip}
        @click=${this.handleClick}
      >
        ${inner}
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-nav-item': BeNavItem;
  }
}
