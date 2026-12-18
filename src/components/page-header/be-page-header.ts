import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-page-header>` renders a consistent console view header with a primary
 * heading, optional subtitle, leading `prefix` slot (icon or status badge),
 * and trailing `actions` slot.
 *
 * @slot prefix - Leading icon, status dot, or badge rendered before the title block.
 * @slot heading - Custom heading content (overrides `heading` property).
 * @slot subtitle - Custom subtitle content (overrides `subtitle` property).
 * @slot actions - Trailing right-aligned action buttons or controls.
 * @slot - Optional secondary metadata, breadcrumbs, or filter chips below the main row.
 *
 * @csspart base - Outer header container.
 * @csspart prefix - Leading prefix slot container.
 * @csspart titles - Container stacking heading and subtitle.
 * @csspart heading - Primary heading element.
 * @csspart subtitle - Secondary subtitle element.
 * @csspart actions - Trailing actions slot container.
 *
 * @cssprop --be-page-header-gap - Gap between header regions (default `var(--be-space-3, 0.75rem)`).
 * @cssprop --be-page-header-padding - Inner padding of the header container.
 */
export class BePageHeader extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
        flex-shrink: 0;
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-page-header-padding, 0);
      }

      :host([bordered]) .base {
        padding: var(--be-page-header-padding, 0 0 var(--be-space-3, 0.75rem) 0);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-page-header-gap, var(--be-space-3, 0.75rem));
        min-width: 0;
      }

      .leading {
        display: flex;
        align-items: center;
        gap: var(--be-page-header-gap, var(--be-space-3, 0.75rem));
        min-width: 0;
        flex: 1 1 auto;
      }

      .prefix {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .prefix:empty {
        display: none;
      }

      .titles {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
      }

      .heading {
        margin: 0;
        font-size: var(--be-text-lg, 1.125rem);
        font-weight: 600;
        line-height: var(--be-leading-tight, 1.25);
        color: var(--be-text-primary);
        letter-spacing: -0.01em;
      }

      .subtitle {
        margin: 0;
        font-size: var(--be-text-sm, 0.875rem);
        line-height: var(--be-leading-normal, 1.5);
        color: var(--be-text-muted);
      }

      .actions {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        flex-shrink: 0;
      }
    `,
  ];

  /** Primary page heading text. */
  @property({ type: String })
  heading = '';

  /** Optional secondary subtitle or description. */
  @property({ type: String })
  subtitle = '';

  /** Renders a subtle bottom divider border with bottom spacing. */
  @property({ type: Boolean, reflect: true })
  bordered = false;

  override render() {
    return html`
      <header part="base" class="base">
        <div class="row">
          <div class="leading">
            <div part="prefix" class="prefix">
              <slot name="prefix"></slot>
            </div>
            <div part="titles" class="titles">
              <h1 part="heading" class="heading">
                <slot name="heading">${this.heading}</slot>
              </h1>
              ${this.subtitle
                ? html`
                    <p part="subtitle" class="subtitle">
                      <slot name="subtitle">${this.subtitle}</slot>
                    </p>
                  `
                : html`<slot name="subtitle"></slot>`}
            </div>
          </div>
          <div part="actions" class="actions">
            <slot name="actions"></slot>
          </div>
        </div>
        <slot></slot>
      </header>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-page-header': BePageHeader;
  }
}
