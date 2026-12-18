import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeFrameTone = 'neutral' | 'info' | 'success' | 'warn' | 'danger';
export type BeFrameLayout = 'stack' | 'grid' | 'inline';

export interface BeFrameToggleDetail {
  open: boolean;
}

export interface BeFrameSelectDetail {
  value: string;
  heading: string;
}

/**
 * `<be-frame>` is a zero-shadow, depth-aware nested container for
 * hierarchical infrastructure and observability views (e.g., Pods -> Containers,
 * FluxCell Types -> Worker Instances, Regions -> Services).
 *
 * Automatically alternates surface contrast and tightens padding when nested,
 * supports status-rail health rollups, recursive `expandAll()` / `collapseAll()`,
 * opt-in `cascade-controls`, and click-isolated `meta` / `actions` slots.
 *
 * @slot - Nested `<be-frame>`, `<be-tile>`, or custom body content.
 * @slot meta - Rolled-up health badges, counts, or status indicators in the header.
 * @slot actions - Arbitrary clickable application actions in the header.
 *
 * @fires {CustomEvent<BeFrameToggleDetail>} be-toggle - Cancelable event emitted when a collapsible frame toggles (`{ open }`).
 * @fires {CustomEvent<BeFrameSelectDetail>} be-select - Emitted when an `interactive` frame header is activated (`{ value, heading }`).
 *
 * @csspart base - Outer containment frame.
 * @csspart header - Compact header bar.
 * @csspart trigger - Collapse/expand `<button>` when `collapsible` is enabled.
 * @csspart body - Slotted children container.
 * @csspart actions - Trailing header actions container.
 *
 * @cssprop --be-frame-min-col - Minimum column width when `layout="grid"` (default `13rem`).
 */
export class BeFrame extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .frame {
        display: flex;
        flex-direction: column;
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-md, 0.5rem);
        overflow: hidden;
        transition: border-color 120ms ease;
      }

      :host([data-depth='odd']) .frame {
        background: var(--be-surface-bg);
      }

      :host([active]) .frame {
        border-color: var(--be-accent-primary);
      }

      :host([tone='info']) .frame {
        box-shadow: inset 3px 0 0 var(--be-status-info);
      }
      :host([tone='success']) .frame {
        box-shadow: inset 3px 0 0 var(--be-status-success);
      }
      :host([tone='warn']) .frame {
        box-shadow: inset 3px 0 0 var(--be-status-warn);
      }
      :host([tone='danger']) .frame {
        box-shadow: inset 3px 0 0 var(--be-status-danger);
      }

      .header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-3, 0.75rem);
        border-bottom: 1px solid var(--be-border-subtle);
        min-height: 2.25rem;
      }

      :host([data-depth='odd']) .header {
        padding: 0.375rem var(--be-space-2, 0.5rem);
      }

      :host([collapsible]:not([open])) .header {
        border-bottom-color: transparent;
      }

      .header-left {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        min-width: 0;
        flex: 1 1 auto;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        flex-shrink: 0;
      }

      .trigger:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .chevron {
        display: inline-flex;
        transition: transform 160ms ease;
      }

      :host([collapsible]:not([open])) .chevron {
        transform: rotate(-90deg);
      }

      .kind {
        display: inline-flex;
        align-items: center;
        padding: 0.0625rem 0.375rem;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-sunken);
        border: 1px solid var(--be-border-subtle);
        font-family: var(--be-font-mono);
        font-size: 0.6875rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--be-text-secondary);
        flex-shrink: 0;
      }

      .title-wrap {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0.375rem;
        min-width: 0;
      }

      .title-btn {
        display: inline-flex;
        align-items: baseline;
        gap: 0.375rem;
        min-height: 1.5rem;
        padding: 0 0.25rem;
        border: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        cursor: pointer;
        text-align: left;
      }

      .title-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-accent-text);
      }

      .heading {
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 600;
        color: inherit;
        font-family: var(--be-font-mono);
        overflow-wrap: anywhere;
      }

      .subtitle {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .header-right {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        flex-shrink: 0;
      }

      .cascade-group {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
      }

      .cascade-btn {
        display: inline-flex;
        align-items: center;
        min-height: 1.5rem;
        padding: 0 0.4rem;
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-secondary);
        font: inherit;
        font-size: 0.6875rem;
        font-weight: 500;
        cursor: pointer;
      }

      .cascade-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
        border-color: var(--be-border-strong);
      }

      .collapse-wrap {
        display: grid;
        grid-template-rows: 1fr;
        transition: grid-template-rows 180ms ease;
      }

      :host([collapsible]:not([open])) .collapse-wrap {
        grid-template-rows: 0fr;
      }

      .collapse-inner {
        overflow: hidden;
        min-height: 0;
      }

      .body {
        padding: var(--be-space-3, 0.75rem);
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
      }

      :host([data-depth='odd']) .body {
        padding: var(--be-space-2, 0.5rem);
      }

      :host([layout='grid']) .body {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(var(--be-frame-min-col, 13rem), 1fr));
        gap: var(--be-space-2, 0.5rem);
      }

      :host([layout='inline']) .body {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--be-space-2, 0.5rem);
      }
    `,
  ];

  /** Compact monospace resource type tag (e.g. `POD`, `FLUXCELL`, `NODE`). */
  @property({ type: String })
  kind = '';

  /** Primary resource heading / name. */
  @property({ type: String })
  heading = '';

  /** Optional secondary metadata displayed next to the heading. */
  @property({ type: String })
  subtitle = '';

  /** Semantic health tone rendered as a 3px left status rail. */
  @property({ type: String, reflect: true })
  tone: BeFrameTone = 'neutral';

  /** Child layout mode: `'stack'`, `'grid'`, or `'inline'`. */
  @property({ type: String, reflect: true })
  layout: BeFrameLayout = 'stack';

  /** Enables accordion collapse/expand on the frame body. */
  @property({ type: Boolean, reflect: true })
  collapsible = false;

  /** Whether the frame body is expanded when `collapsible` is enabled. */
  @property({ type: Boolean, reflect: true })
  open = true;

  /** Renders inline header buttons to recursively expand/collapse nested `<be-frame>` children. */
  @property({ type: Boolean, reflect: true, attribute: 'cascade-controls' })
  cascadeControls = false;

  /** Makes the frame header title clickable (`be-select`) for inspector drawers. */
  @property({ type: Boolean, reflect: true })
  interactive = false;

  /** Marks this frame as the active selected resource. */
  @property({ type: Boolean, reflect: true })
  active = false;

  /** Optional identifier emitted in `be-select` event detail. */
  @property({ type: String })
  value = '';

  private readonly bodyId = createUniqueId('be-frame-body');

  override connectedCallback(): void {
    super.connectedCallback();
    let depth = 0;
    let cur = this.parentElement;
    while (cur) {
      if (cur.tagName.toLowerCase() === 'be-frame') depth += 1;
      cur = cur.parentElement;
    }
    this.setAttribute('data-depth', depth % 2 === 1 ? 'odd' : 'even');
  }

  /** Recursively expands this frame and all nested descendant `<be-frame>` elements. */
  expandAll(): void {
    if (this.collapsible && !this.open) {
      const allowed = emitCancelableEvent<BeFrameToggleDetail>(this, 'be-toggle', { open: true });
      if (allowed) this.open = true;
    }
    this.querySelectorAll<BeFrame>('be-frame').forEach((child) => {
      if (child.collapsible && !child.open) {
        const allowed = emitCancelableEvent<BeFrameToggleDetail>(child, 'be-toggle', { open: true });
        if (allowed) child.open = true;
      }
    });
  }

  /** Recursively collapses all nested descendant `<be-frame>` elements (and optionally keeps or collapses self). */
  collapseAll(): void {
    this.querySelectorAll<BeFrame>('be-frame').forEach((child) => {
      if (child.collapsible && child.open) {
        const allowed = emitCancelableEvent<BeFrameToggleDetail>(child, 'be-toggle', { open: false });
        if (allowed) child.open = false;
      }
    });
  }

  private handleToggle(): void {
    if (!this.collapsible) return;
    const next = !this.open;
    const allowed = emitCancelableEvent<BeFrameToggleDetail>(this, 'be-toggle', { open: next });
    if (allowed) {
      this.open = next;
    }
  }

  private handleSelect(): void {
    if (!this.interactive) return;
    emitEvent<BeFrameSelectDetail>(this, 'be-select', {
      value: this.value || this.heading,
      heading: this.heading,
    });
  }

  override render() {
    const isHidden = this.collapsible && !this.open;

    return html`
      <section part="base" class="frame" aria-label=${this.heading || this.kind || 'Resource frame'}>
        <div part="header" class="header">
          <div class="header-left">
            ${this.collapsible
              ? html`
                  <button
                    part="trigger"
                    type="button"
                    class="trigger"
                    aria-expanded=${String(this.open)}
                    aria-controls=${this.bodyId}
                    aria-label=${this.open
                      ? `Collapse ${this.heading || 'frame'}`
                      : `Expand ${this.heading || 'frame'}`}
                    @click=${this.handleToggle}
                  >
                    <span class="chevron" aria-hidden="true">
                      ${unsafeSVG(getChromeIconSvgString('chevron-down', 14))}
                    </span>
                  </button>
                `
              : nothing}
            ${this.kind ? html`<span class="kind">${this.kind}</span>` : nothing}
            ${this.interactive
              ? html`
                  <button
                    type="button"
                    class="title-btn"
                    aria-current=${this.active ? 'true' : nothing}
                    @click=${this.handleSelect}
                  >
                    <span class="heading">${this.heading}</span>
                    ${this.subtitle ? html`<span class="subtitle">${this.subtitle}</span>` : nothing}
                  </button>
                `
              : html`
                  <div class="title-wrap">
                    ${this.heading ? html`<span class="heading">${this.heading}</span>` : nothing}
                    ${this.subtitle ? html`<span class="subtitle">${this.subtitle}</span>` : nothing}
                  </div>
                `}
          </div>

          <div
            part="actions"
            class="header-right"
            @click=${(e: Event) => e.stopPropagation()}
          >
            <slot name="meta"></slot>
            ${this.cascadeControls
              ? html`
                  <div class="cascade-group" role="group" aria-label="Nested frame controls">
                    <button
                      type="button"
                      class="cascade-btn"
                      @click=${() => this.expandAll()}
                    >
                      Expand nested
                    </button>
                    <button
                      type="button"
                      class="cascade-btn"
                      @click=${() => this.collapseAll()}
                    >
                      Collapse nested
                    </button>
                  </div>
                `
              : nothing}
            <slot name="actions"></slot>
          </div>
        </div>

        <div class="collapse-wrap" ?inert=${isHidden} aria-hidden=${isHidden ? 'true' : nothing}>
          <div class="collapse-inner">
            <div part="body" id=${this.bodyId} class="body">
              <slot></slot>
            </div>
          </div>
        </div>
      </section>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-frame': BeFrame;
  }
}
