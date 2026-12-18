import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeNavGroupToggleDetail {
  open: boolean;
}

/**
 * `<be-nav-group>` groups related `<be-nav-item>` elements under an optional
 * section heading inside `<be-app-shell>`. Supports optional accordion
 * collapsing via `collapsible` and `open`, plus a `heading-end` slot for
 * live status indicators or version pills.
 *
 * @slot - `<be-nav-item>` children.
 * @slot heading-end - Optional trailing badge, health dot, or metadata on the group header.
 *
 * @fires {CustomEvent<BeNavGroupToggleDetail>} be-toggle - Cancelable event emitted when a collapsible group toggles (`{ open }`).
 *
 * @csspart heading - Section heading container.
 * @csspart trigger - Accessible accordion toggle `<button>` when `collapsible` is enabled.
 * @csspart items - Container wrapping the slotted navigation items.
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

      .group {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      .heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-1, 0.25rem);
        padding: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--be-text-muted);
        min-width: 0;
      }

      .heading.collapsible {
        padding: 0;
      }

      .heading-label {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }

      .heading-end {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        flex-shrink: 0;
        text-transform: none;
        letter-spacing: normal;
      }

      .trigger {
        display: flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        flex: 1;
        min-width: 0;
        min-height: 1.75rem;
        padding: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        border: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: inherit;
        font: inherit;
        text-transform: inherit;
        letter-spacing: inherit;
        text-align: left;
        cursor: pointer;
        transition: background-color 120ms ease, color 120ms ease;
      }

      .trigger:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .chevron {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: transform 180ms ease;
      }

      :host([collapsible]:not([open])) .chevron {
        transform: rotate(-90deg);
      }

      :host([collapsed]) .heading {
        height: 1px;
        padding: 0;
        margin: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        background: var(--be-border-subtle);
        color: transparent;
        overflow: hidden;
      }

      :host([collapsed]) .trigger,
      :host([collapsed]) .heading-end {
        display: none;
      }

      .items-collapse {
        display: grid;
        grid-template-rows: 1fr;
        transition: grid-template-rows 180ms ease;
      }

      :host([collapsible]:not([open]):not([collapsed])) .items-collapse {
        grid-template-rows: 0fr;
      }

      .items-inner {
        overflow: hidden;
        min-height: 0;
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

  /** Enables accordion expand/collapse behavior on the group heading. */
  @property({ type: Boolean, reflect: true })
  collapsible = false;

  /** Whether the group items are expanded when `collapsible` is enabled. */
  @property({ type: Boolean, reflect: true })
  open = true;

  /** Reflected from parent `<be-app-shell>` when in icon-only mode. */
  @property({ type: Boolean, reflect: true })
  collapsed = false;

  private readonly headingId = createUniqueId('be-nav-group');
  private readonly itemsId = createUniqueId('be-nav-group-items');

  private handleToggle(): void {
    if (!this.collapsible) return;
    const next = !this.open;
    const allowed = emitCancelableEvent<BeNavGroupToggleDetail>(this, 'be-toggle', {
      open: next,
    });
    if (allowed) {
      this.open = next;
    }
  }

  override render() {
    const isHidden = this.collapsible && !this.open && !this.collapsed;

    return html`
      <div class="group" role="group" aria-labelledby=${this.heading ? this.headingId : nothing}>
        ${this.heading
          ? this.collapsible
            ? html`
                <div part="heading" class="heading collapsible">
                  <button
                    part="trigger"
                    type="button"
                    id=${this.headingId}
                    class="trigger"
                    aria-expanded=${String(this.open)}
                    aria-controls=${this.itemsId}
                    @click=${this.handleToggle}
                  >
                    <span class="chevron" aria-hidden="true">
                      ${unsafeSVG(getChromeIconSvgString('chevron-down', 14))}
                    </span>
                    <span class="heading-label">${this.heading}</span>
                  </button>
                  <span class="heading-end">
                    <slot name="heading-end"></slot>
                  </span>
                </div>
              `
            : html`
                <div part="heading" id=${this.headingId} class="heading">
                  <span class="heading-label">${this.heading}</span>
                  <span class="heading-end">
                    <slot name="heading-end"></slot>
                  </span>
                </div>
              `
          : nothing}
        <div class="items-collapse" ?inert=${isHidden} aria-hidden=${isHidden ? 'true' : nothing}>
          <div class="items-inner">
            <div part="items" id=${this.itemsId} class="items">
              <slot></slot>
            </div>
          </div>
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
