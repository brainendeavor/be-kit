import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { emitEvent } from '../../internal/events.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeSpanTone = 'chart-1' | 'chart-2' | 'chart-3' | 'chart-4' | 'warn' | 'danger';

export interface BeWaterfallSpan {
  id: string;
  label: string;
  startMs: number;
  durationMs: number;
  depth?: number;
  tone?: BeSpanTone;
}

export interface BeSpanClickDetail {
  span: BeWaterfallSpan;
}

/**
 * `<be-waterfall>` is a lightweight, domain-agnostic timeline/span bar viewer
 * for profiling and distributed trace waterfalls.
 *
 * @fires {CustomEvent<BeSpanClickDetail>} be-span-click - Emitted when a span row is clicked (`{ span }`).
 */
export class BeWaterfall extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback(':host', 'md', { borderColor: 'var(--be-border-subtle)', mode: 'overlay' }),
    css`
      :host {
        display: block;
        min-width: 0;
        max-width: 100%;
        container-type: inline-size;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        overflow: hidden;
      }

      .header {
        display: grid;
        grid-template-columns: minmax(10rem, 15rem) 1fr 5.5rem;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-sunken);
        border-bottom: 1px solid var(--be-border-subtle);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-muted);
      }

      .list {
        display: flex;
        flex-direction: column;
      }

      .row {
        display: grid;
        grid-template-columns: minmax(10rem, 15rem) 1fr 5.5rem;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        width: 100%;
        min-height: 2rem;
        padding: 0 var(--be-space-3, 0.75rem);
        border: 0;
        border-bottom: 1px solid var(--be-border-subtle);
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        text-align: left;
        cursor: pointer;
      }

      .row:last-child {
        border-bottom: 0;
      }

      .row:hover {
        background: var(--be-surface-hover);
      }

      .row[data-active='true'] {
        background: var(--be-accent-subtle);
      }

      .span-label {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-family: var(--be-font-mono);
      }

      .track {
        position: relative;
        height: 0.75rem;
        border-radius: 2px;
        background: var(--be-surface-sunken);
      }

      .bar {
        position: absolute;
        top: 0;
        bottom: 0;
        min-width: 3px;
        border-radius: 2px;
        background: var(--be-chart-1);
      }

      .bar[data-tone='chart-2'] {
        background: var(--be-chart-2);
      }
      .bar[data-tone='chart-3'] {
        background: var(--be-chart-3);
      }
      .bar[data-tone='chart-4'] {
        background: var(--be-chart-4);
      }
      .bar[data-tone='warn'] {
        background: var(--be-status-warn);
      }
      .bar[data-tone='danger'] {
        background: var(--be-status-danger);
      }

      .dur {
        text-align: right;
        font-family: var(--be-font-mono);
        font-variant-numeric: tabular-nums;
        color: var(--be-text-secondary);
      }

      @container (max-width: 26rem) {
        .header,
        .row {
          grid-template-columns: minmax(6.5rem, 1fr) minmax(3.5rem, 1fr) 4.25rem;
          padding-inline: var(--be-space-2, 0.5rem);
        }
      }
    `,
  ];

  @property({ attribute: false })
  spans: BeWaterfallSpan[] = [];

  @property({ type: String, attribute: 'active-span-id' })
  activeSpanId = '';

  @property({ type: String })
  label = 'Timeline waterfall';

  override render() {
    const totalMs = Math.max(
      1,
      ...this.spans.map((s) => s.startMs + s.durationMs),
    );

    return html`
      <div role="region" aria-label=${this.label}>
        <div class="header">
          <span>Span</span>
          <span class="be-tabular be-mono">0 ms — ${totalMs.toFixed(1)} ms</span>
          <span style="text-align:right">Duration</span>
        </div>
        <div class="list">
          ${this.spans.map((span) => {
            const leftPct = Math.max(0, Math.min(100, (span.startMs / totalMs) * 100));
            const widthPct = Math.max(0.5, Math.min(100 - leftPct, (span.durationMs / totalMs) * 100));
            const indent = (span.depth ?? 0) * 12;

            return html`
              <button
                type="button"
                class="row"
                data-active=${this.activeSpanId === span.id ? 'true' : 'false'}
                @click=${() => emitEvent<BeSpanClickDetail>(this, 'be-span-click', { span })}
              >
                <span class="span-label" style="padding-left:${indent}px">${span.label}</span>
                <span class="track" aria-hidden="true">
                  <span
                    class="bar"
                    data-tone=${span.tone ?? 'chart-1'}
                    style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%"
                  ></span>
                </span>
                <span class="dur">${span.durationMs.toFixed(1)} ms</span>
              </button>
            `;
          })}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-waterfall': BeWaterfall;
  }
}
