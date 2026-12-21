import type { ReactiveController, ReactiveControllerHost } from 'lit';

export type RovingOrientation = 'horizontal' | 'vertical' | 'both';

export interface RovingTabindexOptions {
  /** Returns the ordered list of candidate elements managed by this controller. */
  getItems: () => HTMLElement[];
  /** Axis of arrow-key navigation. Defaults to `'vertical'`. */
  orientation?: RovingOrientation | (() => RovingOrientation);
  /** Whether navigation wraps from last -> first and first -> last. Defaults to `true`. */
  loop?: boolean;
  /** Enable type-ahead character search (menus, listboxes). Defaults to `false`. */
  typeahead?: boolean;
  /** Optional predicate to skip disabled/hidden items. */
  isFocusable?: (el: HTMLElement) => boolean;
  /** Callback invoked whenever the active item changes via keyboard. */
  onActiveChange?: (el: HTMLElement, index: number) => void;
  /** Optional guard to ignore keydown events originating outside the roving items. */
  shouldHandleKeyDown?: (event: KeyboardEvent) => boolean;
}

const DEFAULT_IS_FOCUSABLE = (el: HTMLElement): boolean => {
  if (el.hidden) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  if ('disabled' in el && Boolean((el as HTMLButtonElement).disabled)) return false;
  return true;
};

/**
 * W3C APG Roving Tabindex ReactiveController for composite widgets
 * (`<be-tabs>`, `<be-menu>`, `<be-select>`, `<be-data-table>`, `<be-command-palette>`).
 */
export class RovingTabindexController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private readonly options: RovingTabindexOptions;
  private activeIndex = 0;
  private typeaheadBuffer = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(host: ReactiveControllerHost & HTMLElement, options: RovingTabindexOptions) {
    this.host = host;
    this.options = options;
    host.addController(this);
  }

  hostConnected(): void {
    this.host.addEventListener('keydown', this.handleKeyDown);
  }

  hostDisconnected(): void {
    this.host.removeEventListener('keydown', this.handleKeyDown);
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
  }

  hostUpdated(): void {
    this.syncTabIndices();
  }

  /** Synchronizes `tabindex="0"` on the active item and `"-1"` on all others. */
  syncTabIndices(): void {
    const items = this.getFocusableItems();
    if (items.length === 0) return;
    if (this.activeIndex < 0 || this.activeIndex >= items.length) {
      this.activeIndex = 0;
    }
    const allItems = this.options.getItems();
    const activeEl = items[this.activeIndex];
    for (const item of allItems) {
      item.tabIndex = item === activeEl ? 0 : -1;
    }
  }

  /** Programmatically sets the active item and optionally moves DOM focus. */
  setActive(index: number, focus = false, notify = false): void {
    const items = this.getFocusableItems();
    if (items.length === 0) return;
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    this.activeIndex = clamped;
    this.syncTabIndices();
    const target = items[clamped];
    if (target) {
      if (focus) {
        target.focus();
      }
      if (notify) {
        this.options.onActiveChange?.(target, clamped);
      }
    }
  }

  /** Sets the active item by element reference. */
  setActiveElement(el: HTMLElement, focus = false): void {
    const items = this.getFocusableItems();
    const idx = items.indexOf(el);
    if (idx !== -1) {
      this.setActive(idx, focus);
    }
  }

  private getFocusableItems(): HTMLElement[] {
    const check = this.options.isFocusable ?? DEFAULT_IS_FOCUSABLE;
    return this.options.getItems().filter(check);
  }

  private getOrientation(): RovingOrientation {
    const opt = this.options.orientation;
    return typeof opt === 'function' ? opt() : (opt ?? 'vertical');
  }

  private isRtl(): boolean {
    if (typeof getComputedStyle === 'undefined') return false;
    return getComputedStyle(this.host).direction === 'rtl';
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.options.shouldHandleKeyDown && !this.options.shouldHandleKeyDown(event)) {
      return;
    }

    const items = this.getFocusableItems();
    if (items.length === 0) return;

    const orientation = this.getOrientation();
    const loop = this.options.loop ?? true;
    const rtl = this.isRtl();

    // Sync activeIndex with currently focused item if user clicked or tabbed into it.
    const activeEl =
      (this.host.shadowRoot?.activeElement as HTMLElement | null) ??
      (document.activeElement as HTMLElement | null);
    const focusedIdx = activeEl ? items.indexOf(activeEl) : -1;
    if (focusedIdx !== -1) {
      this.activeIndex = focusedIdx;
    }

    let delta = 0;
    let jumpTo: number | null = null;

    switch (event.key) {
      case 'ArrowDown':
        if (orientation === 'vertical' || orientation === 'both') delta = 1;
        break;
      case 'ArrowUp':
        if (orientation === 'vertical' || orientation === 'both') delta = -1;
        break;
      case 'ArrowRight':
        if (orientation === 'horizontal' || orientation === 'both') delta = rtl ? -1 : 1;
        break;
      case 'ArrowLeft':
        if (orientation === 'horizontal' || orientation === 'both') delta = rtl ? 1 : -1;
        break;
      case 'Home':
        jumpTo = 0;
        break;
      case 'End':
        jumpTo = items.length - 1;
        break;
      default:
        if (
          this.options.typeahead &&
          event.key.length === 1 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey
        ) {
          this.handleTypeahead(event.key, items);
        }
        return;
    }

    if (delta === 0 && jumpTo === null) return;

    event.preventDefault();

    let nextIndex = jumpTo !== null ? jumpTo : this.activeIndex + delta;
    if (loop) {
      nextIndex = (nextIndex + items.length) % items.length;
    } else {
      nextIndex = Math.max(0, Math.min(nextIndex, items.length - 1));
    }

    this.setActive(nextIndex, true, true);
  };

  private handleTypeahead(char: string, items: HTMLElement[]): void {
    this.typeaheadBuffer += char.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadBuffer = '';
    }, 500);

    const start = (this.activeIndex + 1) % items.length;
    for (let i = 0; i < items.length; i += 1) {
      const idx = (start + i) % items.length;
      const text = items[idx]?.textContent?.trim().toLowerCase() ?? '';
      if (text.startsWith(this.typeaheadBuffer)) {
        this.setActive(idx, true, true);
        return;
      }
    }
  }
}
