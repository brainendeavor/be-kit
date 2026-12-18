import { LitElement, css, html } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeCollapseChangeDetail {
  collapsed: boolean;
}

/**
 * `<be-app-shell>` provides a responsive dashboard/console layout with a sticky
 * topbar, a collapsible left navigation rail (expanded + icon-only collapsed),
 * and a main content region.
 *
 * @slot topbar - Sticky top header bar content.
 * @slot nav - Navigation items (`<be-nav-group>`, `<be-nav-item>`).
 * @slot nav-footer - Footer pinned to the bottom of the navigation rail.
 * @slot - Main scrollable workspace content.
 *
 * @fires {CustomEvent<BeCollapseChangeDetail>} be-collapse-change - Cancelable event emitted when the rail collapse state toggles.
 *
 * @csspart header - Sticky topbar container.
 * @csspart sidebar - Left navigation rail container.
 * @csspart main - Main content area.
 * @csspart toggle - Built-in sidebar collapse button.
 *
 * @cssprop --be-topbar-height - Height of the sticky topbar (default `3.25rem`).
 * @cssprop --be-nav-width - Expanded sidebar width (default `15rem`).
 * @cssprop --be-nav-collapsed-width - Collapsed icon-only sidebar width (default `3.75rem`).
 * @cssprop --be-main-padding - Padding inside the main content area (default `var(--be-space-5, 1.25rem)`).
 */
export class BeAppShell extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: grid;
        grid-template-rows: var(--be-topbar-height, 3.25rem) minmax(0, 1fr);
        grid-template-columns: var(--be-nav-width, 15rem) minmax(0, 1fr);
        grid-template-areas:
          'header header'
          'sidebar main';
        min-height: 100%;
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
      }

      :host([collapsed]) {
        grid-template-columns: var(--be-nav-collapsed-width, 3.75rem) minmax(0, 1fr);
      }

      .header {
        grid-area: header;
        position: sticky;
        top: 0;
        z-index: var(--be-z-sticky, 10);
        display: flex;
        align-items: center;
        gap: var(--be-space-3, 0.75rem);
        padding: 0 var(--be-space-4, 1rem);
        background: var(--be-surface-raised);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 2rem;
        min-height: 2rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-secondary);
        cursor: pointer;
        flex-shrink: 0;
      }

      .toggle:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .topbar-slot {
        display: flex;
        align-items: center;
        flex: 1;
        min-width: 0;
        gap: var(--be-space-3, 0.75rem);
      }

      .sidebar {
        grid-area: sidebar;
        display: flex;
        flex-direction: column;
        background: var(--be-surface-raised);
        border-right: 1px solid var(--be-border-subtle);
        overflow-y: auto;
        overflow-x: hidden;
        padding: var(--be-space-3, 0.75rem) var(--be-space-2, 0.5rem);
        gap: var(--be-space-2, 0.5rem);
      }

      .nav-content {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-3, 0.75rem);
        flex: 1;
      }

      .nav-footer {
        margin-top: auto;
        padding-top: var(--be-space-2, 0.5rem);
        border-top: 1px solid var(--be-border-subtle);
      }

      :host([main-fill]) {
        height: 100%;
      }

      .main {
        grid-area: main;
        min-width: 0;
        overflow: auto;
        padding: var(--be-main-padding, var(--be-space-5, 1.25rem));
      }

      :host([main-fill]) .main {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
      }

      @media (max-width: 48rem) {
        :host {
          grid-template-columns: var(--be-nav-collapsed-width, 3.75rem) minmax(0, 1fr);
        }
      }
    `,
  ];

  /** Whether the left navigation rail is collapsed to icon-only mode. */
  @property({ type: Boolean, reflect: true })
  collapsed = false;

  /** Accessible label for the navigation landmark. */
  @property({ type: String, attribute: 'nav-label' })
  navLabel = 'Primary navigation';

  /** Hides the built-in topbar collapse toggle button if the host provides its own. */
  @property({ type: Boolean, attribute: 'hide-toggle' })
  hideToggle = false;

  /**
   * Locks the main region to a flex column with `overflow: hidden` so full-height
   * children (e.g. `<be-data-table fill>`, `<be-split-pane>`, `<be-log-viewer>`)
   * fill the remaining viewport without double scrollbars.
   */
  @property({ type: Boolean, reflect: true, attribute: 'main-fill' })
  mainFill = false;

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('collapsed')) {
      this.syncNavCollapsed();
    }
  }

  private handleNavSlotChange(): void {
    this.syncNavCollapsed();
  }

  private syncNavCollapsed(): void {
    const navItems = this.querySelectorAll('be-nav-group, be-nav-item');
    navItems.forEach((el) => {
      el.toggleAttribute('collapsed', this.collapsed);
    });
  }

  private handleToggleClick(): void {
    const next = !this.collapsed;
    const allowed = emitCancelableEvent<BeCollapseChangeDetail>(this, 'be-collapse-change', {
      collapsed: next,
    });
    if (allowed) {
      this.collapsed = next;
    }
  }

  override render() {
    return html`
      <header part="header" class="header">
        ${this.hideToggle
          ? null
          : html`
              <button
                part="toggle"
                class="toggle"
                type="button"
                aria-label=${this.collapsed ? 'Expand navigation' : 'Collapse navigation'}
                aria-expanded=${String(!this.collapsed)}
                @click=${this.handleToggleClick}
              >
                ${unsafeSVG(getChromeIconSvgString('panel-left', 18))}
              </button>
            `}
        <div class="topbar-slot">
          <slot name="topbar"></slot>
        </div>
      </header>

      <aside part="sidebar" class="sidebar">
        <nav class="nav-content" aria-label=${this.navLabel}>
          <slot name="nav" @slotchange=${this.handleNavSlotChange}></slot>
        </nav>
        <div class="nav-footer">
          <slot name="nav-footer"></slot>
        </div>
      </aside>

      <main part="main" class="main">
        <slot></slot>
      </main>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-app-shell': BeAppShell;
  }
}
