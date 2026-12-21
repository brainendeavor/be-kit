import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { copyTextToClipboard } from '../../internal/clipboard.js';
import { defineElement } from '../../internal/define.js';
import { emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import {
  beJsonSyntaxStyles,
  formatJsonString,
  renderHighlightedJson,
} from '../../internal/json-highlight.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import { BeCopyButton } from '../copy-button/be-copy-button.js';
import { evaluateJqLite } from './jq-lite.js';

export type BeJsonViewMode = 'tree' | 'raw';

export type BeJsonQueryEngine = (
  data: unknown,
  query: string,
) => unknown | Promise<unknown>;

export interface BeJsonQueryChangeDetail {
  query: string;
  matchCount: number;
  error: string;
}

export interface BeJsonCopyDetail {
  path: string;
  value: string;
}

/**
 * `<be-json-viewer>` is an interactive JSON inspector with collapsible tree
 * and syntax-highlighted raw views, built-in zero-dependency `jq`-lite
 * querying/filtering, a pluggable `queryEngine` hook (e.g. `jq-web`,
 * `jsonata`, `jmespath`), and click-to-copy JSON paths.
 *
 * @fires {CustomEvent<BeJsonQueryChangeDetail>} be-query-change - Emitted when the query expression updates (`{ query, matchCount, error }`).
 * @fires {CustomEvent<BeJsonCopyDetail>} be-copy - Emitted when a node path or JSON value is copied (`{ path, value }`).
 *
 * @csspart base - Outer viewer frame.
 * @csspart toolbar - Top mode switcher and copy bar.
 * @csspart mode-switch - Segmented `Tree | Raw` mode toggle group.
 * @csspart tree-actions - Inline `Expand all` / `Collapse all` action strip inside tree mode.
 * @csspart query-input - `jq`-style query `<input>` element.
 * @csspart body - Scrollable content region.
 * @csspart tree - Interactive collapsible tree container.
 * @csspart raw - Raw pretty-printed `<pre>` container.
 *
 * @cssprop --be-json-max-height - Maximum scrollable height of the viewer body when `fill` is not set (default `28rem`).
 * @cssprop --be-json-key - Syntax color for JSON object keys.
 * @cssprop --be-json-string - Syntax color for JSON strings.
 * @cssprop --be-json-number - Syntax color for JSON numbers.
 * @cssprop --be-json-boolean - Syntax color for JSON booleans.
 * @cssprop --be-json-null - Syntax color for JSON `null`.
 */
export class BeJsonViewer extends LitElement {
  static override styles = [
    beBaseStyles,
    beJsonSyntaxStyles,
    cutCornerFallback('.frame', 'md', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: block;
      }

      :host([fill]) {
        display: flex;
        flex-direction: column;
        flex: 1 1 0;
        height: 100%;
        min-height: 0;
        overflow: hidden;
      }

      .frame {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-bg);
        overflow: hidden;
      }

      :host([fill]) .frame {
        flex: 1 1 0;
        min-height: 0;
        height: 100%;
      }

      .toolbar {
        flex-shrink: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-raised);
        border-bottom: 1px solid var(--be-border-subtle);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .mode-switch {
        display: inline-flex;
        align-items: center;
        padding: 2px;
        gap: 2px;
        background: var(--be-surface-sunken);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.25rem);
      }

      .mode-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 1.5rem;
        padding: 0 0.625rem;
        border: 1px solid transparent;
        border-radius: calc(var(--be-radius-subtle, 0.25rem) - 1px);
        background: transparent;
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
        transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
      }

      .mode-btn:hover {
        color: var(--be-text-primary);
      }

      .mode-btn[aria-pressed='true'] {
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        border-color: var(--be-border-strong);
        box-shadow: var(--be-shadow-sm);
        font-weight: 600;
      }

      .tree-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--be-space-1, 0.25rem);
        margin-bottom: var(--be-space-2, 0.5rem);
        padding-bottom: var(--be-space-1, 0.25rem);
        border-bottom: 1px dashed var(--be-border-subtle);
      }

      .tree-action-btn {
        display: inline-flex;
        align-items: center;
        min-height: 1.5rem;
        padding: 0 0.45rem;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-secondary);
        font-family: var(--be-font-sans, system-ui, sans-serif);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      .tree-action-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
        border-color: var(--be-border-subtle);
      }

      .tree-action-sep {
        color: var(--be-border-strong);
        user-select: none;
        font-size: var(--be-text-xs, 0.75rem);
      }

      .toolbar-group {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        flex-wrap: wrap;
      }

      .tb-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        min-height: 1.75rem;
        padding: 0 0.5rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      .tb-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .tb-btn[aria-pressed='true'] {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        border-color: var(--be-accent-primary);
      }

      .query-bar {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-bg);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .query-prefix {
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 700;
        color: var(--be-accent-text);
        user-select: none;
      }

      .query-input {
        flex: 1;
        min-width: 0;
        min-height: 1.75rem;
        padding: 0 0.5rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-sunken);
        color: var(--be-text-primary);
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .query-input[aria-invalid='true'] {
        border-color: var(--be-status-danger);
      }

      .match-pill {
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        color: var(--be-text-muted);
        white-space: nowrap;
      }

      .query-error {
        flex-shrink: 0;
        padding: var(--be-space-1, 0.25rem) var(--be-space-3, 0.75rem);
        background: var(--be-status-danger-bg);
        color: var(--be-status-danger);
        border-bottom: 1px solid var(--be-border-subtle);
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .body {
        overflow: auto;
        max-height: var(--be-json-max-height, 28rem);
        padding: var(--be-space-3, 0.75rem);
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
        line-height: 1.55;
        color: var(--be-text-primary);
      }

      :host([fill]) .body {
        flex: 1 1 0;
        min-height: 0;
        max-height: none;
        overflow: auto;
      }

      .raw-pre {
        margin: 0;
        white-space: pre;
        font: inherit;
      }

      .node {
        display: block;
      }

      .node-line {
        display: flex;
        align-items: baseline;
        gap: 0.25rem;
        padding: 0.0625rem 0.25rem;
        border-radius: var(--be-radius-subtle, 0.25rem);
      }

      .node-line:hover {
        background: var(--be-surface-hover);
      }

      .toggle-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.125rem;
        height: 1.125rem;
        padding: 0;
        border: 0;
        border-radius: 0.1875rem;
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        flex-shrink: 0;
        vertical-align: middle;
      }

      .toggle-btn:hover {
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
      }

      .spacer {
        display: inline-block;
        width: 1.125rem;
        flex-shrink: 0;
      }

      .children {
        padding-left: 1.125rem;
        border-left: 1px solid var(--be-border-subtle);
        margin-left: 0.5rem;
      }

      .summary {
        color: var(--be-text-muted);
        font-style: italic;
        margin-left: 0.25rem;
      }

      .path-btn {
        margin-left: auto;
        display: inline-flex;
        align-items: center;
        gap: 0.2rem;
        padding: 0 0.35rem;
        min-height: 1.25rem;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        font-family: var(--be-font-mono);
        font-size: 0.6875rem;
        cursor: pointer;
        opacity: 0;
        transition: opacity 100ms ease, background-color 100ms ease;
      }

      .node-line:hover .path-btn,
      .path-btn:focus-visible {
        opacity: 1;
      }

      .path-btn:hover {
        background: var(--be-surface-raised);
        border-color: var(--be-border-strong);
        color: var(--be-text-primary);
      }

      .empty-msg {
        color: var(--be-text-muted);
        font-style: italic;
      }
    `,
  ];

  /** JavaScript object, array, or primitive to display. */
  @property({ attribute: false })
  data: unknown = undefined;

  /** Raw JSON string input (used when `data` is undefined). */
  @property({ type: String })
  value = '';

  /** Display mode: interactive `'tree'` or syntax-highlighted `'raw'`. */
  @property({ type: String, reflect: true })
  mode: BeJsonViewMode = 'tree';

  /** Default tree nesting depth expanded on load. */
  @property({ type: Number, attribute: 'expand-depth' })
  expandDepth = 2;

  /** Shows the `jq`-style filter/query bar. */
  @property({ type: Boolean, reflect: true })
  queryable = true;

  /** Active `jq` query expression. */
  @property({ type: String })
  query = '';

  /** Query input placeholder text. */
  @property({ type: String })
  placeholder = 'Filter with jq (e.g. .spans[] | select(.ms > 20))';

  /** Accessible label for the viewer region. */
  @property({ type: String })
  label = 'JSON viewer';

  /**
   * Expands the viewer to fill its parent flex/grid container height so
   * scrolling stays locked inside `.body` instead of scrolling the outer page.
   */
  @property({ type: Boolean, reflect: true })
  fill = false;

  /**
   * Optional pluggable query engine (e.g. `jq-web`, `jsonata`, `jmespath`).
   * Defaults to the built-in zero-dependency `jq`-lite evaluator.
   */
  @property({ attribute: false })
  queryEngine?: BeJsonQueryEngine;

  @state() private parsedRoot: unknown = undefined;
  @state() private parseError = '';
  @state() private queryResults: unknown[] = [];
  @state() private queryError = '';
  @state() private expandedOverrides = new Map<string, boolean>();
  @state() private forceExpandMode: 'all' | 'none' | null = null;
  @state() private lastCopiedPath = '';

  private evalSeq = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    defineElement('be-copy-button', BeCopyButton);
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('data') || changed.has('value')) {
      this.syncParsedRoot();
      this.expandedOverrides = new Map();
      this.forceExpandMode = null;
      void this.runQuery(false);
    } else if (changed.has('query') || changed.has('queryEngine')) {
      void this.runQuery(false);
    }
  }

  private syncParsedRoot(): void {
    if (this.data !== undefined) {
      this.parsedRoot = this.data;
      this.parseError = '';
      return;
    }
    const trimmed = this.value.trim();
    if (!trimmed) {
      this.parsedRoot = undefined;
      this.parseError = '';
      return;
    }
    try {
      this.parsedRoot = JSON.parse(trimmed);
      this.parseError = '';
    } catch (err) {
      this.parsedRoot = undefined;
      this.parseError = err instanceof Error ? err.message : 'Invalid JSON';
    }
  }

  private async runQuery(emit: boolean): Promise<void> {
    const seq = ++this.evalSeq;
    const expr = this.query.trim();

    if (this.parseError) {
      this.queryResults = [];
      this.queryError = '';
      return;
    }

    if (this.parsedRoot === undefined) {
      this.queryResults = [];
      this.queryError = '';
      return;
    }

    if (!expr || expr === '.') {
      this.queryResults = [this.parsedRoot];
      this.queryError = '';
      if (emit) {
        emitEvent<BeJsonQueryChangeDetail>(this, 'be-query-change', {
          query: this.query,
          matchCount: 1,
          error: '',
        });
      }
      return;
    }

    if (this.queryEngine) {
      try {
        const res = await this.queryEngine(this.parsedRoot, expr);
        if (seq !== this.evalSeq) return;
        this.queryResults = Array.isArray(res) ? res : [res];
        this.queryError = '';
      } catch (err) {
        if (seq !== this.evalSeq) return;
        this.queryResults = [];
        this.queryError = err instanceof Error ? err.message : String(err);
      }
    } else {
      const res = evaluateJqLite(this.parsedRoot, expr);
      if (seq !== this.evalSeq) return;
      if (res.ok) {
        this.queryResults = res.results;
        this.queryError = '';
      } else {
        this.queryResults = [];
        this.queryError = res.error;
      }
    }

    if (emit) {
      emitEvent<BeJsonQueryChangeDetail>(this, 'be-query-change', {
        query: this.query,
        matchCount: this.queryResults.length,
        error: this.queryError,
      });
    }
  }

  private getDisplayPayload(): unknown {
    if (this.queryResults.length === 0) return undefined;
    return this.queryResults.length === 1 ? this.queryResults[0] : this.queryResults;
  }

  private isExpanded(path: string, depth: number): boolean {
    if (this.expandedOverrides.has(path)) {
      return this.expandedOverrides.get(path)!;
    }
    if (this.forceExpandMode === 'all') return true;
    if (this.forceExpandMode === 'none') return false;
    return depth < this.expandDepth;
  }

  private togglePath(path: string, depth: number): void {
    const next = new Map(this.expandedOverrides);
    next.set(path, !this.isExpanded(path, depth));
    this.expandedOverrides = next;
  }

  private expandAll(): void {
    this.forceExpandMode = 'all';
    this.expandedOverrides = new Map();
  }

  private collapseAll(): void {
    this.forceExpandMode = 'none';
    this.expandedOverrides = new Map();
  }

  private formatChildPath(parentPath: string, key: string | number): string {
    if (typeof key === 'number') return `${parentPath}[${key}]`;
    const isSimple = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);
    if (parentPath === '.') {
      return isSimple ? `.${key}` : `.["${key.replace(/"/g, '\\"')}"]`;
    }
    return isSimple ? `${parentPath}.${key}` : `${parentPath}["${key.replace(/"/g, '\\"')}"]`;
  }

  private async copyPath(path: string, val: unknown): Promise<void> {
    const ok = await copyTextToClipboard(path);
    if (!ok) return;

    this.lastCopiedPath = path;
    emitEvent<BeJsonCopyDetail>(this, 'be-copy', {
      path,
      value: formatJsonString(val, 2).text,
    });
    announce(`Copied JSON path ${path}`);
    setTimeout(() => {
      if (this.lastCopiedPath === path) this.lastCopiedPath = '';
    }, 1500);
  }

  private renderPrimitive(val: unknown): TemplateResult {
    if (val === null) return html`<span class="tok-null">null</span>`;
    if (typeof val === 'boolean') return html`<span class="tok-boolean">${String(val)}</span>`;
    if (typeof val === 'number') return html`<span class="tok-number">${String(val)}</span>`;
    if (typeof val === 'string') return html`<span class="tok-string">${JSON.stringify(val)}</span>`;
    return html`<span>${String(val)}</span>`;
  }

  private renderNode(
    val: unknown,
    path: string,
    depth: number,
    keyLabel?: string | number,
  ): TemplateResult {
    const isArray = Array.isArray(val);
    const isObject = val !== null && typeof val === 'object' && !isArray;
    const isBranch = isArray || isObject;

    const keyPart =
      keyLabel !== undefined
        ? html`<span class="tok-key">${typeof keyLabel === 'number' ? keyLabel : JSON.stringify(keyLabel)}</span><span class="tok-punct">: </span>`
        : nothing;

    if (!isBranch) {
      return html`
        <div class="node">
          <div class="node-line">
            <span class="spacer" aria-hidden="true"></span>
            <span>${keyPart}${this.renderPrimitive(val)}</span>
            <button
              type="button"
              class="path-btn"
              title="Copy jq path ${path}"
              aria-label="Copy path ${path}"
              @click=${() => void this.copyPath(path, val)}
            >
              ${this.lastCopiedPath === path ? 'Copied' : path}
            </button>
          </div>
        </div>
      `;
    }

    const entries: Array<[string | number, unknown]> = isArray
      ? (val as unknown[]).map((v, i) => [i, v])
      : Object.entries(val as Record<string, unknown>);
    const open = this.isExpanded(path, depth);
    const openBrace = isArray ? '[' : '{';
    const closeBrace = isArray ? ']' : '}';
    const countLabel = isArray
      ? `${entries.length} ${entries.length === 1 ? 'item' : 'items'}`
      : `${entries.length} ${entries.length === 1 ? 'key' : 'keys'}`;

    return html`
      <div class="node">
        <div class="node-line">
          <button
            type="button"
            class="toggle-btn"
            aria-expanded=${String(open)}
            aria-label=${open ? `Collapse ${path}` : `Expand ${path}`}
            @click=${() => this.togglePath(path, depth)}
          >
            ${unsafeSVG(getChromeIconSvgString(open ? 'chevron-down' : 'chevron-right', 12))}
          </button>
          <span>
            ${keyPart}<span class="tok-punct">${openBrace}</span>${open
              ? nothing
              : html`<span class="summary">${countLabel}</span><span class="tok-punct">${closeBrace}</span>`}
          </span>
          <button
            type="button"
            class="path-btn"
            title="Copy jq path ${path}"
            aria-label="Copy path ${path}"
            @click=${() => void this.copyPath(path, val)}
          >
            ${this.lastCopiedPath === path ? 'Copied' : path}
          </button>
        </div>
        ${open
          ? html`
              <div class="children">
                ${entries.map(([k, v]) =>
                  this.renderNode(v, this.formatChildPath(path, k), depth + 1, k),
                )}
              </div>
              <div class="node-line">
                <span class="spacer" aria-hidden="true"></span>
                <span class="tok-punct">${closeBrace}</span>
              </div>
            `
          : nothing}
      </div>
    `;
  }

  override render() {
    const displayPayload = this.getDisplayPayload();
    const rawText =
      displayPayload !== undefined ? formatJsonString(displayPayload, 2).text : '';
    const hasQuery = this.query.trim().length > 0 && this.query.trim() !== '.';

    return html`
      <div part="base" class="frame" role="region" aria-label=${this.label}>
        <div part="toolbar" class="toolbar">
          <div part="mode-switch" class="mode-switch" role="group" aria-label="View mode">
            <button
              type="button"
              class="mode-btn"
              aria-pressed=${this.mode === 'tree' ? 'true' : 'false'}
              @click=${() => (this.mode = 'tree')}
            >
              Tree
            </button>
            <button
              type="button"
              class="mode-btn"
              aria-pressed=${this.mode === 'raw' ? 'true' : 'false'}
              @click=${() => (this.mode = 'raw')}
            >
              Raw
            </button>
          </div>
          <div class="toolbar-group">
            <be-copy-button
              .value=${rawText}
              label="Copy JSON"
              copied-label="Copied"
              show-label
            ></be-copy-button>
          </div>
        </div>

        ${this.queryable
          ? html`
              <div class="query-bar">
                <span class="query-prefix" aria-hidden="true">jq</span>
                <input
                  part="query-input"
                  class="query-input"
                  type="search"
                  aria-label="Filter JSON with jq query"
                  aria-invalid=${this.queryError ? 'true' : 'false'}
                  placeholder=${this.placeholder}
                  .value=${this.query}
                  @input=${(e: Event) => {
                    this.query = (e.target as HTMLInputElement).value;
                    void this.runQuery(true);
                  }}
                />
                ${hasQuery && !this.queryError
                  ? html`<span class="match-pill">
                      ${this.queryResults.length}
                      ${this.queryResults.length === 1 ? 'result' : 'results'}
                    </span>`
                  : nothing}
                ${this.query
                  ? html`
                      <button
                        type="button"
                        class="tb-btn"
                        aria-label="Clear query"
                        @click=${() => {
                          this.query = '';
                          void this.runQuery(true);
                        }}
                      >
                        Clear
                      </button>
                    `
                  : nothing}
              </div>
            `
          : nothing}

        ${this.parseError
          ? html`<div class="query-error" role="alert">JSON parse error: ${this.parseError}</div>`
          : nothing}

        ${this.queryError
          ? html`<div class="query-error" role="alert">Query error: ${this.queryError}</div>`
          : nothing}

        <div part="body" class="body" tabindex="0">
          ${this.parseError || this.queryError
            ? nothing
            : displayPayload === undefined
              ? html`<div class="empty-msg">No matching JSON results.</div>`
              : this.mode === 'raw'
                ? html`<pre part="raw" class="raw-pre"><code>${renderHighlightedJson(rawText)}</code></pre>`
                : html`
                    <div part="tree">
                      <div part="tree-actions" class="tree-actions">
                        <button type="button" class="tree-action-btn" @click=${this.expandAll}>
                          Expand all
                        </button>
                        <span class="tree-action-sep" aria-hidden="true">·</span>
                        <button type="button" class="tree-action-btn" @click=${this.collapseAll}>
                          Collapse all
                        </button>
                      </div>
                      ${this.renderNode(displayPayload, '.', 0)}
                    </div>
                  `}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-json-viewer': BeJsonViewer;
  }
}
