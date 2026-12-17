import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitEvent } from '../../internal/events.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeTextareaEventDetail {
  value: string;
}

/**
 * `<be-textarea>` is a form-associated multi-line text input with optional
 * `auto-resize`, character counter (`show-count`), and `mono` styling.
 *
 * @fires {CustomEvent<BeTextareaEventDetail>} be-input - Emitted on every keystroke (`{ value }`).
 * @fires {CustomEvent<BeTextareaEventDetail>} be-change - Emitted on commit/blur (`{ value }`).
 *
 * @csspart label - Internal label element.
 * @csspart textarea - Native `<textarea>` element.
 * @csspart footer - Hint/error and character counter row.
 */
export class BeTextarea extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    beBaseStyles,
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

      textarea {
        width: 100%;
        min-height: 4.5rem;
        padding: var(--be-space-2, 0.5rem) var(--be-control-pad-x, 0.75rem);
        background-color: var(--be-surface-bg);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        line-height: var(--be-leading-normal, 1.5);
        resize: vertical;
      }

      @supports not (corner-shape: bevel) {
        textarea:focus-visible {
          box-shadow: inset 0 0 0 var(--be-focus-ring-width, 2px) var(--be-focus-ring, currentColor);
        }
      }

      :host([auto-resize]) textarea {
        resize: none;
        overflow-y: hidden;
      }

      :host([mono]) textarea {
        font-family: var(--be-font-mono);
      }

      :host([invalid]) textarea {
        border-color: var(--be-status-danger);
        --_cut-border: var(--be-status-danger);
      }

      textarea:disabled {
        opacity: 0.55;
        background-color: var(--be-surface-sunken);
        cursor: not-allowed;
      }

      .footer {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .messages {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
      }

      .hint {
        color: var(--be-text-muted);
      }

      .error {
        color: var(--be-status-danger);
      }

      .count {
        color: var(--be-text-muted);
        font-variant-numeric: tabular-nums;
        margin-left: auto;
        white-space: nowrap;
      }
    `,
    cutCornerFallback('textarea', 'sm', {
      borderColor: 'var(--_cut-border, var(--be-border-strong))',
      mode: 'background',
    }),
  ];

  private readonly internals: ElementInternals | null;
  private readonly textareaId = createUniqueId('be-textarea');
  private readonly hintId = createUniqueId('be-ta-hint');
  private readonly errorId = createUniqueId('be-ta-err');
  private defaultValue = '';

  @query('textarea')
  private textareaEl?: HTMLTextAreaElement;

  @property({ type: String, reflect: true })
  name = '';

  @property({ type: String })
  value = '';

  @property({ type: String })
  label = '';

  @property({ type: String })
  placeholder = '';

  @property({ type: String })
  hint = '';

  @property({ type: String })
  error = '';

  @property({ type: Number })
  rows = 3;

  @property({ type: Number })
  maxlength?: number;

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  readonly = false;

  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Automatically grows height to fit content. */
  @property({ type: Boolean, reflect: true, attribute: 'auto-resize' })
  autoResize = false;

  /** Displays a live character counter (and `/ maxlength` when set). */
  @property({ type: Boolean, reflect: true, attribute: 'show-count' })
  showCount = false;

  /** Uses `--be-font-mono` (ideal for SQL, JSON, TOML). */
  @property({ type: Boolean, reflect: true })
  mono = false;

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
    if (this.autoResize) this.adjustHeight();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value')) {
      if (this.textareaEl && this.textareaEl.value !== this.value) {
        this.textareaEl.value = this.value;
      }
      this.syncFormValue();
      this.syncValidity();
      if (this.autoResize) this.adjustHeight();
    }
    if (changed.has('error') || changed.has('required')) {
      if (this.error) this.invalid = true;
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
    return this.internals
      ? this.internals.checkValidity()
      : (this.textareaEl?.checkValidity() ?? true);
  }

  reportValidity(): boolean {
    this.syncValidity();
    return this.internals
      ? this.internals.reportValidity()
      : (this.textareaEl?.reportValidity() ?? true);
  }

  private adjustHeight(): void {
    if (!this.textareaEl) return;
    this.textareaEl.style.height = 'auto';
    this.textareaEl.style.height = `${this.textareaEl.scrollHeight}px`;
  }

  private syncFormValue(): void {
    this.internals?.setFormValue(this.value);
  }

  private syncValidity(): void {
    if (!this.internals || !this.textareaEl) return;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, this.textareaEl);
      return;
    }
    this.internals.setValidity(
      this.textareaEl.validity,
      this.textareaEl.validationMessage,
      this.textareaEl,
    );
  }

  private handleInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.syncFormValue();
    this.syncValidity();
    if (this.autoResize) this.adjustHeight();
    emitEvent<BeTextareaEventDetail>(this, 'be-input', { value: this.value });
  }

  private handleChange(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.value = target.value;
    this.syncFormValue();
    this.syncValidity();
    emitEvent<BeTextareaEventDetail>(this, 'be-change', { value: this.value });
  }

  override render() {
    const describedBy = [this.hint ? this.hintId : '', this.error ? this.errorId : '']
      .filter(Boolean)
      .join(' ');
    const isInvalid = this.invalid || Boolean(this.error);

    return html`
      <div class="field">
        ${this.label
          ? html`
              <label part="label" class="label" for=${this.textareaId}>
                ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : null}
              </label>
            `
          : null}
        <textarea
          part="textarea"
          id=${this.textareaId}
          .value=${this.value}
          name=${this.name}
          rows=${this.rows}
          placeholder=${this.placeholder}
          maxlength=${ifDefined(this.maxlength)}
          ?required=${this.required}
          ?disabled=${this.disabled}
          ?readonly=${this.readonly}
          aria-invalid=${isInvalid ? 'true' : 'false'}
          aria-describedby=${ifDefined(describedBy || undefined)}
          @input=${this.handleInput}
          @change=${this.handleChange}
        ></textarea>
        ${this.hint || this.error || this.showCount
          ? html`
              <div part="footer" class="footer">
                <div class="messages">
                  ${this.error
                    ? html`<div id=${this.errorId} class="error" role="alert">${this.error}</div>`
                    : null}
                  ${this.hint ? html`<div id=${this.hintId} class="hint">${this.hint}</div>` : null}
                </div>
                ${this.showCount
                  ? html`
                      <span class="count" aria-live="off">
                        ${this.value.length}${this.maxlength ? ` / ${this.maxlength}` : ''}
                      </span>
                    `
                  : null}
              </div>
            `
          : null}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-textarea': BeTextarea;
  }
}
