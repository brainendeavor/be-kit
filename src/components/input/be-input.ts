import { LitElement, css, html } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeInputType = 'text' | 'email' | 'password' | 'number' | 'search' | 'url' | 'tel';

export interface BeInputEventDetail {
  value: string;
}

/**
 * `<be-input>` is a form-associated text input with `ElementInternals`,
 * caret-preserving controlled updates, optional `clearable`, `password-toggle`,
 * `mono` styling, and `prefix`/`suffix` slots.
 *
 * @slot prefix - Leading icon or adornment inside the input frame.
 * @slot suffix - Trailing icon or adornment inside the input frame.
 *
 * @fires {CustomEvent<BeInputEventDetail>} be-input - Emitted on every keystroke (`{ value }`).
 * @fires {CustomEvent<BeInputEventDetail>} be-change - Emitted on commit/blur or clear (`{ value }`).
 *
 * @csspart label - Internal label element.
 * @csspart frame - Bordered input wrapper.
 * @csspart input - Native `<input>` element.
 * @csspart hint - Helper text.
 * @csspart error - Validation error text.
 */
export class BeInput extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    beBaseStyles,
    cutCornerFallback('.frame', 'sm', { borderColor: 'var(--_cut-border, var(--be-border-strong))' }),
    css`
      :host {
        display: block;
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      .label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        color: var(--be-text-secondary);
      }

      .req {
        color: var(--be-status-danger);
        margin-left: 0.125rem;
      }

      .frame {
        display: flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-control-pad-x, 0.75rem);
        background: var(--be-surface-bg);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        corner-shape: var(--be-corner-shape, round);
        color: var(--be-text-primary);
      }

      @supports not (corner-shape: bevel) {
        .frame:focus-within {
          box-shadow: inset 0 0 0 var(--be-focus-ring-width, 2px) var(--be-focus-ring, currentColor);
        }
      }

      .frame:focus-within {
        outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
        outline-offset: var(--be-focus-ring-offset, 1px);
      }

      :host([invalid]) .frame {
        border-color: var(--be-status-danger);
        --_cut-border: var(--be-status-danger);
      }

      :host([disabled]) .frame {
        opacity: 0.55;
        background: var(--be-surface-sunken);
        cursor: not-allowed;
      }

      input {
        flex: 1;
        min-width: 0;
        width: 100%;
        border: 0;
        padding: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        outline: none;
      }

      :host([mono]) input {
        font-family: var(--be-font-mono);
        font-variant-numeric: tabular-nums;
      }

      input::placeholder {
        color: var(--be-text-muted);
      }

      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        padding: 0;
        border: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        flex-shrink: 0;
      }

      .icon-btn:hover {
        color: var(--be-text-primary);
        background: var(--be-surface-hover);
      }

      .hint {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .error {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-status-danger);
      }
    `,
  ];

  private readonly internals: ElementInternals | null;
  private readonly inputId = createUniqueId('be-input');
  private readonly hintId = createUniqueId('be-hint');
  private readonly errorId = createUniqueId('be-err');
  private defaultValue = '';

  @query('input')
  private inputEl?: HTMLInputElement;

  /** Native input type. */
  @property({ type: String })
  type: BeInputType = 'text';

  /** Form field name. */
  @property({ type: String, reflect: true })
  name = '';

  /** Current value (supports controlled Flux state without resetting caret). */
  @property({ type: String })
  value = '';

  /** Visible label rendered inside the shadow root (keeps ARIA IDREFs in-root). */
  @property({ type: String })
  label = '';

  /** Placeholder text. */
  @property({ type: String })
  placeholder = '';

  /** Helper text displayed below the input. */
  @property({ type: String })
  hint = '';

  /** Custom validation error message (also marks the field invalid). */
  @property({ type: String })
  error = '';

  /** Explicit invalid state. */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Required constraint. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Disabled state. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Readonly state. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /** Shows a clear button when non-empty. */
  @property({ type: Boolean, reflect: true })
  clearable = false;

  /** Shows a visibility toggle when `type="password"`. */
  @property({ type: Boolean, reflect: true, attribute: 'password-toggle' })
  passwordToggle = false;

  /** Uses `--be-font-mono` + `tabular-nums` (ideal for tokens, IDs, latencies). */
  @property({ type: Boolean, reflect: true })
  mono = false;

  /** Optional regex validation pattern. */
  @property({ type: String })
  pattern?: string;

  @property({ type: Number })
  minlength?: number;

  @property({ type: Number })
  maxlength?: number;

  @property({ type: String })
  autocomplete?: string;

  @state()
  private passwordVisible = false;

  constructor() {
    super();
    this.internals = typeof this.attachInternals === 'function' ? this.attachInternals() : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.defaultValue = this.value;
    this.syncFormValue();
  }

  override firstUpdated(): void {
    this.syncFormValue();
    this.syncValidity();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value')) {
      // Preserve caret position in controlled mode: only assign when DOM differs.
      if (this.inputEl && this.inputEl.value !== this.value) {
        this.inputEl.value = this.value;
      }
      this.syncFormValue();
      this.syncValidity();
    }
    if (changed.has('error') || changed.has('required') || changed.has('pattern')) {
      if (this.error) {
        this.invalid = true;
      }
      this.syncValidity();
    }
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.error = '';
    this.invalid = false;
    this.syncFormValue();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  checkValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.checkValidity() : (this.inputEl?.checkValidity() ?? true);
  }

  reportValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.reportValidity() : (this.inputEl?.reportValidity() ?? true);
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.value);
  }

  private syncValidity(): void {
    if (!this.internals || !this.inputEl) return;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, this.inputEl);
      return;
    }
    this.internals.setValidity(
      this.inputEl.validity,
      this.inputEl.validationMessage,
      this.inputEl,
    );
  }

  private handleInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.syncFormValue();
    this.syncValidity();
    emitEvent<BeInputEventDetail>(this, 'be-input', { value: this.value });
  }

  private handleChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.syncFormValue();
    this.syncValidity();
    emitEvent<BeInputEventDetail>(this, 'be-change', { value: this.value });
  }

  private handleClear(): void {
    this.value = '';
    this.syncFormValue();
    this.syncValidity();
    emitEvent<BeInputEventDetail>(this, 'be-input', { value: '' });
    emitEvent<BeInputEventDetail>(this, 'be-change', { value: '' });
    this.inputEl?.focus();
  }

  private togglePassword(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  override render() {
    const effectiveType =
      this.type === 'password' && this.passwordVisible ? 'text' : this.type;
    const describedBy = [
      this.hint ? this.hintId : '',
      this.error ? this.errorId : '',
    ]
      .filter(Boolean)
      .join(' ');
    const isInvalid = this.invalid || Boolean(this.error);

    return html`
      <div class="field">
        ${this.label
          ? html`
              <label part="label" class="label" for=${this.inputId}>
                ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : null}
              </label>
            `
          : null}
        <div part="frame" class="frame">
          <slot name="prefix"></slot>
          <input
            part="input"
            id=${this.inputId}
            .value=${this.value}
            type=${effectiveType}
            name=${this.name}
            placeholder=${this.placeholder}
            ?required=${this.required}
            ?disabled=${this.disabled}
            ?readonly=${this.readonly}
            pattern=${ifDefined(this.pattern)}
            minlength=${ifDefined(this.minlength)}
            maxlength=${ifDefined(this.maxlength)}
            autocomplete=${ifDefined(this.autocomplete)}
            aria-invalid=${isInvalid ? 'true' : 'false'}
            aria-describedby=${ifDefined(describedBy || undefined)}
            @input=${this.handleInput}
            @change=${this.handleChange}
          />
          ${this.clearable && this.value && !this.disabled && !this.readonly
            ? html`
                <button
                  class="icon-btn"
                  type="button"
                  aria-label="Clear input"
                  @click=${this.handleClear}
                >
                  ${unsafeSVG(getChromeIconSvgString('x', 14))}
                </button>
              `
            : null}
          ${this.type === 'password' && this.passwordToggle && !this.disabled
            ? html`
                <button
                  class="icon-btn"
                  type="button"
                  aria-label=${this.passwordVisible ? 'Hide password' : 'Show password'}
                  aria-pressed=${this.passwordVisible ? 'true' : 'false'}
                  @click=${this.togglePassword}
                >
                  ${unsafeSVG(getChromeIconSvgString(this.passwordVisible ? 'eye-off' : 'eye', 16))}
                </button>
              `
            : null}
          <slot name="suffix"></slot>
        </div>
        ${this.error
          ? html`<div part="error" id=${this.errorId} class="error" role="alert">${this.error}</div>`
          : null}
        ${this.hint
          ? html`<div part="hint" id=${this.hintId} class="hint">${this.hint}</div>`
          : null}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-input': BeInput;
  }
}
