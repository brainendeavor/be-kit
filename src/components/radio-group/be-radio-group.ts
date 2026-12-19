import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeRadioChangeDetail {
  value: string;
}

/**
 * `<be-radio>` represents a single radio option inside `<be-radio-group>`.
 *
 * @slot - Option label.
 * @csspart base - Interactive option container.
 * @csspart dot - Visual radio circle.
 */
export class BeRadio extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        display: flex;
        align-items: flex-start;
        gap: var(--be-space-2, 0.5rem);
        min-height: 1.75rem;
        padding: 0.25rem 0.125rem;
        border-radius: var(--be-radius-subtle, 0.375rem);
        cursor: pointer;
        user-select: none;
        outline: none;
      }

      :host([variant='card']) .base {
        padding: var(--be-space-3, 0.75rem);
        border: 1px solid var(--be-border-subtle);
        background: var(--be-surface-raised);
        transition: border-color 120ms ease, background-color 120ms ease;
      }

      :host([variant='card']) .base:hover {
        background: var(--be-surface-hover);
      }

      :host([variant='card'][checked]) .base {
        border-color: var(--be-accent-primary);
        background: var(--be-accent-subtle);
      }

      :host([disabled]) .base {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .dot {
        margin-top: 0.125rem;
        width: 1rem;
        height: 1rem;
        border-radius: 9999px;
        border: 1.5px solid var(--be-border-strong);
        background: var(--be-surface-bg);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: border-color 120ms ease;
      }

      :host([checked]) .dot {
        border-color: var(--be-accent-primary);
      }

      .dot::after {
        content: '';
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 9999px;
        background: var(--be-accent-primary);
        transform: scale(0);
        transition: transform 120ms ease;
      }

      :host([checked]) .dot::after {
        transform: scale(1);
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
      }

      .label {
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 500;
        color: var(--be-text-primary);
      }

      .desc {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }
    `,
  ];

  @property({ type: String, reflect: true })
  value = '';

  @property({ type: Boolean, reflect: true })
  checked = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: String })
  description = '';

  @property({ type: String, reflect: true })
  variant: 'default' | 'card' = 'default';

  focusRadio(): void {
    this.renderRoot.querySelector<HTMLElement>('.base')?.focus();
  }

  override render() {
    return html`
      <div
        part="base"
        class="base"
        role="radio"
        aria-checked=${this.checked ? 'true' : 'false'}
        aria-disabled=${this.disabled ? 'true' : 'false'}
        tabindex=${this.disabled ? -1 : this.checked ? 0 : -1}
      >
        <span part="dot" class="dot" aria-hidden="true"></span>
        <span class="content">
          <span class="label"><slot></slot></span>
          ${this.description ? html`<span class="desc">${this.description}</span>` : nothing}
        </span>
      </div>
    `;
  }
}

/**
 * `<be-radio-group>` manages a group of `<be-radio>` options with roving
 * keyboard navigation, optional `variant="card"`, and cancelable `be-change`.
 *
 * @slot - `<be-radio>` elements.
 * @fires {CustomEvent<BeRadioChangeDetail>} be-change - Cancelable event emitted when selection changes (`{ value }`).
 * @csspart base - Outer fieldset wrapper.
 * @csspart group - Radiogroup container.
 */
export class BeRadioGroup extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
      }

      .legend {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      .group {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
      }

      :host([orientation='horizontal']) .group {
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--be-space-3, 0.75rem);
      }

      :host([variant='card'][orientation='horizontal']) .group {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
      }
    `,
  ];

  private readonly labelId = createUniqueId('be-rg-label');

  @property({ type: String })
  label = '';

  @property({ type: String, reflect: true })
  value = '';

  @property({ type: String, reflect: true })
  orientation: 'vertical' | 'horizontal' = 'vertical';

  @property({ type: String, reflect: true })
  variant: 'default' | 'card' = 'default';

  @property({ type: Boolean, reflect: true })
  disabled = false;

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value') || changed.has('variant') || changed.has('disabled')) {
      this.syncRadios();
    }
  }

  private getRadios(): BeRadio[] {
    return Array.from(this.children).filter((el): el is BeRadio => el.tagName === 'BE-RADIO');
  }

  private syncRadios(): void {
    const radios = this.getRadios();
    let hasChecked = false;
    for (const r of radios) {
      r.variant = this.variant;
      if (this.disabled) r.disabled = true;
      r.checked = r.value === this.value;
      if (r.checked) hasChecked = true;
    }
    if (!hasChecked && radios.length > 0) {
      const firstEnabled = radios.find((r) => !r.disabled);
      const base = firstEnabled?.renderRoot.querySelector<HTMLElement>('.base');
      if (base) base.tabIndex = 0;
    }
  }

  private selectRadio(radio: BeRadio, focus = false): void {
    if (this.disabled || radio.disabled || radio.value === this.value) return;
    const allowed = emitCancelableEvent<BeRadioChangeDetail>(this, 'be-change', {
      value: radio.value,
    });
    if (allowed) {
      this.value = radio.value;
      this.syncRadios();
      if (focus) radio.focusRadio();
    }
  }

  private handleClick(event: MouseEvent): void {
    const radio = (event.target as HTMLElement | null)?.closest('be-radio') as BeRadio | null;
    if (radio) {
      this.selectRadio(radio);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const radios = this.getRadios().filter((r) => !r.disabled);
    if (radios.length === 0) return;
    const currentIdx = Math.max(
      0,
      radios.findIndex((r) => r.checked),
    );
    let nextIdx = currentIdx;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % radios.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + radios.length) % radios.length;
    } else if (event.key === ' ') {
      event.preventDefault();
      const target = (event.target as HTMLElement | null)?.closest('be-radio') as BeRadio | null;
      if (target) this.selectRadio(target);
      return;
    } else {
      return;
    }
    event.preventDefault();
    this.selectRadio(radios[nextIdx]!, true);
  }

  override render() {
    return html`
      <div part="base" class="base">
        ${this.label ? html`<span id=${this.labelId} class="legend">${this.label}</span>` : nothing}
        <div
          part="group"
          class="group"
          role="radiogroup"
          aria-labelledby=${this.label ? this.labelId : nothing}
          @click=${this.handleClick}
          @keydown=${this.handleKeyDown}
        >
          <slot @slotchange=${this.syncRadios}></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-radio-group': BeRadioGroup;
    'be-radio': BeRadio;
  }
}
