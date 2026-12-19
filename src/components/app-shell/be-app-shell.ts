import { LitElement, css, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeCollapseChangeDetail {
  collapsed: boolean;
}

export interface BeSidebarResizeDetail {
  width: number;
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
 * @fires {CustomEvent<BeSidebarResizeDetail>} be-sidebar-resize - Cancelable event emitted when the sidebar width is resized (`{ width }`).
 *
 * @csspart header - Sticky topbar container.
 * @csspart sidebar - Left navigation rail container.
 * @csspart sidebar-resizer - Interactive edge resize handle when `resizable-sidebar` is enabled.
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

      :host([hide-sidebar]) {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
          'header'
          'main';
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
        position: relative;
        display: flex;
        flex-direction: column;
        background: var(--be-surface-raised);
        border-right: 1px solid var(--be-border-subtle);
        overflow-y: auto;
        overflow-x: hidden;
        padding: var(--be-space-3, 0.75rem) var(--be-space-2, 0.5rem);
        gap: var(--be-space-2, 0.5rem);
      }

      .sidebar-resizer {
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        width: 6px;
        cursor: col-resize;
        touch-action: none;
        user-select: none;
        z-index: 3;
        transition: background-color 120ms ease;
      }

      .sidebar-resizer:hover,
      .sidebar-resizer:focus-visible,
      .sidebar-resizer[data-resizing='true'] {
        background: var(--be-accent-primary);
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
        :host(:not([hide-sidebar])) {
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

  /** Removes the left navigation rail for top-navigation-only consoles. */
  @property({ type: Boolean, reflect: true, attribute: 'hide-sidebar' })
  hideSidebar = false;

  /**
   * Locks the main region to a flex column with `overflow: hidden` so full-height
   * children (e.g. `<be-data-table fill>`, `<be-split-pane>`, `<be-log-viewer>`)
   * fill the remaining viewport without double scrollbars.
   */
  @property({ type: Boolean, reflect: true, attribute: 'main-fill' })
  mainFill = false;

  /** Enables a draggable/keyboard boundary slider on the right edge of the sidebar. */
  @property({ type: Boolean, reflect: true, attribute: 'resizable-sidebar' })
  resizableSidebar = false;

  /** Minimum sidebar width in pixels when `resizable-sidebar` is enabled. */
  @property({ type: Number, attribute: 'sidebar-min' })
  sidebarMin = 180;

  /** Maximum sidebar width in pixels when `resizable-sidebar` is enabled. */
  @property({ type: Number, attribute: 'sidebar-max' })
  sidebarMax = 420;

  @state()
  private resizingSidebar = false;

  @state()
  private sidebarWidth = 240;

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

  private applySidebarWidth(nextRaw: number): void {
    const clamped = Math.max(this.sidebarMin, Math.min(this.sidebarMax, Math.round(nextRaw)));
    if (clamped === this.sidebarWidth) return;
    const allowed = emitCancelableEvent<BeSidebarResizeDetail>(this, 'be-sidebar-resize', {
      width: clamped,
    });
    if (allowed) {
      this.sidebarWidth = clamped;
      this.style.setProperty('--be-nav-width', `${clamped}px`);
    }
  }

  private handleSidebarResizePointerDown(event: PointerEvent): void {
    if (!this.resizableSidebar || this.collapsed || event.button !== 0) return;
    event.preventDefault();
    const handleEl = event.currentTarget as HTMLElement | null;
    try {
      handleEl?.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore synthetic events
    }

    const sidebarEl = this.renderRoot.querySelector<HTMLElement>('.sidebar');
    const startWidth = Math.round(sidebarEl?.getBoundingClientRect().width || this.sidebarWidth);
    this.sidebarWidth = startWidth;
    const startX = event.clientX;
    this.resizingSidebar = true;

    const onMove = (e: PointerEvent) => {
      this.applySidebarWidth(startWidth + (e.clientX - startX));
    };

    const onUp = (e: PointerEvent) => {
      this.resizingSidebar = false;
      try {
        handleEl?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  private handleSidebarResizeKeyDown(event: KeyboardEvent): void {
    if (!this.resizableSidebar || this.collapsed) return;
    const step = event.shiftKey ? 4 : 16;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.applySidebarWidth(this.sidebarWidth - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.applySidebarWidth(this.sidebarWidth + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.applySidebarWidth(this.sidebarMin);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.applySidebarWidth(this.sidebarMax);
    }
  }

  override render() {
    return html`
      <header part="header" class="header">
        ${this.hideToggle || this.hideSidebar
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

      ${this.hideSidebar
        ? nothing
        : html`
            <aside part="sidebar" class="sidebar">
              <nav class="nav-content" aria-label=${this.navLabel}>
                <slot name="nav" @slotchange=${this.handleNavSlotChange}></slot>
              </nav>
              <div class="nav-footer">
                <slot name="nav-footer"></slot>
              </div>
              ${this.resizableSidebar && !this.collapsed
                ? html`
                    <div
                      part="sidebar-resizer"
                      class="sidebar-resizer"
                      role="separator"
                      tabindex="0"
                      aria-label="Resize navigation sidebar"
                      aria-orientation="vertical"
                      aria-valuemin=${this.sidebarMin}
                      aria-valuemax=${this.sidebarMax}
                      aria-valuenow=${this.sidebarWidth}
                      data-resizing=${this.resizingSidebar ? 'true' : 'false'}
                      @pointerdown=${this.handleSidebarResizePointerDown}
                      @keydown=${this.handleSidebarResizeKeyDown}
                    ></div>
                  `
                : nothing}
            </aside>
          `}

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
