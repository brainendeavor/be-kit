import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

/**
 * `<be-option>` declaratively defines an option inside `<be-select>`.
 */
export class BeOption extends LitElement {
  /** Submitted value for this option. */
  @property({ type: String, reflect: true })
  value = '';

  /** Optional explicit label (defaults to textContent). */
  @property({ type: String })
  label = '';

  /** Disables selecting this option. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  get displayLabel(): string {
    return this.label || this.textContent?.trim() || this.value;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-option': BeOption;
  }
}
