import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeSliderTone = 'accent' | 'success' | 'warn' | 'danger';

export interface BeSliderChangeDetail {
  value: number;
}

/**
 * `<be-slider>` is an accessible range input with live tabular value readout,
 * semantic tone styling, and cancelable `be-change`.
 *
 * @fires {CustomEvent<BeSliderChangeDetail>} be-input - Emitted continuously as the thumb moves (`{ value }`).
 * @fires {CustomEvent<BeSliderChangeDetail>} be-change - Cancelable event emitted when the value commits (`{ value }`).
 *
 * @csspart base - Outer wrapper.
 * @csspart header - Label and numeric readout row.
 * @csspart input - Native `<input type="range">` element.
 * @csspart value - Tabular readout pill.
 */
export class BeSlider extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
        --_accent: var(--be-accent-primary);
      }

      :host([tone='success']) {
        --_accent: var(--be-status-success);
      }
      :host([tone='warn']) {
        --_accent: var(--be-status-warn);
      }
      :host([tone='danger']) {
        --_accent: var(--be-status-danger);
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
      }

      label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      .value {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--_accent);
      }

      input[type='range'] {
        width: 100%;
        min-height: 1.5rem;
        margin: 0;
        accent-color: var(--_accent);
        cursor: pointer;
      }

      input[type='range']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .hint {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }
    `,
  ];

  private readonly inputId = createUniqueId('be-slider');

  @property({ type: String })
  label = '';

  @property({ type: Number })
  value = 0;

  @property({ type: Number })
  min = 0;

  @property({ type: Number })
  max = 100;

  @property({ type: Number })
  step = 1;

  @property({ type: String })
  unit = '';

  @property({ type: Boolean, attribute: 'show-value' })
  showValue = true;

  @property({ type: String, reflect: true })
  tone: BeSliderTone = 'accent';

  @property({ type: String })
  hint = '';

  @property({ type: Boolean, reflect: true })
  disabled = false;

  private handleInput(event: Event): void {
    const next = Number((event.target as HTMLInputElement).value);
    this.value = next;
    emitEvent<BeSliderChangeDetail>(this, 'be-input', { value: next });
  }

  private handleChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const prev = this.value;
    const next = Number(input.value);
    const allowed = emitCancelableEvent<BeSliderChangeDetail>(this, 'be-change', { value: next });
    if (allowed) {
      this.value = next;
    } else {
      input.value = String(prev);
      this.value = prev;
    }
  }

  override render() {
    return html`
      <div part="base" class="base">
        ${this.label || this.showValue
          ? html`
              <div part="header" class="header">
                ${this.label
                  ? html`<label for=${this.inputId}>${this.label}</label>`
                  : html`<span></span>`}
                ${this.showValue
                  ? html`<span part="value" class="value">${this.value}${this.unit}</span>`
                  : nothing}
              </div>
            `
          : nothing}
        <input
          part="input"
          id=${this.inputId}
          type="range"
          min=${String(this.min)}
          max=${String(this.max)}
          step=${String(this.step)}
          .value=${String(this.value)}
          ?disabled=${this.disabled}
          aria-label=${this.label || 'Slider'}
          @input=${this.handleInput}
          @change=${this.handleChange}
        />
        ${this.hint ? html`<span class="hint">${this.hint}</span>` : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-slider': BeSlider;
  }
}
