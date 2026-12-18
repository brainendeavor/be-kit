import { LitElement, css, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeKvCopyDetail {
  label: string;
  value: string;
}

/**
 * `<be-kv-item>` represents a single key-value row inside `<be-kv-list>`,
 * with optional monospace typography (`mono`), truncation (`truncate`), and
 * an accessible inline clipboard copy button (`copyable`).
 *
 * @slot - Optional rich value content (falls back to the `value` property).
 * @slot label - Optional custom label content (overrides the `label` property).
 *
 * @fires {CustomEvent<BeKvCopyDetail>} be-copy - Emitted when the value is copied (`{ label, value }`).
 *
 * @csspart item - Outer `role="listitem"` grid row.
 * @csspart label - Label cell.
 * @csspart value - Value cell container.
 * @csspart copy-button - Inline copy `<button>` when `copyable` is enabled.
 */
export class BeKvItem extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .row {
        display: grid;
        grid-template-columns: var(--_kv-columns, var(--be-kv-label-width, 9rem) minmax(0, 1fr));
        column-gap: var(--_kv-gap, var(--be-space-3, 0.75rem));
        row-gap: var(--_kv-row-gap, 0.125rem);
        align-items: baseline;
        padding: var(--be-space-2, 0.5rem) 0;
        border-bottom: var(--_kv-border, 1px solid var(--be-border-subtle));
      }

      :host(:last-of-type) .row {
        border-bottom: none;
      }

      .label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        color: var(--be-text-muted);
        line-height: var(--be-leading-normal, 1.5);
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .value-wrap {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        min-width: 0;
      }

      .value {
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-primary);
        line-height: var(--be-leading-normal, 1.5);
        min-width: 0;
        overflow-wrap: anywhere;
      }

      :host([mono]) .value {
        font-family: var(--be-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-variant-numeric: tabular-nums;
        font-size: var(--be-text-xs, 0.75rem);
      }

      :host([truncate]) .value {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        overflow-wrap: normal;
      }

      .copy-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-width: 1.5rem;
        min-height: 1.5rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
      }

      .copy-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
        border-color: var(--be-border-subtle);
      }

      .copy-btn[data-copied='true'] {
        color: var(--be-status-success);
        border-color: var(--be-status-success);
      }
    `,
  ];

  private resetTimer?: ReturnType<typeof setTimeout>;

  /** Field label text. */
  @property({ type: String })
  label = '';

  /** Field value text (can also be supplied via the default slot). */
  @property({ type: String })
  value = '';

  /** Renders the value in monospace (`--be-font-mono`) with tabular numerals. */
  @property({ type: Boolean, reflect: true })
  mono = false;

  /** Renders an inline clipboard copy button next to the value. */
  @property({ type: Boolean, reflect: true })
  copyable = false;

  /** Truncates overflowing values to a single line with ellipsis. */
  @property({ type: Boolean, reflect: true })
  truncate = false;

  @state()
  private copied = false;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.resetTimer !== undefined) clearTimeout(this.resetTimer);
  }

  private getCopyValue(): string {
    return this.value || this.textContent?.trim() || '';
  }

  private async handleCopy(): Promise<void> {
    const text = this.getCopyValue();
    if (!text) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }

    this.copied = true;
    emitEvent<BeKvCopyDetail>(this, 'be-copy', { label: this.label, value: text });
    announce(`Copied ${this.label || 'value'} to clipboard`);

    if (this.resetTimer !== undefined) clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => {
      this.copied = false;
    }, 1800);
  }

  override render() {
    const copyLabel = this.copied
      ? `Copied ${this.label || 'value'}`
      : `Copy ${this.label || 'value'}`;

    return html`
      <div part="item" class="row" role="listitem">
        <div part="label" class="label">
          <slot name="label">${this.label}</slot>
        </div>
        <div class="value-wrap">
          <div
            part="value"
            class="value"
            title=${this.truncate && this.value ? this.value : nothing}
          >
            <slot>${this.value}</slot>
          </div>
          ${this.copyable
            ? html`
                <button
                  part="copy-button"
                  type="button"
                  class="copy-btn"
                  data-copied=${this.copied ? 'true' : 'false'}
                  aria-label=${copyLabel}
                  title=${copyLabel}
                  @click=${this.handleCopy}
                >
                  ${unsafeSVG(getChromeIconSvgString(this.copied ? 'check' : 'copy', 13))}
                </button>
              `
            : nothing}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-kv-item': BeKvItem;
  }
}
