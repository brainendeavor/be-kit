import { LitElement, css, html, type TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { defineElement } from '../../internal/define.js';
import {
  beJsonSyntaxStyles,
  formatJsonString,
  renderHighlightedJson,
} from '../../internal/json-highlight.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import { BeCopyButton } from '../copy-button/be-copy-button.js';

export type BeCodeHighlighter = (code: string, language: string) => TemplateResult | string;

/**
 * `<be-code-block>` is a lightweight monospace code/payload viewer for JSON,
 * SQL, TOML, and plain text with optional line numbers, word-wrap toggle,
 * built-in JSON pretty-printing & OKLCH syntax highlighting, `<be-copy-button>`,
 * and an optional pluggable syntax-highlighter hook.
 *
 * @csspart base - Outer code container.
 * @csspart header - Language label & toolbar bar.
 * @csspart pre - Scrollable `<pre>` region.
 * @cssprop --be-code-max-height - Maximum scrollable height of the code block (default `24rem`).
 * @cssprop --be-json-key - Syntax color for JSON property keys.
 * @cssprop --be-json-string - Syntax color for JSON string values.
 * @cssprop --be-json-number - Syntax color for JSON numeric values.
 * @cssprop --be-json-boolean - Syntax color for JSON booleans.
 * @cssprop --be-json-null - Syntax color for JSON `null`.
 */
export class BeCodeBlock extends LitElement {
  static override styles = [
    beBaseStyles,
    beJsonSyntaxStyles,
    cutCornerFallback('.frame', 'md', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: block;
      }

      .frame {
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-sunken);
        overflow: hidden;
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-raised);
        border-bottom: 1px solid var(--be-border-subtle);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .lang {
        font-family: var(--be-font-mono);
        font-weight: 600;
        text-transform: uppercase;
        color: var(--be-text-muted);
      }

      .actions {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }

      .wrap-btn {
        min-height: 1.75rem;
        padding: 0 0.5rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        cursor: pointer;
      }

      .wrap-btn[aria-pressed='true'] {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        border-color: var(--be-accent-primary);
        --_cut-border: var(--be-accent-primary);
      }

      pre {
        margin: 0;
        padding: var(--be-space-3, 0.75rem);
        overflow: auto;
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
        line-height: 1.55;
        color: var(--be-text-primary);
        max-height: var(--be-code-max-height, 24rem);
      }

      :host([wrap]) pre {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .line {
        display: flex;
        gap: var(--be-space-3, 0.75rem);
      }

      .ln {
        min-width: 2rem;
        text-align: right;
        color: var(--be-text-muted);
        user-select: none;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
    `,
  ];

  @property({ type: String })
  code = '';

  @property({ type: String })
  language = 'text';

  @property({ type: Boolean, reflect: true, attribute: 'line-numbers' })
  lineNumbers = false;

  @property({ type: Boolean, reflect: true })
  wrap = false;

  /** Pretty-prints minified JSON when `language="json"`. */
  @property({ type: Boolean, reflect: true })
  pretty = false;

  /** Optional pluggable highlighter hook (Shiki, Prism, etc.). */
  @property({ attribute: false })
  highlighter?: BeCodeHighlighter;

  override connectedCallback(): void {
    super.connectedCallback();
    defineElement('be-copy-button', BeCopyButton);
  }

  override render() {
    const isJson = this.language.toLowerCase() === 'json';
    const displayCode = isJson && this.pretty ? formatJsonString(this.code, 2).text : this.code;
    const lines = displayCode.split('\n');
    const highlighted = this.highlighter ? this.highlighter(displayCode, this.language) : null;

    return html`
      <div part="base" class="frame">
        <div part="header" class="header">
          <span class="lang">${this.language}</span>
          <div class="actions">
            <button
              class="wrap-btn"
              type="button"
              aria-pressed=${this.wrap ? 'true' : 'false'}
              @click=${() => (this.wrap = !this.wrap)}
            >
              Wrap
            </button>
            <be-copy-button .value=${displayCode} show-label></be-copy-button>
          </div>
        </div>
        <pre part="pre" tabindex="0"><code>${highlighted !== null
          ? highlighted
          : this.lineNumbers
            ? lines.map(
                (line, idx) =>
                  html`<div class="line"><span class="ln" aria-hidden="true">${idx + 1}</span><span>${line ? (isJson ? renderHighlightedJson(line) : line) : ' '}</span></div>`,
              )
            : isJson
              ? renderHighlightedJson(displayCode)
              : displayCode}</code></pre>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-code-block': BeCodeBlock;
  }
}
