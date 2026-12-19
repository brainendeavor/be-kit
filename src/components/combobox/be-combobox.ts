import { LitElement, css, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export type BeComboboxOptionInput = string | BeComboboxOption;

export interface BeComboboxChangeDetail {
  value: string;
  values: string[];
}

/**
 * `<be-combobox>` is a searchable single- or multi-select combobox with removable
 * chips, keyboard navigation, and cancelable `be-change`.
 *
 * @fires {CustomEvent<BeComboboxChangeDetail>} be-change - Cancelable event emitted when selection changes (`{ value, values }`).
 *
 * @csspart base - Outer field wrapper.
 * @csspart control - Input + chip container.
 * @csspart listbox - Dropdown option list.
 * @csspart chip - Selected item chip in `multiple` mode.
 */
export class BeCombobox extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
        position: relative;
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      .control {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.375rem;
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0.25rem var(--be-space-2, 0.5rem);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.375rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        cursor: text;
      }

      .control:focus-within {
        border-color: var(--be-accent-primary);
        outline: 2px solid color-mix(in oklch, var(--be-accent-primary) 25%, transparent);
        outline-offset: -1px;
      }

      :host([disabled]) .control {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.125rem 0.5rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
      }

      .chip button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        padding: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
      }

      input {
        flex: 1 1 6rem;
        min-width: 4rem;
        border: 0;
        padding: 0.125rem 0;
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        outline: none;
      }

      .listbox {
        position: absolute;
        top: calc(100% + 0.25rem);
        left: 0;
        right: 0;
        z-index: var(--be-z-dropdown, 100);
        max-height: 15rem;
        overflow-y: auto;
        padding: 0.25rem;
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.375rem);
        box-shadow: var(--be-shadow-md);
      }

      .option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-height: 2rem;
        padding: 0.375rem 0.5rem;
        border: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        text-align: left;
        cursor: pointer;
      }

      .option:hover:not(:disabled),
      .option[data-highlighted='true'] {
        background: var(--be-surface-hover);
      }

      .option[aria-selected='true'] {
        color: var(--be-accent-text);
        font-weight: 600;
      }

      .option:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .empty {
        padding: 0.5rem;
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
        text-align: center;
      }
    `,
  ];

  private readonly inputId = createUniqueId('be-cb-input');
  private readonly listboxId = createUniqueId('be-cb-list');

  @property({ type: String })
  label = '';

  @property({ type: String })
  placeholder = 'Select or search...';

  /** Options list (strings or `{ value, label, description?, disabled? }` objects). */
  @property({ attribute: false })
  options: BeComboboxOptionInput[] = [];

  /** Selected value in single-select mode. */
  @property({ type: String })
  value = '';

  /** Selected values in `multiple` mode. */
  @property({ attribute: false })
  values: string[] = [];

  /** Enables multi-selection with removable chips. */
  @property({ type: Boolean, reflect: true })
  multiple = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @state() private open = false;
  @state() private query = '';
  @state() private highlightedIndex = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('pointerdown', this.handleOutsidePointer);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('pointerdown', this.handleOutsidePointer);
  }

  private readonly handleOutsidePointer = (event: PointerEvent): void => {
    if (!this.open) return;
    if (!event.composedPath().includes(this)) {
      this.open = false;
    }
  };

  private normalizedOptions(): BeComboboxOption[] {
    return this.options.map((opt) =>
      typeof opt === 'string' ? { value: opt, label: opt } : opt,
    );
  }

  private filteredOptions(): BeComboboxOption[] {
    const q = this.query.trim().toLowerCase();
    const all = this.normalizedOptions();
    if (!q) return all;
    return all.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.description?.toLowerCase().includes(q) ?? false),
    );
  }

  private isSelected(val: string): boolean {
    return this.multiple ? this.values.includes(val) : this.value === val;
  }

  private commitSelection(nextValue: string, nextValues: string[]): void {
    const allowed = emitCancelableEvent<BeComboboxChangeDetail>(this, 'be-change', {
      value: nextValue,
      values: nextValues,
    });
    if (allowed) {
      this.value = nextValue;
      this.values = nextValues;
    }
  }

  private toggleOption(opt: BeComboboxOption): void {
    if (opt.disabled) return;
    if (this.multiple) {
      const exists = this.values.includes(opt.value);
      const nextValues = exists
        ? this.values.filter((v) => v !== opt.value)
        : [...this.values, opt.value];
      this.commitSelection(nextValues[0] ?? '', nextValues);
      this.query = '';
    } else {
      this.commitSelection(opt.value, [opt.value]);
      this.query = opt.label;
      this.open = false;
    }
  }

  private removeChip(val: string): void {
    if (this.disabled) return;
    const nextValues = this.values.filter((v) => v !== val);
    this.commitSelection(nextValues[0] ?? '', nextValues);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const opts = this.filteredOptions();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.open = true;
      this.highlightedIndex = opts.length > 0 ? (this.highlightedIndex + 1) % opts.length : 0;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.open = true;
      this.highlightedIndex =
        opts.length > 0 ? (this.highlightedIndex - 1 + opts.length) % opts.length : 0;
    } else if (event.key === 'Enter' && this.open) {
      event.preventDefault();
      const target = opts[this.highlightedIndex];
      if (target) this.toggleOption(target);
    } else if (event.key === 'Escape') {
      this.open = false;
    } else if (event.key === 'Backspace' && this.multiple && !this.query && this.values.length > 0) {
      this.removeChip(this.values[this.values.length - 1]!);
    }
  }

  override render() {
    const allOpts = this.normalizedOptions();
    const filtered = this.filteredOptions();
    const labelMap = new Map(allOpts.map((o) => [o.value, o.label]));

    return html`
      <div part="base" class="base">
        ${this.label ? html`<label for=${this.inputId}>${this.label}</label>` : nothing}
        <div
          part="control"
          class="control"
          @click=${() => {
            if (!this.disabled) {
              this.open = true;
              this.renderRoot.querySelector('input')?.focus();
            }
          }}
        >
          ${this.multiple
            ? this.values.map(
                (val) => html`
                  <span part="chip" class="chip">
                    <span>${labelMap.get(val) ?? val}</span>
                    <button
                      type="button"
                      aria-label="Remove ${labelMap.get(val) ?? val}"
                      @click=${(e: MouseEvent) => {
                        e.stopPropagation();
                        this.removeChip(val);
                      }}
                    >
                      ${unsafeSVG(getChromeIconSvgString('x', 11))}
                    </button>
                  </span>
                `,
              )
            : nothing}
          <input
            id=${this.inputId}
            type="text"
            role="combobox"
            autocomplete="off"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-controls=${this.listboxId}
            aria-autocomplete="list"
            placeholder=${this.multiple && this.values.length > 0 ? '' : this.placeholder}
            .value=${this.query}
            ?disabled=${this.disabled}
            @focus=${() => {
              if (!this.disabled) this.open = true;
            }}
            @input=${(e: Event) => {
              this.query = (e.target as HTMLInputElement).value;
              this.highlightedIndex = 0;
              this.open = true;
            }}
            @keydown=${this.handleKeyDown}
          />
        </div>

        ${this.open
          ? html`
              <div
                part="listbox"
                id=${this.listboxId}
                class="listbox"
                role="listbox"
                aria-multiselectable=${this.multiple ? 'true' : 'false'}
              >
                ${filtered.length === 0
                  ? html`<div class="empty">No matching options</div>`
                  : filtered.map((opt, idx) => {
                      const selected = this.isSelected(opt.value);
                      return html`
                        <button
                          type="button"
                          class="option"
                          role="option"
                          aria-selected=${selected ? 'true' : 'false'}
                          data-highlighted=${idx === this.highlightedIndex ? 'true' : 'false'}
                          ?disabled=${opt.disabled}
                          @click=${() => this.toggleOption(opt)}
                        >
                          <span>${opt.label}</span>
                          ${selected
                            ? unsafeSVG(getChromeIconSvgString('check', 14))
                            : nothing}
                        </button>
                      `;
                    })}
              </div>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-combobox': BeCombobox;
  }
}
