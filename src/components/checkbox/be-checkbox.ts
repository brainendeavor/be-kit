import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeCheckboxChangeDetail {
  checked: boolean;
  value: string;
}

/**
 * `<be-checkbox>` is a form-associated checkbox supporting `indeterminate`,
 * native `<form>` `FormData`/reset/validation, and cancelable `be-change` for
 * Flux controlled-state interop.
 *
 * @slot - Checkbox label text.
 * @fires {CustomEvent<BeCheckboxChangeDetail>} be-change - Cancelable event emitted when toggled (`{ checked, value }`).
 * @csspart box - Visual checkbox square.
 */
export class BeCheckbox extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        vertical-align: middle;
      }

      .wrapper {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        min-height: 1.5rem;
        cursor: pointer;
        user-select: none;
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-primary);
      }

      :host([disabled]) .wrapper {
        opacity: 0.5;
        cursor: not-allowed;
      }

      input {
        position: absolute;
        opacity: 0;
        width: 1.5rem;
        height: 1.5rem;
        margin: 0;
        cursor: inherit;
      }

      .box {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.125rem;
        height: 1.125rem;
        border: 1.5px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-bg);
        color: var(--be-accent-on-solid);
        flex-shrink: 0;
        transition: background-color 120ms ease, border-color 120ms ease;
      }

      input:focus-visible + .box {
        outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
        outline-offset: var(--be-focus-ring-offset, 2px);
      }

      :host([checked]) .box,
      :host([indeterminate]) .box {
        background: var(--be-accent-primary);
        border-color: var(--be-accent-primary);
      }

      @media (forced-colors: active) {
        .box {
          border-color: CanvasText;
        }
        :host([checked]) .box,
        :host([indeterminate]) .box {
          background: Highlight;
          border-color: Highlight;
          color: HighlightText;
        }
      }
    `,
  ];

  private readonly internals: ElementInternals | null;
  private readonly inputId = createUniqueId('be-chk');
  private defaultChecked = false;

  @query('input')
  private inputEl?: HTMLInputElement;

  @property({ type: String, reflect: true })
  name = '';

  @property({ type: String })
  value = 'on';

  @property({ type: Boolean, reflect: true })
  checked = false;

  @property({ type: Boolean, reflect: true })
  indeterminate = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  required = false;

  constructor() {
    super();
    this.internals = typeof this.attachInternals === 'function' ? this.attachInternals() : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.defaultChecked = this.checked;
    this.syncFormValue();
  }

  override firstUpdated(): void {
    this.syncDomState();
    this.syncFormValue();
    this.syncValidity();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('checked') || changed.has('indeterminate') || changed.has('value')) {
      this.syncDomState();
      this.syncFormValue();
      this.syncValidity();
    }
    if (changed.has('required')) {
      this.syncValidity();
    }
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
    this.indeterminate = false;
    this.syncDomState();
    this.syncFormValue();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  checkValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.checkValidity() : true;
  }

  reportValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.reportValidity() : true;
  }

  private syncDomState(): void {
    if (!this.inputEl) return;
    this.inputEl.checked = this.checked;
    this.inputEl.indeterminate = this.indeterminate;
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.checked ? this.value : null);
  }

  private syncValidity(): void {
    if (!this.internals || !this.inputEl) return;
    if (this.required && !this.checked) {
      this.internals.setValidity(
        { valueMissing: true },
        'Please check this box if you want to proceed.',
        this.inputEl,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  private handleChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const nextChecked = target.checked;
    const allowed = emitCancelableEvent<BeCheckboxChangeDetail>(this, 'be-change', {
      checked: nextChecked,
      value: this.value,
    });

    if (allowed) {
      this.checked = nextChecked;
      this.indeterminate = false;
    } else {
      // Revert native input for controlled Flux store
      target.checked = this.checked;
      target.indeterminate = this.indeterminate;
    }
  }

  override render() {
    return html`
      <label class="wrapper" for=${this.inputId}>
        <input
          id=${this.inputId}
          type="checkbox"
          .checked=${this.checked}
          .indeterminate=${this.indeterminate}
          ?disabled=${this.disabled}
          ?required=${this.required}
          @change=${this.handleChange}
        />
        <span part="box" class="box" aria-hidden="true">
          ${this.indeterminate
            ? unsafeSVG(getChromeIconSvgString('minus', 12))
            : this.checked
              ? unsafeSVG(getChromeIconSvgString('check', 12))
              : null}
        </span>
        <span><slot></slot></span>
      </label>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-checkbox': BeCheckbox;
  }
}
