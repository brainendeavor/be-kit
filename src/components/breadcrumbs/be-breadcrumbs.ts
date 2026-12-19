import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-breadcrumb-item>` represents a single link or current-page crumb inside `<be-breadcrumbs>`.
 *
 * @slot - Breadcrumb label.
 * @csspart link - Anchor or current-page span.
 * @csspart separator - Trailing separator glyph.
 */
export class BeBreadcrumbItem extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      a {
        color: var(--be-text-secondary);
        text-decoration: none;
        border-radius: var(--be-radius-subtle, 0.25rem);
        padding: 0.125rem 0.25rem;
      }

      a:hover {
        color: var(--be-text-primary);
        text-decoration: underline;
      }

      .current {
        color: var(--be-text-primary);
        font-weight: 600;
        padding: 0.125rem 0.25rem;
      }

      .sep {
        display: inline-flex;
        color: var(--be-text-muted);
        opacity: 0.6;
        user-select: none;
      }

      :host(:last-of-type) .sep {
        display: none;
      }
    `,
  ];

  @property({ type: String })
  href = '';

  @property({ type: Boolean, reflect: true })
  current = false;

  override render() {
    return html`
      ${this.href && !this.current
        ? html`<a part="link" href=${this.href}><slot></slot></a>`
        : html`<span
            part="link"
            class=${this.current ? 'current' : ''}
            aria-current=${this.current ? 'page' : nothing}
          >
            <slot></slot>
          </span>`}
      <span part="separator" class="sep" aria-hidden="true">
        ${unsafeSVG(getChromeIconSvgString('chevron-right', 12))}
      </span>
    `;
  }
}

/**
 * `<be-breadcrumbs>` renders an accessible `<nav aria-label="Breadcrumb">` trail.
 *
 * @slot - `<be-breadcrumb-item>` elements.
 * @csspart nav - Navigation landmark container.
 */
export class BeBreadcrumbs extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
      }
    `,
  ];

  @property({ type: String })
  label = 'Breadcrumb';

  override render() {
    return html`
      <nav part="nav" aria-label=${this.label}>
        <slot></slot>
      </nav>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-breadcrumbs': BeBreadcrumbs;
    'be-breadcrumb-item': BeBreadcrumbItem;
  }
}
