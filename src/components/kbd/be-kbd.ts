import { LitElement, css, html } from 'lit';
import { beBaseStyles } from '../../styles/reset.js';

/**
 * `<be-kbd>` renders an accessible keyboard shortcut chip.
 *
 * @slot - Key label (e.g., `⌘K`, `Esc`, `Shift`).
 */
export class BeKbd extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.375rem;
        padding: 0.0625rem 0.375rem;
        font-family: var(--be-font-mono);
        font-size: 0.6875rem;
        font-weight: 600;
        line-height: 1.4;
        color: var(--be-text-secondary);
        background: var(--be-surface-sunken);
        border: 1px solid var(--be-border-strong);
        border-bottom-width: 2px;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        white-space: nowrap;
      }

      @supports not (corner-shape: bevel) {
        kbd {
          clip-path: var(--be-clip-sm, none);
        }
      }

      @media (forced-colors: active) {
        kbd {
          border-color: CanvasText;
        }
      }
    `,
  ];

  override render() {
    return html`<kbd part="base"><slot></slot></kbd>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-kbd': BeKbd;
  }
}
