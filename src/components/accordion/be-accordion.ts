import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeToggleDetail {
  open: boolean;
}

/**
 * `<be-disclosure>` is an accessible collapsible panel usable standalone (e.g.
 * expandable filter trays) or grouped inside `<be-accordion>`.
 *
 * @slot summary - Custom header summary content (overrides `heading`).
 * @slot actions - Optional trailing badges or buttons in the header row.
 * @slot - Collapsible body content.
 *
 * @fires {CustomEvent<BeToggleDetail>} be-toggle - Cancelable event emitted when `open` changes (`{ open }`).
 *
 * @csspart base - Outer bordered container.
 * @csspart header - Header bar wrapping the toggle trigger and actions.
 * @csspart trigger - Toggle button.
 * @csspart body - Collapsible content region.
 */
export class BeDisclosure extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.375rem);
        background: var(--be-surface-raised);
        overflow: hidden;
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
      }

      .trigger {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        flex: 1;
        min-width: 0;
        min-height: 2.5rem;
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        border: 0;
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 600;
        text-align: left;
        cursor: pointer;
      }

      .trigger:hover:not(:disabled) {
        background: var(--be-surface-hover);
      }

      .trigger:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .chevron {
        display: inline-flex;
        color: var(--be-text-muted);
        transition: transform 150ms ease;
        flex-shrink: 0;
      }

      :host([open]) .chevron {
        transform: rotate(90deg);
      }

      .actions {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        padding-right: var(--be-space-3, 0.75rem);
        flex-shrink: 0;
      }

      .actions:empty {
        display: none;
      }

      .body {
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border-top: 1px solid var(--be-border-subtle);
        background: var(--be-surface-bg);
        font-size: var(--be-text-sm, 0.875rem);
      }
    `,
  ];

  private readonly bodyId = createUniqueId('be-disc-body');

  @property({ type: String })
  heading = '';

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  private handleToggle(): void {
    if (this.disabled) return;
    const next = !this.open;
    const allowed = emitCancelableEvent<BeToggleDetail>(this, 'be-toggle', { open: next });
    if (allowed) {
      this.open = next;
    }
  }

  override render() {
    return html`
      <div part="base" class="base">
        <div part="header" class="header">
          <button
            part="trigger"
            class="trigger"
            type="button"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-controls=${this.bodyId}
            ?disabled=${this.disabled}
            @click=${this.handleToggle}
          >
            <span class="chevron">${unsafeSVG(getChromeIconSvgString('chevron-right', 14))}</span>
            <slot name="summary">${this.heading}</slot>
          </button>
          <div class="actions">
            <slot name="actions"></slot>
          </div>
        </div>
        ${this.open
          ? html`
              <div part="body" id=${this.bodyId} class="body" role="region">
                <slot></slot>
              </div>
            `
          : nothing}
      </div>
    `;
  }
}

/**
 * `<be-accordion>` coordinates a stack of `<be-disclosure>` items with optional
 * single-open mode (`multiple="false"`) and `expandAll()` / `collapseAll()` helpers.
 *
 * @slot - `<be-disclosure>` items.
 * @csspart base - Stack container.
 */
export class BeAccordion extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
      }
    `,
  ];

  /** Allows multiple disclosures to remain open simultaneously (default `true`). */
  @property({ type: Boolean })
  multiple = true;

  private getDisclosures(): BeDisclosure[] {
    return Array.from(this.children).filter(
      (el): el is BeDisclosure => el.tagName === 'BE-DISCLOSURE',
    );
  }

  /** Expands all non-disabled child `<be-disclosure>` items. */
  expandAll(): void {
    this.getDisclosures().forEach((item) => {
      if (!item.disabled) item.open = true;
    });
  }

  /** Collapses all child `<be-disclosure>` items. */
  collapseAll(): void {
    this.getDisclosures().forEach((item) => {
      item.open = false;
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('be-toggle', this.handleChildToggle as EventListener);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('be-toggle', this.handleChildToggle as EventListener);
  }

  private readonly handleChildToggle = (event: CustomEvent<BeToggleDetail>): void => {
    if (this.multiple || !event.detail?.open) return;
    const target = event
      .composedPath()
      .find((n): n is BeDisclosure => n instanceof Element && n.tagName === 'BE-DISCLOSURE');
    if (!target) return;
    this.getDisclosures().forEach((item) => {
      if (item !== target && item.open) {
        item.open = false;
      }
    });
  };

  override render() {
    return html`
      <div part="base" class="base">
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-disclosure': BeDisclosure;
    'be-accordion': BeAccordion;
  }
}
