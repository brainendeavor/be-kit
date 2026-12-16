import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeSwitchChangeDetail {
  checked: boolean;
  value: string;
}

/**
 * `<be-switch>` is a form-associated toggle switch (`role="switch"`) with
 * `ElementInternals` support and cancelable `be-change` for Flux interop.
 *
 * @slot - Switch label text.
 * @fires {CustomEvent<BeSwitchChangeDetail>} be-change - Cancelable event emitted when toggled (`{ checked, value }`).
 * @csspart track - Switch pill track.
 * @csspart thumb - Sliding circular thumb.
 */
export class BeSwitch extends LitElement {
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
        width: 2.5rem;
        height: 1.5rem;
        margin: 0;
        cursor: inherit;
      }

      .track {
        position: relative;
        display: inline-flex;
        align-items: center;
        width: 2.375rem;
        height: 1.375rem;
        padding: 0.125rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-sunken);
        border: 1.5px solid var(--be-border-strong);
        flex-shrink: 0;
        transition: background-color 140ms ease, border-color 140ms ease;
      }

      .thumb {
        width: 0.875rem;
        height: 0.875rem;
        border-radius: 50%;
        background: var(--be-text-secondary);
        transform: translateX(0);
        transition: transform 140ms ease, background-color 140ms ease;
      }

      :host([checked]) .track {
        background: var(--be-accent-primary);
        border-color: var(--be-accent-primary);
      }

      :host([checked]) .thumb {
        background: var(--be-accent-on-solid);
        transform: translateX(1rem);
      }

      input:focus-visible + .track {
        outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
        outline-offset: var(--be-focus-ring-offset, 2px);
      }

      @media (forced-colors: active) {
        .track {
          border-color: CanvasText;
        }
        .thumb {
          background: CanvasText;
        }
        :host([checked]) .track {
          background: Highlight;
          border-color: Highlight;
        }
        :host([checked]) .thumb {
          background: HighlightText;
        }
      }
    `,
  ];

  private readonly internals: ElementInternals | null;
  private readonly inputId = createUniqueId('be-sw');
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
    this.syncFormValue();
    this.syncValidity();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('checked') || changed.has('value')) {
      if (this.inputEl) this.inputEl.checked = this.checked;
      this.syncFormValue();
      this.syncValidity();
    }
    if (changed.has('required')) {
      this.syncValidity();
    }
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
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

  private syncFormValue(): void {
    this.internals?.setFormValue(this.checked ? this.value : null);
  }

  private syncValidity(): void {
    if (!this.internals || !this.inputEl) return;
    if (this.required && !this.checked) {
      this.internals.setValidity(
        { valueMissing: true },
        'This toggle must be enabled.',
        this.inputEl,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  private handleChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const nextChecked = target.checked;
    const allowed = emitCancelableEvent<BeSwitchChangeDetail>(this, 'be-change', {
      checked: nextChecked,
      value: this.value,
    });
    if (allowed) {
      this.checked = nextChecked;
    } else {
      target.checked = this.checked;
    }
  }

  override render() {
    return html`
      <label class="wrapper" for=${this.inputId}>
        <input
          id=${this.inputId}
          type="checkbox"
          role="switch"
          .checked=${this.checked}
          aria-checked=${this.checked ? 'true' : 'false'}
          ?disabled=${this.disabled}
          ?required=${this.required}
          @change=${this.handleChange}
        />
        <span part="track" class="track" aria-hidden="true">
          <span part="thumb" class="thumb"></span>
        </span>
        <span><slot></slot></span>
      </label>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-switch': BeSwitch;
  }
}
