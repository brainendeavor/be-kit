import { LitElement, css, html, nothing, svg } from 'lit';
import { property } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitEvent } from '../../internal/events.js';
import { beBaseStyles } from '../../styles/reset.js';
import {
  buildEdgePath,
  computeLayeredLayout,
  type BeFlowDirection,
  type BeFlowEdge,
  type BeFlowLayoutEngine,
  type BeFlowNode,
  type BeFlowTone,
} from './layout.js';

export interface BeFlowNodeSelectDetail {
  node: BeFlowNode;
  nodeId: string;
}

export interface BeFlowEdgeSelectDetail {
  edge: BeFlowEdge;
  edgeId: string;
}

/**
 * `<be-flow>` is a lightweight, data-driven flow and DAG diagram component
 * driven reactively by structured `.nodes` and `.edges` arrays.
 *
 * Uses a built-in zero-dependency layered DAG layout engine (with automatic
 * cycle-breaking and crossing reduction), hybrid accessible HTML nodes over
 * smooth SVG cubic Bezier edges, and an optional pluggable `layoutEngine` hook.
 *
 * @fires {CustomEvent<BeFlowNodeSelectDetail>} be-node-select - Emitted when a flow node is selected (`{ node, nodeId }`).
 * @fires {CustomEvent<BeFlowEdgeSelectDetail>} be-edge-select - Emitted when a flow edge is selected (`{ edge, edgeId }`).
 *
 * @csspart canvas - Scrollable outer flow viewport.
 * @csspart svg - SVG edge & arrowhead layer.
 * @csspart node - Individual interactive node `<button>`.
 * @csspart edge - SVG edge `<path>` element.
 *
 * @cssprop --be-flow-min-height - Minimum height of the flow canvas (default `14rem`).
 */
export class BeFlow extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .canvas {
        position: relative;
        overflow: auto;
        min-height: var(--be-flow-min-height, 14rem);
        background: var(--be-surface-bg);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        background-image: radial-gradient(var(--be-border-subtle) 1px, transparent 1px);
        background-size: 16px 16px;
      }

      .stage {
        position: relative;
      }

      .edges-svg {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: visible;
      }

      .edge-path {
        fill: none;
        stroke: var(--be-border-strong);
        stroke-width: 1.75;
        transition: stroke 120ms ease;
      }

      .edge-path[data-tone='info'] {
        stroke: var(--be-status-info);
      }
      .edge-path[data-tone='success'] {
        stroke: var(--be-status-success);
      }
      .edge-path[data-tone='warn'] {
        stroke: var(--be-status-warn);
      }
      .edge-path[data-tone='danger'] {
        stroke: var(--be-status-danger);
      }

      .edge-path[data-dashed='true'],
      .edge-path[data-animated='true'] {
        stroke-dasharray: 6 4;
      }

      .edge-path[data-animated='true'] {
        animation: be-flow-dash 0.9s linear infinite;
      }

      @keyframes be-flow-dash {
        to {
          stroke-dashoffset: -20;
        }
      }

      .edge-label-btn {
        position: absolute;
        transform: translate(-50%, -50%);
        padding: 0.0625rem 0.375rem;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-raised);
        color: var(--be-text-secondary);
        font-family: var(--be-font-mono);
        font-size: 0.6875rem;
        line-height: 1.3;
        cursor: pointer;
        white-space: nowrap;
        z-index: 2;
      }

      .edge-label-btn:hover {
        border-color: var(--be-accent-primary);
        color: var(--be-text-primary);
      }

      .node {
        position: absolute;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0.1875rem;
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-md, 0.5rem);
        color: var(--be-text-primary);
        font: inherit;
        text-align: left;
        cursor: pointer;
        box-shadow: var(--be-shadow-sm);
        transition: border-color 120ms ease, background-color 120ms ease, box-shadow 120ms ease;
        z-index: 3;
      }

      .node:hover {
        background: var(--be-surface-hover);
        border-color: var(--be-accent-primary);
      }

      .node[data-active='true'] {
        border-color: var(--be-accent-primary);
        background: var(--be-accent-subtle);
        box-shadow: 0 0 0 2px color-mix(in oklch, var(--be-accent-primary) 25%, transparent);
      }

      .node[data-tone='info'] {
        box-shadow: inset 3px 0 0 var(--be-status-info);
      }
      .node[data-tone='success'] {
        box-shadow: inset 3px 0 0 var(--be-status-success);
      }
      .node[data-tone='warn'] {
        box-shadow: inset 3px 0 0 var(--be-status-warn);
      }
      .node[data-tone='danger'] {
        box-shadow: inset 3px 0 0 var(--be-status-danger);
      }

      .node-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-1, 0.25rem);
        width: 100%;
        min-width: 0;
      }

      .node-kind {
        font-family: var(--be-font-mono);
        font-size: 0.625rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--be-text-muted);
      }

      .node-metric {
        font-family: var(--be-font-mono);
        font-variant-numeric: tabular-nums;
        font-size: 0.6875rem;
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      .node[data-tone='warn'] .node-metric {
        color: var(--be-status-warn);
      }
      .node[data-tone='danger'] .node-metric {
        color: var(--be-status-danger);
      }

      .node-label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .node-sub {
        font-size: 0.6875rem;
        color: var(--be-text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .empty {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: var(--be-flow-min-height, 14rem);
        color: var(--be-text-muted);
        font-size: var(--be-text-sm, 0.875rem);
      }
    `,
  ];

  /** Structured node definitions. */
  @property({ attribute: false })
  nodes: BeFlowNode[] = [];

  /** Directed edge definitions connecting node IDs (`from` -> `to`). */
  @property({ attribute: false })
  edges: BeFlowEdge[] = [];

  /** Layout direction: `'LR'` (left-to-right) or `'TB'` (top-to-bottom). */
  @property({ type: String, reflect: true })
  direction: BeFlowDirection = 'LR';

  /** Highlighted active node ID. */
  @property({ type: String, attribute: 'active-node-id' })
  activeNodeId = '';

  /** Node width in pixels used by the layout engine. */
  @property({ type: Number, attribute: 'node-width' })
  nodeWidth = 168;

  /** Node height in pixels used by the layout engine. */
  @property({ type: Number, attribute: 'node-height' })
  nodeHeight = 64;

  /** Gap between topological layers in pixels. */
  @property({ type: Number, attribute: 'layer-gap' })
  layerGap = 72;

  /** Gap between sibling nodes within the same layer in pixels. */
  @property({ type: Number, attribute: 'node-gap' })
  nodeGap = 24;

  /** Accessible label for the diagram region. */
  @property({ type: String })
  label = 'Flow diagram';

  /** Optional pluggable layout engine (e.g., `d3-dag` or `elkjs`). */
  @property({ attribute: false })
  layoutEngine?: BeFlowLayoutEngine;

  private readonly markerPrefix = createUniqueId('be-flow-arrow');

  private markerIdForTone(tone?: BeFlowTone): string {
    return `${this.markerPrefix}-${tone ?? 'default'}`;
  }

  override render() {
    if (this.nodes.length === 0) {
      return html`
        <div part="canvas" class="canvas" role="region" aria-label=${this.label}>
          <div class="empty">No flow nodes to display.</div>
        </div>
      `;
    }

    const layout = computeLayeredLayout(
      this.nodes,
      this.edges,
      {
        direction: this.direction,
        nodeWidth: this.nodeWidth,
        nodeHeight: this.nodeHeight,
        layerGap: this.layerGap,
        nodeGap: this.nodeGap,
        padding: 24,
      },
      this.layoutEngine,
    );

    const renderedEdges = this.edges
      .map((edge, idx) => {
        const fromPos = layout.positions.get(edge.from);
        const toPos = layout.positions.get(edge.to);
        if (!fromPos || !toPos) return null;
        const { d, mx, my } = buildEdgePath(
          fromPos,
          toPos,
          this.direction,
          this.nodeWidth,
          this.nodeHeight,
        );
        const edgeId = edge.id ?? `${edge.from}->${edge.to}-${idx}`;
        return { edge, edgeId, d, mx, my };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    const toneColors: Array<[string, string]> = [
      ['default', 'var(--be-border-strong)'],
      ['neutral', 'var(--be-border-strong)'],
      ['info', 'var(--be-status-info)'],
      ['success', 'var(--be-status-success)'],
      ['warn', 'var(--be-status-warn)'],
      ['danger', 'var(--be-status-danger)'],
    ];

    return html`
      <div part="canvas" class="canvas" role="region" aria-label=${this.label} tabindex="0">
        <div class="stage" style="width:${layout.width}px;height:${layout.height}px">
          <svg
            part="svg"
            class="edges-svg"
            width=${layout.width}
            height=${layout.height}
            viewBox="0 0 ${layout.width} ${layout.height}"
            aria-hidden="true"
          >
            ${svg`
              <defs>
                ${toneColors.map(
                  ([key, color]) => svg`
                    <marker
                      id="${this.markerPrefix}-${key}"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${color}" />
                    </marker>
                  `,
                )}
              </defs>
              ${renderedEdges.map(
                ({ edge, d }) => svg`
                  <path
                    part="edge"
                    class="edge-path"
                    d="${d}"
                    data-tone="${edge.tone ?? ''}"
                    data-dashed="${edge.dashed ? 'true' : 'false'}"
                    data-animated="${edge.animated ? 'true' : 'false'}"
                    marker-end="url(#${this.markerIdForTone(edge.tone)})"
                  />
                `,
              )}
            `}
          </svg>

          ${renderedEdges.map(({ edge, edgeId, mx, my }) =>
            edge.label
              ? html`
                  <button
                    type="button"
                    class="edge-label-btn"
                    style="left:${mx}px;top:${my}px"
                    aria-label="Edge ${edge.from} to ${edge.to}: ${edge.label}"
                    @click=${() => {
                      emitEvent<BeFlowEdgeSelectDetail>(this, 'be-edge-select', {
                        edge,
                        edgeId,
                      });
                    }}
                  >
                    ${edge.label}
                  </button>
                `
              : nothing,
          )}

          ${this.nodes.map((node) => {
            const pos = layout.positions.get(node.id);
            if (!pos) return nothing;
            const isActive = this.activeNodeId !== '' && this.activeNodeId === node.id;

            return html`
              <button
                part="node"
                type="button"
                class="node"
                data-node-id=${node.id}
                data-tone=${node.tone ?? nothing}
                data-active=${isActive ? 'true' : 'false'}
                aria-current=${isActive ? 'true' : nothing}
                style="left:${pos.x}px;top:${pos.y}px;width:${this.nodeWidth}px;height:${this.nodeHeight}px"
                @click=${() => {
                  emitEvent<BeFlowNodeSelectDetail>(this, 'be-node-select', {
                    node,
                    nodeId: node.id,
                  });
                }}
              >
                ${node.kind || node.metric
                  ? html`
                      <span class="node-top">
                        <span class="node-kind">${node.kind ?? ''}</span>
                        ${node.metric ? html`<span class="node-metric">${node.metric}</span>` : nothing}
                      </span>
                    `
                  : nothing}
                <span class="node-label">${node.label}</span>
                ${node.subtitle ? html`<span class="node-sub">${node.subtitle}</span>` : nothing}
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
    'be-flow': BeFlow;
  }
}
