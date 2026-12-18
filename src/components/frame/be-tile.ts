import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { emitEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';
import type { BeFrameTone } from './be-frame.js';

export interface BeTileSelectDetail {
  value: string;
  label: string;
}

/**
 * `<be-tile>` is a compact leaf resource tile for individual containers,
 * FluxCell worker instances, or nodes nested inside `<be-frame>`.
 *
 * @slot - Optional micro-content below the main row (e.g., `<be-progress>` or `<be-sparkline>`).
 * @slot actions - Optional inline per-tile actions (click-isolated from tile selection).
 *
 * @fires {CustomEvent<BeTileSelectDetail>} be-select - Emitted when an `interactive` tile is activated (`{ value, label }`).
 *
 * @csspart base - Outer tile surface.
 * @csspart dot - Status indicator dot.
 * @csspart label - Primary tile label.
 * @csspart metric - Right-aligned monospace metric.
 * @csspart actions - Inline actions slot container.
 */
export class BeTile extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .tile {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-bg);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.25rem);
        transition: border-color 120ms ease, background-color 120ms ease;
      }

      :host([tone='warn']) .tile {
        border-color: color-mix(in oklch, var(--be-status-warn) 55%, var(--be-border-subtle));
      }

      :host([tone='danger']) .tile {
        border-color: color-mix(in oklch, var(--be-status-danger) 65%, var(--be-border-subtle));
      }

      :host([interactive]) .tile {
        cursor: pointer;
      }

      :host([interactive]) .tile:hover {
        background: var(--be-surface-hover);
        border-color: var(--be-border-strong);
      }

      :host([active]) .tile {
        border-color: var(--be-accent-primary);
        background: var(--be-accent-subtle);
      }

      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        min-width: 0;
      }

      .tile-btn {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        min-width: 0;
        flex: 1 1 auto;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }

      .left {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        min-width: 0;
        flex: 1 1 auto;
      }

      .dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 9999px;
        flex-shrink: 0;
        background: var(--be-status-neutral);
      }

      :host([tone='info']) .dot {
        background: var(--be-status-info);
      }
      :host([tone='success']) .dot {
        background: var(--be-status-success);
      }
      :host([tone='warn']) .dot {
        background: var(--be-status-warn);
      }
      :host([tone='danger']) .dot {
        background: var(--be-status-danger);
      }

      .label {
        font-family: var(--be-font-mono);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .right {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        flex-shrink: 0;
      }

      .metric {
        font-family: var(--be-font-mono);
        font-variant-numeric: tabular-nums;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      :host([tone='warn']) .metric {
        color: var(--be-status-warn);
      }
      :host([tone='danger']) .metric {
        color: var(--be-status-danger);
      }

      .subtitle {
        font-size: 0.6875rem;
        color: var(--be-text-muted);
        padding-left: 0.95rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `,
  ];

  /** Primary tile name (e.g., container or worker ID). */
  @property({ type: String })
  label = '';

  /** Secondary compact metadata (e.g., `sidecar · 42Mi`). */
  @property({ type: String })
  subtitle = '';

  /** Right-aligned monospace metric (e.g., `1.2ms`, `OOM`). */
  @property({ type: String })
  metric = '';

  /** Semantic status tone for dot and border accent. */
  @property({ type: String, reflect: true })
  tone: BeFrameTone = 'neutral';

  /** Enables click/keyboard selection emitting `be-select`. */
  @property({ type: Boolean, reflect: true })
  interactive = false;

  /** Highlights the tile as actively selected. */
  @property({ type: Boolean, reflect: true })
  active = false;

  /** Optional value emitted in `be-select` detail. */
  @property({ type: String })
  value = '';

  private handleActivate(): void {
    if (!this.interactive) return;
    emitEvent<BeTileSelectDetail>(this, 'be-select', {
      value: this.value || this.label,
      label: this.label,
    });
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.interactive) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.handleActivate();
    }
  }

  override render() {
    return html`
      <div part="base" class="tile">
        <div class="top">
          ${this.interactive
            ? html`
                <button
                  type="button"
                  class="tile-btn"
                  aria-current=${this.active ? 'true' : nothing}
                  @click=${this.handleActivate}
                  @keydown=${this.handleKeyDown}
                >
                  <span part="dot" class="dot" aria-hidden="true"></span>
                  <span part="label" class="label" title=${this.label}>${this.label}</span>
                </button>
              `
            : html`
                <div class="left">
                  <span part="dot" class="dot" aria-hidden="true"></span>
                  <span part="label" class="label" title=${this.label}>${this.label}</span>
                </div>
              `}
          <div class="right">
            ${this.metric ? html`<span part="metric" class="metric">${this.metric}</span>` : nothing}
            <span part="actions" @click=${(e: Event) => e.stopPropagation()}>
              <slot name="actions"></slot>
            </span>
          </div>
        </div>
        ${this.subtitle ? html`<div class="subtitle" title=${this.subtitle}>${this.subtitle}</div>` : nothing}
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-tile': BeTile;
  }
}
