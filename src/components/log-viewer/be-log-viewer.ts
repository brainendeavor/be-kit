import { LitElement, css, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { emitEvent } from '../../internal/events.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import { VirtualizerController } from '../data-table/virtual-controller.js';

export type BeLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface BeLogEntry {
  id: string;
  timestamp: string;
  level: BeLogLevel;
  source?: string;
  message: string;
}

/**
 * `<be-log-viewer>` is a virtualized append-only log/event stream viewer with
 * live auto-tail (auto-pauses when scrolled up and displays a "Resume tail"
 * pill), severity filtering, search, and pause/clear controls.
 *
 * @slot toolbar - Extra controls placed in the toolbar.
 * @fires {CustomEvent<undefined>} be-log-clear - Emitted when the Clear button is clicked.
 * @cssprop --be-log-height - Scrollable viewport height of the log stream (default `24rem`).
 */
export class BeLogViewer extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback(':host', 'md', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-sunken);
        overflow: hidden;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-raised);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }

      input,
      select,
      .btn {
        min-height: 1.75rem;
        padding: 0 0.5rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
      }

      .btn {
        cursor: pointer;
        font-weight: 500;
      }

      .btn:hover {
        background: var(--be-surface-hover);
      }

      .viewport-wrap {
        position: relative;
      }

      .viewport {
        height: var(--be-log-height, 18rem);
        overflow-y: auto;
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .inner {
        position: relative;
        width: 100%;
      }

      .line {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        padding: 0 var(--be-space-3, 0.75rem);
        height: 28px;
        border-bottom: 1px solid color-mix(in oklch, var(--be-border-subtle) 50%, transparent);
        white-space: nowrap;
        overflow: hidden;
      }

      .ts {
        color: var(--be-text-muted);
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }

      .lvl {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 3.25rem;
        padding: 0.0625rem 0.375rem;
        border-radius: var(--be-radius-subtle, 0.25rem);
        font-size: 0.6875rem;
        font-weight: 700;
        text-transform: uppercase;
        flex-shrink: 0;
      }

      .lvl[data-level='debug'] {
        color: var(--be-status-neutral);
        background: var(--be-status-neutral-bg);
      }
      .lvl[data-level='info'] {
        color: var(--be-status-info);
        background: var(--be-status-info-bg);
      }
      .lvl[data-level='warn'] {
        color: var(--be-status-warn);
        background: var(--be-status-warn-bg);
      }
      .lvl[data-level='error'] {
        color: var(--be-status-danger);
        background: var(--be-status-danger-bg);
      }

      .src {
        color: var(--be-accent-text);
        flex-shrink: 0;
      }

      .msg {
        color: var(--be-text-primary);
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .resume-pill {
        position: absolute;
        bottom: var(--be-space-3, 0.75rem);
        right: var(--be-space-4, 1rem);
        z-index: 4;
        min-height: 1.75rem;
        padding: 0 var(--be-space-3, 0.75rem);
        border: 1px solid transparent;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-accent-primary);
        color: var(--be-accent-on-solid);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        box-shadow: var(--be-shadow-md);
        cursor: pointer;
      }

      .empty {
        padding: var(--be-space-6, 1.5rem);
        text-align: center;
        color: var(--be-text-muted);
      }
    `,
  ];

  @query('.viewport')
  private viewportEl?: HTMLElement;

  @property({ attribute: false })
  entries: BeLogEntry[] = [];

  @property({ type: Boolean, attribute: 'auto-tail' })
  autoTail = true;

  @property({ type: String })
  label = 'Live log viewer';

  @state() private search = '';
  @state() private levelFilter: 'all' | BeLogLevel = 'all';
  @state() private tailPaused = false;

  private lastCount = 0;
  private readonly virtualizer: VirtualizerController;

  constructor() {
    super();
    this.virtualizer = new VirtualizerController(this, {
      getCount: () => this.getFilteredEntries().length,
      getScrollElement: () => this.viewportEl ?? null,
      estimateSize: () => 28,
      overscan: 10,
      getItemKey: (idx) => this.getFilteredEntries()[idx]?.id ?? idx,
    });
  }

  override updated(): void {
    const filtered = this.getFilteredEntries();
    if (
      this.autoTail &&
      !this.tailPaused &&
      filtered.length > this.lastCount &&
      this.viewportEl
    ) {
      const vp = this.viewportEl;
      requestAnimationFrame(() => {
        vp.scrollTop = vp.scrollHeight;
      });
    }
    this.lastCount = filtered.length;
  }

  private getFilteredEntries(): BeLogEntry[] {
    const q = this.search.trim().toLowerCase();
    return this.entries.filter((entry) => {
      if (this.levelFilter !== 'all' && entry.level !== this.levelFilter) return false;
      if (!q) return true;
      return (
        entry.message.toLowerCase().includes(q) ||
        (entry.source?.toLowerCase().includes(q) ?? false)
      );
    });
  }

  private handleScroll(): void {
    if (!this.autoTail || !this.viewportEl) return;
    const { scrollTop, scrollHeight, clientHeight } = this.viewportEl;
    const atBottom = scrollHeight - scrollTop - clientHeight <= 24;
    if (!atBottom && !this.tailPaused) {
      this.tailPaused = true;
    } else if (atBottom && this.tailPaused) {
      this.tailPaused = false;
    }
  }

  resumeTail(): void {
    this.tailPaused = false;
    if (this.viewportEl) {
      this.viewportEl.scrollTop = this.viewportEl.scrollHeight;
    }
    announce('Resumed live log tail');
  }

  private togglePause(): void {
    if (this.tailPaused) {
      this.resumeTail();
    } else {
      this.tailPaused = true;
      announce('Paused live log tail');
    }
  }

  override render() {
    const filtered = this.getFilteredEntries();
    const vItems = this.virtualizer.getVirtualItems();
    const totalHeight = this.virtualizer.getTotalSize();

    return html`
      <div class="toolbar">
        <div class="group">
          <input
            type="search"
            placeholder="Filter logs..."
            aria-label="Filter logs"
            .value=${this.search}
            @input=${(e: Event) => {
              this.search = (e.target as HTMLInputElement).value;
            }}
          />
          <select
            aria-label="Log severity filter"
            .value=${this.levelFilter}
            @change=${(e: Event) => {
              this.levelFilter = (e.target as HTMLSelectElement).value as 'all' | BeLogLevel;
            }}
          >
            <option value="all">All levels</option>
            <option value="debug">Debug</option>
            <option value="info">Info</option>
            <option value="warn">Warn</option>
            <option value="error">Error</option>
          </select>
        </div>

        <div class="group">
          <slot name="toolbar"></slot>
          <button class="btn" type="button" @click=${this.togglePause}>
            ${this.tailPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            class="btn"
            type="button"
            @click=${() => emitEvent(this, 'be-log-clear')}
          >
            Clear
          </button>
        </div>
      </div>

      <div class="viewport-wrap">
        <div
          class="viewport"
          role="log"
          tabindex="0"
          aria-live="off"
          aria-label=${this.label}
          @scroll=${this.handleScroll}
        >
          ${filtered.length === 0
            ? html`<div class="empty">No log entries.</div>`
            : html`
                <div class="inner" style="height:${totalHeight}px">
                  ${vItems.map((vItem) => {
                    const entry = filtered[vItem.index];
                    if (!entry) return nothing;
                    return html`
                      <div class="line" style="transform:translateY(${vItem.start}px)">
                        <span class="ts">${entry.timestamp}</span>
                        <span class="lvl" data-level=${entry.level}>${entry.level}</span>
                        ${entry.source ? html`<span class="src">${entry.source}</span>` : nothing}
                        <span class="msg">${entry.message}</span>
                      </div>
                    `;
                  })}
                </div>
              `}
        </div>

        ${this.tailPaused
          ? html`
              <button class="resume-pill" type="button" @click=${this.resumeTail}>
                Resume tail
              </button>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-log-viewer': BeLogViewer;
  }
}
