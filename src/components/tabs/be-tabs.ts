import { LitElement, css, html } from 'lit';
import { property, state } from 'lit/decorators.js';
import { createUniqueId } from '../../internal/aria.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { RovingTabindexController } from '../../internal/roving-tabindex.js';
import { beBaseStyles } from '../../styles/reset.js';
import type { BeTab } from './be-tab.js';
import type { BeTabPanel } from './be-tab-panel.js';

export interface BeTabChangeDetail {
  active: string;
  previous: string;
}

/**
 * `<be-tabs>` implements the W3C APG Tabs pattern with roving tabindex,
 * automatic or manual keyboard activation, and Flux-friendly controlled state.
 *
 * @slot tab - `<be-tab>` elements.
 * @slot actions - Optional trailing controls (e.g. dropdowns, buttons) right-aligned in the tablist bar.
 * @slot - `<be-tab-panel>` elements.
 *
 * @fires {CustomEvent<BeTabChangeDetail>} be-tab-change - Cancelable event emitted when the active tab changes.
 *
 * @csspart tablist - The horizontal tablist bar container (includes tabs and optional trailing actions).
 * @csspart actions - Wrapper for the optional trailing `actions` slot.
 * @csspart panels - Container for `<be-tab-panel>` children.
 */
export class BeTabs extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .tablist {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        box-shadow: inset 0 -1px 0 var(--be-border-subtle);
      }

      .tabs-track {
        display: flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        min-width: 0;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
      }

      .tabs-track::-webkit-scrollbar {
        display: none;
      }

      .actions {
        margin-inline-start: auto;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }

      .actions[hidden] {
        display: none;
      }

      .panels {
        display: block;
      }
    `,
  ];

  /** Currently active tab panel name. Supports controlled Flux state. */
  @property({ type: String, reflect: true })
  active = '';

  /** `'auto'` activates tabs on arrow focus; `'manual'` requires Enter/Space. */
  @property({ type: String })
  activation: 'auto' | 'manual' = 'auto';

  /** Accessible label for the `tablist`. */
  @property({ type: String })
  label = 'Tabs';

  @state()
  private hasActions = false;

  private readonly roving: RovingTabindexController;

  constructor() {
    super();
    this.roving = new RovingTabindexController(this, {
      getItems: () => this.getTabs(),
      orientation: 'horizontal',
      loop: true,
      shouldHandleKeyDown: (event) => {
        const target = (event.target as HTMLElement | null)?.closest('be-tab') as BeTab | null;
        return Boolean(
          target &&
            target.parentElement === this &&
            (target.getAttribute('slot') === 'tab' || !target.hasAttribute('slot')),
        );
      },
      onActiveChange: (el) => {
        if (this.activation === 'auto') {
          const tab = el as BeTab;
          if (tab.panel) {
            this.requestTabChange(tab.panel);
          }
        }
      },
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.handleClick);
    this.addEventListener('keydown', this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.handleClick);
    this.removeEventListener('keydown', this.handleKeyDown);
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('active')) {
      this.syncTabsAndPanels();
    }
  }

  private getTabs(): BeTab[] {
    return Array.from(this.children).filter(
      (el): el is BeTab =>
        el.tagName.toLowerCase() === 'be-tab' &&
        (el.getAttribute('slot') === 'tab' || !el.hasAttribute('slot')),
    );
  }

  private getPanels(): BeTabPanel[] {
    return Array.from(this.children).filter(
      (el): el is BeTabPanel => el.tagName.toLowerCase() === 'be-tab-panel',
    );
  }

  private handleSlotChange(): void {
    this.syncTabsAndPanels();
  }

  private handleActionsSlotChange(event: Event): void {
    const slot = event.target as HTMLSlotElement;
    this.hasActions = slot.assignedElements({ flatten: true }).length > 0;
  }

  private syncTabsAndPanels(): void {
    const tabs = this.getTabs();
    const panels = this.getPanels();
    if (tabs.length === 0) return;

    // Default active to the first non-disabled tab if unset.
    if (!this.active || !tabs.some((t) => t.panel === this.active)) {
      const firstEnabled = tabs.find((t) => !t.disabled) ?? tabs[0];
      if (firstEnabled?.panel) {
        this.active = firstEnabled.panel;
      }
    }

    const panelMap = new Map<string, BeTabPanel>();
    for (const panel of panels) {
      if (!panel.id) panel.id = createUniqueId('be-tabpanel');
      panelMap.set(panel.name, panel);
    }

    for (const tab of tabs) {
      if (!tab.id) tab.id = createUniqueId('be-tab');
      const isActive = tab.panel === this.active;
      tab.active = isActive;
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');

      const matchingPanel = panelMap.get(tab.panel);
      if (matchingPanel) {
        tab.setAttribute('aria-controls', matchingPanel.id);
        matchingPanel.setAttribute('aria-labelledby', tab.id);
      } else {
        tab.removeAttribute('aria-controls');
      }
    }

    for (const panel of panels) {
      const isActive = panel.name === this.active;
      panel.active = isActive;
      panel.hidden = !isActive;
      panel.tabIndex = isActive ? 0 : -1;
    }

    const activeTab = tabs.find((t) => t.panel === this.active && !t.disabled);
    if (activeTab) {
      this.roving.setActiveElement(activeTab, false);
    } else {
      this.roving.syncTabIndices();
    }
  }

  private requestTabChange(nextPanel: string): void {
    if (!nextPanel || nextPanel === this.active) return;
    const previous = this.active;
    const allowed = emitCancelableEvent<BeTabChangeDetail>(this, 'be-tab-change', {
      active: nextPanel,
      previous,
    });
    if (allowed) {
      this.active = nextPanel;
    }
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const target = (event.target as HTMLElement | null)?.closest('be-tab') as BeTab | null;
    if (
      !target ||
      target.parentElement !== this ||
      target.disabled ||
      (target.hasAttribute('slot') && target.getAttribute('slot') !== 'tab')
    ) {
      return;
    }
    this.roving.setActiveElement(target, false);
    this.requestTabChange(target.panel);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = (event.target as HTMLElement | null)?.closest('be-tab') as BeTab | null;
    if (
      !target ||
      target.parentElement !== this ||
      target.disabled ||
      (target.hasAttribute('slot') && target.getAttribute('slot') !== 'tab')
    ) {
      return;
    }
    event.preventDefault();
    this.requestTabChange(target.panel);
  };

  override render() {
    return html`
      <div part="tablist" class="tablist">
        <div class="tabs-track" role="tablist" aria-label=${this.label}>
          <slot name="tab" @slotchange=${this.handleSlotChange}></slot>
        </div>
        <div part="actions" class="actions" ?hidden=${!this.hasActions}>
          <slot name="actions" @slotchange=${this.handleActionsSlotChange}></slot>
        </div>
      </div>
      <div part="panels" class="panels">
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-tabs': BeTabs;
  }
}
