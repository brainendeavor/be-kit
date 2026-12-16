import { LitElement, css, html } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';
import type { BeOption } from './be-option.js';

export interface BeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface BeSelectChangeDetail {
  value: string;
  values: string[];
}

/**
 * `<be-select>` is a form-associated single/multi-select combobox supporting
 * both declarative `<be-option>` children and JS `options` arrays, optional
 * real-time filtering, multi-value `FormData`, and Flux-friendly cancelable
 * `be-change` events.
 *
 * @slot - Declarative `<be-option>` elements.
 * @fires {CustomEvent<BeSelectChangeDetail>} be-change - Cancelable event emitted on selection change (`{ value, values }`).
 *
 * @csspart trigger - Combobox trigger button.
 * @csspart panel - Floating dropdown panel.
 * @csspart listbox - Option list container (`role="listbox"`).
 */
export class BeSelect extends LitElement {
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
        position: relative;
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

      .control-wrap {
        position: relative;
      }

      .trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0.25rem var(--be-control-pad-x, 0.75rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        text-align: left;
        cursor: pointer;
      }

      @supports not (corner-shape: bevel) {
        .trigger {
          clip-path: var(--be-clip-sm, none);
        }

        .trigger:focus-visible {
          box-shadow: inset 0 0 0 var(--be-focus-ring-width, 2px) var(--be-focus-ring, currentColor);
        }
      }

      .trigger:disabled {
        opacity: 0.55;
        background: var(--be-surface-sunken);
        cursor: not-allowed;
      }

      :host([invalid]) .trigger {
        border-color: var(--be-status-danger);
      }

      .trigger-value {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem;
        flex: 1;
        min-width: 0;
      }

      .placeholder {
        color: var(--be-text-muted);
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.0625rem 0.375rem;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
      }

      .chevron {
        display: inline-flex;
        color: var(--be-text-muted);
        flex-shrink: 0;
        transition: transform 120ms ease;
      }

      .trigger[aria-expanded='true'] .chevron {
        transform: rotate(180deg);
      }

      .panel {
        position: absolute;
        top: calc(100% + 0.25rem);
        left: 0;
        right: 0;
        z-index: var(--be-z-dropdown, 100);
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        box-shadow: var(--be-shadow-md);
        overflow: hidden;
      }

      @supports not (corner-shape: bevel) {
        .panel {
          clip-path: var(--be-clip-md, none);
        }
      }

      .panel[hidden] {
        display: none;
      }

      .search-wrap {
        padding: var(--be-space-2, 0.5rem);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .search-input {
        width: 100%;
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 var(--be-space-2, 0.5rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
      }

      .listbox {
        max-height: 14rem;
        overflow-y: auto;
        padding: var(--be-space-1, 0.25rem);
      }

      .option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0.25rem var(--be-space-2, 0.5rem);
        border-radius: var(--be-radius-sm, 0.25rem);
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-primary);
        cursor: pointer;
        user-select: none;
      }

      .option:hover:not([aria-disabled='true']),
      .option[data-highlighted='true'] {
        background: var(--be-surface-hover);
      }

      .option[aria-selected='true'] {
        color: var(--be-accent-text);
        font-weight: 600;
      }

      .option[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .empty {
        padding: var(--be-space-3, 0.75rem);
        text-align: center;
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .hint {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .error {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-status-danger);
      }

      .hidden-slot {
        display: none;
      }
    `,
  ];

  private readonly internals: ElementInternals | null;
  private readonly triggerId = createUniqueId('be-sel-trigger');
  private readonly labelId = createUniqueId('be-sel-lbl');
  private readonly listboxId = createUniqueId('be-sel-list');
  private readonly hintId = createUniqueId('be-sel-hint');
  private readonly errorId = createUniqueId('be-sel-err');

  private defaultValue = '';
  private defaultValues: string[] = [];

  @query('.trigger')
  private triggerEl?: HTMLButtonElement;

  @query('.search-input')
  private searchInputEl?: HTMLInputElement;

  @property({ type: String, reflect: true })
  name = '';

  /** Selected value in single-select mode (or first selected value in multi-select). */
  @property({ type: String })
  value = '';

  /** Selected values in multi-select mode. */
  @property({ attribute: false })
  values: string[] = [];

  /** Programmatic options list (alternative or supplement to `<be-option>` children). */
  @property({ attribute: false })
  options: BeSelectOption[] = [];

  @property({ type: String })
  label = '';

  @property({ type: String })
  placeholder = 'Select an option';

  @property({ type: String })
  hint = '';

  @property({ type: String })
  error = '';

  @property({ type: Boolean, reflect: true })
  multiple = false;

  @property({ type: Boolean, reflect: true })
  filterable = false;

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @property({ type: Boolean, reflect: true })
  invalid = false;

  @state()
  private open = false;

  @state()
  private queryText = '';

  @state()
  private highlightedIndex = 0;

  @state()
  private slottedOptions: BeSelectOption[] = [];

  constructor() {
    super();
    this.internals = typeof this.attachInternals === 'function' ? this.attachInternals() : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.defaultValue = this.value;
    this.defaultValues = [...this.values];
    document.addEventListener('pointerdown', this.handleOutsidePointerDown);
    this.syncSlottedOptions();
    this.syncFormValue();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('pointerdown', this.handleOutsidePointerDown);
  }

  override firstUpdated(): void {
    this.syncFormValue();
    this.syncValidity();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('value') && !this.multiple) {
      this.values = this.value ? [this.value] : [];
      this.syncFormValue();
      this.syncValidity();
    }
    if (changed.has('values') && this.multiple) {
      this.value = this.values[0] ?? '';
      this.syncFormValue();
      this.syncValidity();
    }
    if (changed.has('error') || changed.has('required')) {
      if (this.error) this.invalid = true;
      this.syncValidity();
    }
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
    this.values = [...this.defaultValues];
    this.error = '';
    this.invalid = false;
    this.open = false;
    this.queryText = '';
    this.syncFormValue();
    this.syncValidity();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
    if (disabled) this.open = false;
  }

  checkValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.checkValidity() : true;
  }

  reportValidity(): boolean {
    this.syncValidity();
    return this.internals ? this.internals.reportValidity() : true;
  }

  private getAllOptions(): BeSelectOption[] {
    return this.options.length > 0 ? this.options : this.slottedOptions;
  }

  private getFilteredOptions(): BeSelectOption[] {
    const all = this.getAllOptions();
    const q = this.queryText.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
    );
  }

  private getSelectedSet(): Set<string> {
    if (this.multiple) {
      return new Set(this.values);
    }
    return this.value ? new Set([this.value]) : new Set();
  }

  private syncSlottedOptions(): void {
    const els = Array.from(this.children).filter(
      (el): el is BeOption => el.tagName.toLowerCase() === 'be-option',
    );
    this.slottedOptions = els.map((el) => ({
      value: el.value || el.getAttribute('value') || el.textContent?.trim() || '',
      label: el.displayLabel || el.textContent?.trim() || '',
      disabled: el.disabled || el.hasAttribute('disabled'),
    }));
  }

  private syncFormValue(): void {
    if (!this.internals) return;
    if (this.multiple) {
      const selected = this.values;
      if (selected.length === 0 || !this.name) {
        this.internals.setFormValue(null);
        return;
      }
      const fd = new FormData();
      for (const v of selected) {
        fd.append(this.name, v);
      }
      this.internals.setFormValue(fd);
    } else {
      this.internals.setFormValue(this.value || null);
    }
  }

  private syncValidity(): void {
    if (!this.internals || !this.triggerEl) return;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, this.triggerEl);
      return;
    }
    const isEmpty = this.multiple ? this.values.length === 0 : !this.value;
    if (this.required && isEmpty) {
      this.internals.setValidity(
        { valueMissing: true },
        'Please select an option.',
        this.triggerEl,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  private openMenu(): void {
    if (this.disabled) return;
    this.open = true;
    this.highlightedIndex = 0;
    if (this.filterable) {
      void this.updateComplete.then(() => this.searchInputEl?.focus());
    }
  }

  private closeMenu(restoreFocus = false): void {
    if (!this.open) return;
    this.open = false;
    this.queryText = '';
    if (restoreFocus) {
      this.triggerEl?.focus();
    }
  }

  private selectOption(opt: BeSelectOption): void {
    if (opt.disabled) return;

    let nextValue: string;
    let nextValues: string[];

    if (this.multiple) {
      const set = new Set(this.values);
      if (set.has(opt.value)) {
        set.delete(opt.value);
      } else {
        set.add(opt.value);
      }
      nextValues = Array.from(set);
      nextValue = nextValues[0] ?? '';
    } else {
      nextValue = opt.value;
      nextValues = [opt.value];
    }

    const allowed = emitCancelableEvent<BeSelectChangeDetail>(this, 'be-change', {
      value: nextValue,
      values: nextValues,
    });

    if (allowed) {
      this.value = nextValue;
      this.values = nextValues;
      this.syncFormValue();
      this.syncValidity();
    }

    if (!this.multiple) {
      this.closeMenu(true);
    }
  }

  private readonly handleOutsidePointerDown = (event: PointerEvent): void => {
    if (!this.open) return;
    const path = event.composedPath();
    if (!path.includes(this)) {
      this.closeMenu(false);
    }
  };

  private handleKeyDown(event: KeyboardEvent): void {
    const filtered = this.getFilteredOptions();

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open) {
          this.openMenu();
        } else if (filtered.length > 0) {
          this.highlightedIndex = (this.highlightedIndex + 1) % filtered.length;
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open) {
          this.openMenu();
        } else if (filtered.length > 0) {
          this.highlightedIndex =
            (this.highlightedIndex - 1 + filtered.length) % filtered.length;
        }
        break;
      case 'Home':
        if (this.open && filtered.length > 0) {
          event.preventDefault();
          this.highlightedIndex = 0;
        }
        break;
      case 'End':
        if (this.open && filtered.length > 0) {
          event.preventDefault();
          this.highlightedIndex = filtered.length - 1;
        }
        break;
      case 'Enter':
        if (this.open) {
          event.preventDefault();
          const opt = filtered[this.highlightedIndex];
          if (opt) this.selectOption(opt);
        }
        break;
      case ' ':
        if (!this.open) {
          event.preventDefault();
          this.openMenu();
        } else if (event.target !== this.searchInputEl) {
          event.preventDefault();
          const opt = filtered[this.highlightedIndex];
          if (opt) this.selectOption(opt);
        }
        break;
      case 'Escape':
        if (this.open) {
          event.preventDefault();
          this.closeMenu(true);
        }
        break;
      default:
        break;
    }
  }

  override render() {
    const allOptions = this.getAllOptions();
    const filtered = this.getFilteredOptions();
    const selectedSet = this.getSelectedSet();
    const selectedOptions = allOptions.filter((o) => selectedSet.has(o.value));
    const describedBy = [this.hint ? this.hintId : '', this.error ? this.errorId : '']
      .filter(Boolean)
      .join(' ');
    const activeDescId =
      this.open && filtered[this.highlightedIndex]
        ? `${this.listboxId}-opt-${this.highlightedIndex}`
        : undefined;

    return html`
      <div class="field" @keydown=${this.handleKeyDown}>
        ${this.label
          ? html`
              <span part="label" id=${this.labelId} class="label">
                ${this.label}${this.required ? html`<span class="req" aria-hidden="true">*</span>` : null}
              </span>
            `
          : null}

        <div class="control-wrap">
          <button
            part="trigger"
            id=${this.triggerId}
            class="trigger"
            type="button"
            role="combobox"
            ?disabled=${this.disabled}
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-haspopup="listbox"
            aria-controls=${this.listboxId}
            aria-labelledby=${ifDefined(this.label ? this.labelId : undefined)}
            aria-describedby=${ifDefined(describedBy || undefined)}
            aria-activedescendant=${ifDefined(activeDescId)}
            aria-invalid=${this.invalid || this.error ? 'true' : 'false'}
            @click=${() => (this.open ? this.closeMenu(false) : this.openMenu())}
          >
            <span class="trigger-value">
              ${selectedOptions.length === 0
                ? html`<span class="placeholder">${this.placeholder}</span>`
                : this.multiple
                  ? selectedOptions.map((o) => html`<span class="chip">${o.label}</span>`)
                  : html`<span>${selectedOptions[0]!.label}</span>`}
            </span>
            <span class="chevron" aria-hidden="true">
              ${unsafeSVG(getChromeIconSvgString('chevron-down', 16))}
            </span>
          </button>

          <div part="panel" class="panel" ?hidden=${!this.open}>
            ${this.filterable
              ? html`
                  <div class="search-wrap">
                    <input
                      class="search-input"
                      type="search"
                      placeholder="Filter options..."
                      aria-label="Filter options"
                      .value=${this.queryText}
                      @input=${(e: Event) => {
                        this.queryText = (e.target as HTMLInputElement).value;
                        this.highlightedIndex = 0;
                      }}
                    />
                  </div>
                `
              : null}
            <div
              part="listbox"
              id=${this.listboxId}
              class="listbox"
              role="listbox"
              aria-multiselectable=${this.multiple ? 'true' : 'false'}
              aria-labelledby=${ifDefined(this.label ? this.labelId : undefined)}
            >
              ${filtered.length === 0
                ? html`<div class="empty">No matching options</div>`
                : filtered.map((opt, idx) => {
                    const isSelected = selectedSet.has(opt.value);
                    return html`
                      <div
                        id="${this.listboxId}-opt-${idx}"
                        class="option"
                        role="option"
                        aria-selected=${isSelected ? 'true' : 'false'}
                        aria-disabled=${opt.disabled ? 'true' : 'false'}
                        data-highlighted=${idx === this.highlightedIndex ? 'true' : 'false'}
                        @click=${() => this.selectOption(opt)}
                      >
                        <span>${opt.label}</span>
                        ${isSelected ? unsafeSVG(getChromeIconSvgString('check', 14)) : null}
                      </div>
                    `;
                  })}
            </div>
          </div>
        </div>

        ${this.error
          ? html`<div id=${this.errorId} class="error" role="alert">${this.error}</div>`
          : null}
        ${this.hint ? html`<div id=${this.hintId} class="hint">${this.hint}</div>` : null}

        <div class="hidden-slot">
          <slot @slotchange=${this.syncSlottedOptions}></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-select': BeSelect;
  }
}
