import { LitElement, css, html } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { beBaseStyles } from '../../styles/reset.js';
import { resolveIconSvg } from './registry.js';

/**
 * `<be-icon>` renders an accessible vector icon from the pluggable icon
 * registry (built-in chrome SVGs, tree-shakeable Lucide, or custom libraries).
 *
 * When `label` is omitted, the icon is decorative (`aria-hidden="true"`).
 * When `label` is provided, it exposes `role="img"` with `aria-label`.
 *
 * @csspart svg - The wrapper containing the rendered SVG element.
 * @cssprop --be-icon-size - Icon width and height (defaults to `1em`).
 */
export class BeIcon extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--be-icon-size, 1em);
        height: var(--be-icon-size, 1em);
        line-height: 1;
        flex-shrink: 0;
        vertical-align: middle;
      }

      .icon {
        display: inline-flex;
        width: 100%;
        height: 100%;
      }

      svg {
        width: 100%;
        height: 100%;
        display: block;
      }
    `,
  ];

  /** Registered icon name (or built-in chrome icon name). */
  @property({ type: String, reflect: true })
  name = '';

  /** Optional icon library name to resolve from. */
  @property({ type: String, reflect: true })
  library?: string;

  /** Accessible label. Omit for decorative icons (`aria-hidden="true"`). */
  @property({ type: String })
  label = '';

  /** Optional explicit CSS size (e.g., `"1.25rem"` or `"20px"`). */
  @property({ type: String })
  size?: string;

  @state()
  private svgMarkup = '';

  private resolveToken = 0;

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('name') || changed.has('library')) {
      void this.loadIcon();
    }
    if (changed.has('size')) {
      if (this.size) {
        this.style.setProperty('--be-icon-size', this.size);
      } else {
        this.style.removeProperty('--be-icon-size');
      }
    }
  }

  private async loadIcon(): Promise<void> {
    const token = ++this.resolveToken;
    const markup = await resolveIconSvg(this.name, this.library);
    if (token === this.resolveToken) {
      this.svgMarkup = markup ?? '';
    }
  }

  override render() {
    const isDecorative = !this.label.trim();
    return html`
      <span
        part="svg"
        class="icon"
        role=${isDecorative ? 'presentation' : 'img'}
        aria-hidden=${isDecorative ? 'true' : 'false'}
        aria-label=${isDecorative ? '' : this.label}
      >
        ${this.svgMarkup ? unsafeSVG(this.svgMarkup) : html`<slot></slot>`}
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-icon': BeIcon;
  }
}
