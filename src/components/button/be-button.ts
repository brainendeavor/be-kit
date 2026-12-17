import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type BeButtonSize = 'sm' | 'md' | 'lg';
export type BeButtonType = 'button' | 'submit' | 'reset';

/**
 * `<be-button>` is a form-associated button supporting `type="submit" | "reset"`
 * across Shadow DOM boundaries via `ElementInternals`.
 *
 * @slot prefix - Leading icon or element.
 * @slot - Button label text.
 * @slot suffix - Trailing icon or element.
 *
 * @csspart base - Native `<button>` element.
 */
export class BeButton extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    beBaseStyles,
    cutCornerFallback('.button', 'sm', { borderColor: 'var(--_cut-border, transparent)' }),
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-width: 1.75rem;
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-control-pad-x, 0.75rem);
        border: 1px solid transparent;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        transition: background-color 120ms ease, border-color 120ms ease;
      }

      @supports not (corner-shape: bevel) {
        :host(:focus-visible) {
          outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
          outline-offset: var(--be-focus-ring-offset, 2px);
        }
      }

      :host([size='sm']) .button {
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
      }

      :host([size='lg']) .button {
        min-height: var(--be-control-height-lg, 2.75rem);
        padding: 0 var(--be-space-4, 1rem);
        font-size: var(--be-text-md, 1rem);
      }

      :host([variant='primary']) .button {
        background: var(--be-accent-primary);
        color: var(--be-accent-on-solid);
      }

      :host([variant='primary']) .button:hover:not(:disabled) {
        background: var(--be-accent-hover);
      }

      :host([variant='secondary']) .button,
      :host(:not([variant])) .button {
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        border-color: var(--be-border-strong);
        --_cut-border: var(--be-border-strong);
      }

      :host([variant='secondary']) .button:hover:not(:disabled),
      :host(:not([variant])) .button:hover:not(:disabled) {
        background: var(--be-surface-hover);
      }

      :host([variant='ghost']) .button {
        background: transparent;
        color: var(--be-text-primary);
      }

      :host([variant='ghost']) .button:hover:not(:disabled) {
        background: var(--be-surface-hover);
      }

      :host([variant='danger']) .button {
        background: var(--be-status-danger);
        color: var(--be-accent-on-solid);
      }

      :host([variant='danger']) .button:hover:not(:disabled) {
        filter: brightness(0.92);
      }

      .button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .spinner {
        width: 1em;
        height: 1em;
        border: 2px solid currentColor;
        border-right-color: transparent;
        border-radius: 50%;
        animation: be-btn-spin 0.75s linear infinite;
        flex-shrink: 0;
      }

      @keyframes be-btn-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @media (forced-colors: active) {
        .button {
          border-color: ButtonText;
        }
      }
    `,
  ];

  private readonly internals: ElementInternals | null;

  /** Visual style variant. */
  @property({ type: String, reflect: true })
  variant: BeButtonVariant = 'secondary';

  /** Size preset. */
  @property({ type: String, reflect: true })
  size: BeButtonSize = 'md';

  /** Native button behavior (`button`, `submit`, or `reset`). */
  @property({ type: String, reflect: true })
  type: BeButtonType = 'button';

  /** Optional form field name submitted when `type="submit"`. */
  @property({ type: String })
  name = '';

  /** Optional form value submitted when `type="submit"`. */
  @property({ type: String })
  value = '';

  /** Disables interaction. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Shows an inline loading indicator and blocks activation (`aria-busy="true"`). */
  @property({ type: Boolean, reflect: true })
  loading = false;

  /** Accessible label for icon-only buttons. */
  @property({ type: String })
  label = '';

  constructor() {
    super();
    this.internals = typeof this.attachInternals === 'function' ? this.attachInternals() : null;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  private handleClick(event: MouseEvent): void {
    if (this.disabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    const form = this.internals?.form;
    if (!form) return;

    if (this.type === 'submit') {
      if (this.name) {
        this.internals?.setFormValue(this.value);
      }
      form.requestSubmit();
    } else if (this.type === 'reset') {
      form.reset();
    }
  }

  override render() {
    const isDisabled = this.disabled || this.loading;
    return html`
      <button
        part="base"
        class="button"
        type="button"
        ?disabled=${isDisabled}
        aria-busy=${this.loading ? 'true' : 'false'}
        aria-label=${this.label || ''}
        @click=${this.handleClick}
      >
        ${this.loading ? html`<span class="spinner" aria-hidden="true"></span>` : html`<slot name="prefix"></slot>`}
        <slot></slot>
        <slot name="suffix"></slot>
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-button': BeButton;
  }
}
