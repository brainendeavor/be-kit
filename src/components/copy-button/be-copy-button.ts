import { LitElement, css, html } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeCopyDetail {
  value: string;
}

/**
 * `<be-copy-button>` copies a string to the clipboard with built-in copied
 * visual feedback and screen-reader announcement.
 *
 * @fires {CustomEvent<BeCopyDetail>} be-copy - Emitted after copying (`{ value }`).
 * @csspart button - Underlying `<button>` element.
 */
export class BeCopyButton extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('button', 'sm', { borderColor: 'var(--_cut-border, var(--be-border-strong))' }),
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.375rem;
        min-width: 1.75rem;
        min-height: 1.75rem;
        padding: 0 0.375rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-bg);
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      @supports not (corner-shape: bevel) {
        button:focus-visible {
          box-shadow: inset 0 0 0 var(--be-focus-ring-width, 2px) var(--be-focus-ring, currentColor);
        }
      }

      button:hover:not(:disabled) {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      button[data-copied='true'] {
        color: var(--be-status-success);
        border-color: var(--be-status-success);
        --_cut-border: var(--be-status-success);
      }
    `,
  ];

  private resetTimer?: ReturnType<typeof setTimeout>;

  /** Text to copy to the clipboard. */
  @property({ type: String })
  value = '';

  /** Accessible button label before copying. */
  @property({ type: String })
  label = 'Copy to clipboard';

  /** Accessible label & optional text shown while copied. */
  @property({ type: String, attribute: 'copied-label' })
  copiedLabel = 'Copied';

  /** Displays visible text next to the icon when true. */
  @property({ type: Boolean, attribute: 'show-label' })
  showLabel = false;

  /** Duration in ms to show the copied checkmark. */
  @property({ type: Number })
  duration = 1800;

  @state()
  private copied = false;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.resetTimer !== undefined) clearTimeout(this.resetTimer);
  }

  private async handleCopy(): Promise<void> {
    if (!this.value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(this.value);
      }
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }

    this.copied = true;
    emitEvent<BeCopyDetail>(this, 'be-copy', { value: this.value });
    announce(`${this.copiedLabel} to clipboard`);

    if (this.resetTimer !== undefined) clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => {
      this.copied = false;
    }, this.duration);
  }

  override render() {
    const activeLabel = this.copied ? this.copiedLabel : this.label;
    return html`
      <button
        part="button"
        type="button"
        data-copied=${this.copied ? 'true' : 'false'}
        aria-label=${activeLabel}
        title=${activeLabel}
        @click=${this.handleCopy}
      >
        ${unsafeSVG(getChromeIconSvgString(this.copied ? 'check' : 'copy', 14))}
        ${this.showLabel ? html`<span>${this.copied ? this.copiedLabel : 'Copy'}</span>` : null}
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-copy-button': BeCopyButton;
  }
}
