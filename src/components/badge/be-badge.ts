import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeBadgeTone = 'neutral' | 'accent' | 'success' | 'warn' | 'danger' | 'info';
export type BeBadgeSize = 'sm' | 'md';

/**
 * `<be-badge>` renders a compact status pill or counter with optional live
 * `dot` and `pulse` health indicators.
 *
 * @slot - Badge label text.
 * @csspart base - Pill container.
 * @csspart dot - Optional status indicator dot.
 * @cssprop [--be-badge-radius=var(--be-radius-badge, var(--be-radius-full, 9999px))] - Corner radius override for badges.
 * @cssprop [--be-badge-corner-shape=var(--be-corner-shape, round)] - Corner shape override (`round` or `bevel`).
 * @cssprop [--be-badge-clip=var(--be-clip-sm, none)] - Fallback clip-path override when `corner-shape` is unsupported.
 */
export class BeBadge extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.1875rem 0.5rem;
        border-radius: var(--be-badge-radius, var(--be-radius-badge, var(--be-radius-full, 9999px)));
        corner-shape: var(--be-badge-corner-shape, var(--be-corner-shape, round));
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        line-height: 1.25;
        white-space: nowrap;
        border: 1px solid transparent;
        font-variant-numeric: tabular-nums;
      }

      @supports not (corner-shape: bevel) {
        .badge {
          clip-path: var(--be-badge-clip, var(--be-clip-badge, var(--be-clip-sm, none)));
        }
      }

      :host([pill]) .badge {
        border-radius: 9999px;
        corner-shape: round;
        clip-path: none;
      }

      :host([size='sm']) .badge {
        padding: 0.125rem 0.375rem;
        font-size: 0.6875rem;
      }

      :host([tone='neutral']) .badge,
      :host(:not([tone])) .badge {
        color: var(--be-status-neutral);
        background: var(--be-status-neutral-bg);
      }

      :host([tone='accent']) .badge {
        color: var(--be-accent-text);
        background: var(--be-accent-subtle);
      }

      :host([tone='success']) .badge {
        color: var(--be-status-success);
        background: var(--be-status-success-bg);
      }

      :host([tone='warn']) .badge {
        color: var(--be-status-warn);
        background: var(--be-status-warn-bg);
      }

      :host([tone='danger']) .badge {
        color: var(--be-status-danger);
        background: var(--be-status-danger-bg);
      }

      :host([tone='info']) .badge {
        color: var(--be-status-info);
        background: var(--be-status-info-bg);
      }

      .dot {
        position: relative;
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      :host([pulse]) .dot::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: currentColor;
        animation: be-badge-pulse 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
      }

      @keyframes be-badge-pulse {
        0% {
          transform: scale(1);
          opacity: 0.7;
        }
        75%,
        100% {
          transform: scale(2.2);
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        :host([pulse]) .dot::after {
          animation: none;
          display: none;
        }
      }

      @media (forced-colors: active) {
        .badge {
          border-color: CanvasText;
        }
      }
    `,
  ];

  /** Semantic color tone. */
  @property({ type: String, reflect: true })
  tone: BeBadgeTone = 'neutral';

  /** Visual size. */
  @property({ type: String, reflect: true })
  size: BeBadgeSize = 'md';

  /** Renders a leading status dot. */
  @property({ type: Boolean, reflect: true })
  dot = false;

  /** Animates the status dot (honors `prefers-reduced-motion`). */
  @property({ type: Boolean, reflect: true })
  pulse = false;

  /** Forces a rounded pill shape even when the active theme uses `cut` or `none` corners. */
  @property({ type: Boolean, reflect: true })
  pill = false;

  override render() {
    return html`
      <span part="base" class="badge">
        ${this.dot || this.pulse ? html`<span part="dot" class="dot" aria-hidden="true"></span>` : null}
        <slot></slot>
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-badge': BeBadge;
  }
}
