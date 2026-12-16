import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeSpinnerSize = 'sm' | 'md' | 'lg';

/**
 * `<be-spinner>` renders an accessible indeterminate loading indicator.
 *
 * @csspart track - Circular SVG track.
 * @csspart indicator - Spinning arc indicator.
 */
export class BeSpinner extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--be-accent-primary);
        vertical-align: middle;
      }

      .spinner {
        display: inline-flex;
        width: 1.25rem;
        height: 1.25rem;
      }

      :host([size='sm']) .spinner {
        width: 0.875rem;
        height: 0.875rem;
      }

      :host([size='lg']) .spinner {
        width: 2rem;
        height: 2rem;
      }

      svg {
        width: 100%;
        height: 100%;
        animation: be-spin 0.85s linear infinite;
      }

      .track {
        stroke: var(--be-border-subtle);
      }

      .indicator {
        stroke: currentColor;
        stroke-linecap: round;
      }

      @keyframes be-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        svg {
          animation-duration: 2.5s;
        }
      }
    `,
  ];

  /** Visual size preset. */
  @property({ type: String, reflect: true })
  size: BeSpinnerSize = 'md';

  /** Accessible loading announcement text. */
  @property({ type: String })
  label = 'Loading';

  override render() {
    return html`
      <span class="spinner" role="status" aria-live="polite">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle part="track" class="track" cx="12" cy="12" r="9" stroke-width="3" />
          <path part="indicator" class="indicator" d="M12 3a9 9 0 0 1 9 9" stroke-width="3" />
        </svg>
        <span class="be-sr-only">${this.label}</span>
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-spinner': BeSpinner;
  }
}
