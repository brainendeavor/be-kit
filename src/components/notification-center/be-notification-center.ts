import { LitElement, css, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import type { BePlacement } from '../../internal/anchor-fallback.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString, type ChromeIconName } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import '../badge/index.js';
import '../drawer/index.js';
import '../empty-state/index.js';
import '../popover/index.js';
import type { BeDrawerPlacement } from '../drawer/be-drawer.js';
import type { BeOpenChangeDetail } from '../popover/be-popover.js';

export type BeNotificationTone = 'info' | 'success' | 'warning' | 'danger';
export type BeNotificationMode = 'drawer' | 'popover';
export type BeNotificationFilter = 'all' | 'unread';

export interface BeNotificationItem {
  id: string;
  title: string;
  message?: string;
  tone?: BeNotificationTone;
  timestamp?: string;
  read?: boolean;
  source?: string;
  actionLabel?: string;
}

export interface BeNotificationPushOptions extends Omit<BeNotificationItem, 'id'> {
  id?: string;
  /** Announce via the shared live region when pushed (default `true`). */
  announce?: boolean;
}

export interface BeNotificationReadDetail {
  id: string;
  read: boolean;
  item: BeNotificationItem;
}

export interface BeNotificationItemDetail {
  id: string;
  item: BeNotificationItem;
}

export interface BeNotificationBulkDetail {
  count: number;
}

const TONE_ICONS: Record<BeNotificationTone, ChromeIconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-triangle',
  danger: 'alert-circle',
};

type StoreListener = (items: BeNotificationItem[]) => void;

let storeCounter = 0;
let storeItems: BeNotificationItem[] = [];
const storeListeners = new Set<StoreListener>();

function notifyStoreListeners(): void {
  const snapshot = [...storeItems];
  for (const listener of storeListeners) {
    listener(snapshot);
  }
}

/**
 * Persistent, non-ephemeral notification store paired with `<be-notification-center>`.
 * Works as a drop-in alternative to `toast.show()` when notifications should remain
 * reviewable in a drawer or dropdown until read or dismissed.
 */
export const notifications = {
  push(options: BeNotificationPushOptions): BeNotificationItem {
    storeCounter += 1;
    const item: BeNotificationItem = {
      id: options.id ?? `be-notif-${storeCounter}`,
      title: options.title,
      message: options.message,
      tone: options.tone ?? 'info',
      timestamp: options.timestamp ?? 'Just now',
      read: options.read ?? false,
      source: options.source,
      actionLabel: options.actionLabel,
    };
    storeItems = [item, ...storeItems];
    notifyStoreListeners();

    if (options.announce !== false) {
      const politeness =
        item.tone === 'danger' || item.tone === 'warning' ? 'assertive' : 'polite';
      announce(item.message ? `${item.title}: ${item.message}` : item.title, politeness);
    }
    return item;
  },

  markRead(id: string, read = true): void {
    let changed = false;
    storeItems = storeItems.map((item) => {
      if (item.id === id && Boolean(item.read) !== read) {
        changed = true;
        return { ...item, read };
      }
      return item;
    });
    if (changed) notifyStoreListeners();
  },

  markAllRead(): void {
    let changed = false;
    storeItems = storeItems.map((item) => {
      if (!item.read) {
        changed = true;
        return { ...item, read: true };
      }
      return item;
    });
    if (changed) notifyStoreListeners();
  },

  dismiss(id: string): void {
    const next = storeItems.filter((item) => item.id !== id);
    if (next.length !== storeItems.length) {
      storeItems = next;
      notifyStoreListeners();
    }
  },

  clear(): void {
    if (storeItems.length > 0) {
      storeItems = [];
      notifyStoreListeners();
    }
  },

  getItems(): BeNotificationItem[] {
    return [...storeItems];
  },

  getUnreadCount(): number {
    return storeItems.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
  },

  subscribe(listener: StoreListener): () => void {
    storeListeners.add(listener);
    listener([...storeItems]);
    return () => {
      storeListeners.delete(listener);
    };
  },
};

/**
 * `<be-notification-center>` provides a persistent notification inbox rendered
 * as either a slide-over `<be-drawer>` (`mode="drawer"`, default) or an anchored
 * `<be-popover>` dropdown (`mode="popover"`).
 *
 * Leave `items` unset to automatically bind to the shared `notifications` store,
 * or pass an `items` array for controlled React / Flux / Redux state management.
 *
 * @slot trigger - Optional custom trigger button.
 *
 * @fires {CustomEvent<BeOpenChangeDetail>} be-open-change - Cancelable event emitted when open state changes (`{ open }`).
 * @fires {CustomEvent<BeNotificationReadDetail>} be-notification-read - Cancelable event emitted when an item's read state toggles (`{ id, read, item }`).
 * @fires {CustomEvent<BeNotificationItemDetail>} be-notification-dismiss - Cancelable event emitted when an item is dismissed (`{ id, item }`).
 * @fires {CustomEvent<BeNotificationItemDetail>} be-notification-action - Cancelable event emitted when an item's action button is clicked (`{ id, item }`).
 * @fires {CustomEvent<BeNotificationBulkDetail>} be-mark-all-read - Cancelable event emitted when "Mark all read" is clicked (`{ count }`).
 * @fires {CustomEvent<BeNotificationBulkDetail>} be-clear-all - Cancelable event emitted when "Clear all" is clicked (`{ count }`).
 *
 * @csspart trigger - Default bell trigger button.
 * @csspart panel - Notification inbox container inside the drawer or popover.
 * @csspart list - Scrollable notification items list.
 * @csspart item - Individual notification card.
 * @cssprop --be-notification-popover-width - Width of the notification inbox when `mode="popover"` (default `min(24rem, 92vw)`).
 */
export class BeNotificationCenter extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('.trigger-btn', 'sm', { borderColor: 'var(--be-border-strong)' }),
    cutCornerFallback('.filter-btn, .text-btn', 'sm', {
      borderColor: 'var(--_cut-border, transparent)',
    }),
    cutCornerFallback('.item', 'md', { borderColor: 'var(--_cut-border, var(--be-border-subtle))' }),
    cutCornerFallback('.action-btn', 'sm', { borderColor: 'var(--be-border-strong)' }),
    cutCornerFallback('.icon-btn', 'sm'),
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
      }

      .trigger-wrap {
        position: relative;
        display: inline-flex;
      }

      .trigger-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-2, 0.5rem);
        min-width: var(--be-control-height-md, 2.25rem);
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        cursor: pointer;
        transition: background-color 120ms ease, border-color 120ms ease;
      }

      .trigger-btn:hover {
        background: var(--be-surface-hover);
      }

      .trigger-badge {
        position: absolute;
        top: -0.375rem;
        right: -0.375rem;
        pointer-events: none;
      }

      .popover-shell {
        width: var(--be-notification-popover-width, min(23rem, calc(100vw - 2rem)));
        max-height: min(30rem, 70dvh);
        display: flex;
        flex-direction: column;
      }

      .popover-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding-bottom: var(--be-space-3, 0.75rem);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .popover-title {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        margin: 0;
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 600;
      }

      .drawer-title {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        font-size: var(--be-text-md, 1rem);
        font-weight: 600;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) 0 var(--be-space-3, 0.75rem);
        border-bottom: 1px solid var(--be-border-subtle);
      }

      .filter-group {
        display: inline-flex;
        gap: var(--be-space-1, 0.25rem);
      }

      .filter-btn,
      .text-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-1, 0.25rem);
        min-height: 1.75rem;
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid transparent;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: transparent;
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      .filter-btn:hover,
      .text-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .filter-btn[aria-pressed='true'] {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        border-color: var(--be-border-subtle);
        --_cut-border: var(--be-border-subtle);
      }

      .bulk-actions {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
        padding-top: var(--be-space-3, 0.75rem);
        overflow-y: auto;
        flex: 1;
      }

      .item {
        display: flex;
        align-items: flex-start;
        gap: var(--be-space-3, 0.75rem);
        padding: var(--be-space-3, 0.75rem);
        border: 1px solid var(--be-border-subtle);
        border-left-width: 3px;
        border-radius: var(--be-radius-md, 0.5rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
      }

      .item[data-unread='true'] {
        background: var(--be-surface-raised);
        border-color: var(--be-border-strong);
        --_cut-border: var(--be-border-strong);
      }

      .item[data-tone='info'] {
        border-left-color: var(--be-status-info);
      }
      .item[data-tone='success'] {
        border-left-color: var(--be-status-success);
      }
      .item[data-tone='warning'] {
        border-left-color: var(--be-status-warn);
      }
      .item[data-tone='danger'] {
        border-left-color: var(--be-status-danger);
      }

      .item-icon {
        display: inline-flex;
        margin-top: 0.125rem;
        flex-shrink: 0;
      }

      .item[data-tone='info'] .item-icon {
        color: var(--be-status-info);
      }
      .item[data-tone='success'] .item-icon {
        color: var(--be-status-success);
      }
      .item[data-tone='warning'] .item-icon {
        color: var(--be-status-warn);
      }
      .item[data-tone='danger'] .item-icon {
        color: var(--be-status-danger);
      }

      .item-body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: var(--be-space-1, 0.25rem);
      }

      .item-head {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }

      .unread-dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        background: var(--be-accent-primary);
        flex-shrink: 0;
      }

      .item-title {
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 600;
        line-height: var(--be-leading-tight, 1.25);
        word-break: break-word;
      }

      .item-message {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-secondary);
        line-height: var(--be-leading-normal, 1.5);
        word-break: break-word;
      }

      .item-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
        font-variant-numeric: tabular-nums;
      }

      .item-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        margin-top: var(--be-space-1, 0.25rem);
      }

      .action-btn {
        display: inline-flex;
        align-items: center;
        min-height: 1.75rem;
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      .action-btn:hover {
        background: var(--be-surface-hover);
      }

      .item-controls {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--be-space-1, 0.25rem);
        flex-shrink: 0;
      }

      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.75rem;
        min-height: 1.75rem;
        padding: 0;
        border: 1px solid transparent;
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
      }

      .icon-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .empty-wrap {
        padding: var(--be-space-4, 1rem) 0;
      }
    `,
  ];

  private unsubscribeStore?: () => void;

  @state()
  private storeSnapshot: BeNotificationItem[] = [];

  /** Presentation container: `'drawer'` (slide-over panel) or `'popover'` (anchored dropdown). */
  @property({ type: String, reflect: true })
  mode: BeNotificationMode = 'drawer';

  /** Drawer side when `mode="drawer"`. */
  @property({ type: String, reflect: true })
  placement: BeDrawerPlacement = 'right';

  /** Popover placement when `mode="popover"`. */
  @property({ type: String, attribute: 'popover-placement' })
  popoverPlacement: BePlacement = 'bottom-end';

  /** Panel heading text. */
  @property({ type: String })
  heading = 'Notifications';

  /** Accessible label for the bell trigger button. */
  @property({ type: String })
  label = 'Notifications';

  /** Empty state heading when no notifications exist. */
  @property({ type: String, attribute: 'empty-heading' })
  emptyHeading = 'All caught up';

  /** Empty state description when no notifications exist. */
  @property({ type: String, attribute: 'empty-description' })
  emptyDescription = 'New alerts and activity updates will appear here.';

  /** Open state of the drawer or popover. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Active filter tab (`'all'` or `'unread'`). */
  @property({ type: String, reflect: true })
  filter: BeNotificationFilter = 'all';

  /**
   * Controlled notification items array. Leave `null` (default) to bind
   * automatically to the shared `notifications` store.
   */
  @property({ attribute: false })
  items: BeNotificationItem[] | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.unsubscribeStore = notifications.subscribe((snapshot) => {
      this.storeSnapshot = snapshot;
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unsubscribeStore?.();
    this.unsubscribeStore = undefined;
  }

  private get effectiveItems(): BeNotificationItem[] {
    return this.items ?? this.storeSnapshot;
  }

  private get unreadCount(): number {
    return this.effectiveItems.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
  }

  private get visibleItems(): BeNotificationItem[] {
    const list = this.effectiveItems;
    return this.filter === 'unread' ? list.filter((item) => !item.read) : list;
  }

  private setOpenState(next: boolean): void {
    if (this.open === next) return;
    const allowed = emitCancelableEvent<BeOpenChangeDetail>(this, 'be-open-change', {
      open: next,
    });
    if (allowed) {
      this.open = next;
    }
  }

  show(): void {
    this.setOpenState(true);
  }

  hide(): void {
    this.setOpenState(false);
  }

  toggle(): void {
    this.setOpenState(!this.open);
  }

  private handleDrawerRequestClose = (event: CustomEvent): void => {
    event.stopPropagation();
    const allowed = emitCancelableEvent<BeOpenChangeDetail>(this, 'be-open-change', {
      open: false,
    });
    if (!allowed) {
      event.preventDefault();
    }
  };

  private handleDrawerClose = (): void => {
    this.open = false;
  };

  private handlePopoverOpenChange = (event: CustomEvent<BeOpenChangeDetail>): void => {
    event.stopPropagation();
    const next = event.detail.open;
    const allowed = emitCancelableEvent<BeOpenChangeDetail>(this, 'be-open-change', {
      open: next,
    });
    if (allowed) {
      this.open = next;
    } else {
      event.preventDefault();
    }
  };

  private handleToggleRead(item: BeNotificationItem): void {
    const nextRead = !item.read;
    const allowed = emitCancelableEvent<BeNotificationReadDetail>(
      this,
      'be-notification-read',
      { id: item.id, read: nextRead, item },
    );
    if (allowed && this.items === null) {
      notifications.markRead(item.id, nextRead);
    }
  }

  private handleDismiss(item: BeNotificationItem): void {
    const allowed = emitCancelableEvent<BeNotificationItemDetail>(
      this,
      'be-notification-dismiss',
      { id: item.id, item },
    );
    if (allowed && this.items === null) {
      notifications.dismiss(item.id);
    }
  }

  private handleAction(item: BeNotificationItem): void {
    const allowed = emitCancelableEvent<BeNotificationItemDetail>(
      this,
      'be-notification-action',
      { id: item.id, item },
    );
    if (allowed && this.items === null && !item.read) {
      notifications.markRead(item.id, true);
    }
  }

  private handleMarkAllRead = (): void => {
    const count = this.unreadCount;
    if (count === 0) return;
    const allowed = emitCancelableEvent<BeNotificationBulkDetail>(this, 'be-mark-all-read', {
      count,
    });
    if (allowed && this.items === null) {
      notifications.markAllRead();
    }
  };

  private handleClearAll = (): void => {
    const count = this.effectiveItems.length;
    if (count === 0) return;
    const allowed = emitCancelableEvent<BeNotificationBulkDetail>(this, 'be-clear-all', {
      count,
    });
    if (allowed && this.items === null) {
      notifications.clear();
    }
  };

  private renderTrigger(forPopover: boolean) {
    const unread = this.unreadCount;
    const badgeText = unread > 99 ? '99+' : String(unread);
    const ariaLabel = unread > 0 ? `${this.label}, ${unread} unread` : this.label;

    return html`
      <slot name="trigger" slot=${forPopover ? 'trigger' : nothing} @click=${forPopover ? nothing : () => this.toggle()}>
        <span class="trigger-wrap">
          <button
            part="trigger"
            class="trigger-btn"
            type="button"
            aria-haspopup="dialog"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-label=${ariaLabel}
          >
            ${unsafeSVG(getChromeIconSvgString('bell', 16))}
          </button>
          ${unread > 0
            ? html`<be-badge class="trigger-badge" tone="danger" size="sm">${badgeText}</be-badge>`
            : nothing}
        </span>
      </slot>
    `;
  }

  private renderInboxBody() {
    const allCount = this.effectiveItems.length;
    const unread = this.unreadCount;
    const visible = this.visibleItems;

    return html`
      <div class="toolbar">
        <div class="filter-group" role="group" aria-label="Filter notifications">
          <button
            type="button"
            class="filter-btn"
            aria-pressed=${this.filter === 'all' ? 'true' : 'false'}
            @click=${() => {
              this.filter = 'all';
            }}
          >
            All (${allCount})
          </button>
          <button
            type="button"
            class="filter-btn"
            aria-pressed=${this.filter === 'unread' ? 'true' : 'false'}
            @click=${() => {
              this.filter = 'unread';
            }}
          >
            Unread (${unread})
          </button>
        </div>

        <div class="bulk-actions">
          ${unread > 0
            ? html`
                <button type="button" class="text-btn" @click=${this.handleMarkAllRead}>
                  Mark all read
                </button>
              `
            : nothing}
          ${allCount > 0
            ? html`
                <button type="button" class="text-btn" @click=${this.handleClearAll}>
                  Clear
                </button>
              `
            : nothing}
        </div>
      </div>

      ${visible.length === 0
        ? html`
            <div class="empty-wrap">
              <be-empty-state
                heading=${this.filter === 'unread' && allCount > 0
                  ? 'No unread notifications'
                  : this.emptyHeading}
                description=${this.filter === 'unread' && allCount > 0
                  ? 'Switch to All to review previously read notifications.'
                  : this.emptyDescription}
              >
                <span slot="icon" aria-hidden="true">
                  ${unsafeSVG(getChromeIconSvgString('bell', 20))}
                </span>
              </be-empty-state>
            </div>
          `
        : html`
            <div part="list" class="list" role="list" aria-label=${this.heading}>
              ${visible.map((item) => {
                const tone: BeNotificationTone = item.tone ?? 'info';
                const unreadItem = !item.read;
                return html`
                  <article
                    part="item"
                    class="item"
                    role="listitem"
                    data-tone=${tone}
                    data-unread=${unreadItem ? 'true' : 'false'}
                  >
                    <span class="item-icon" aria-hidden="true">
                      ${unsafeSVG(getChromeIconSvgString(TONE_ICONS[tone], 16))}
                    </span>

                    <div class="item-body">
                      <div class="item-head">
                        ${unreadItem
                          ? html`<span class="unread-dot" aria-hidden="true"></span>`
                          : nothing}
                        <span class="item-title">${item.title}</span>
                      </div>

                      ${item.message ? html`<div class="item-message">${item.message}</div>` : nothing}

                      ${item.source || item.timestamp
                        ? html`
                            <div class="item-meta">
                              ${item.source ? html`<span>${item.source}</span>` : nothing}
                              ${item.source && item.timestamp ? html`<span aria-hidden="true">·</span>` : nothing}
                              ${item.timestamp ? html`<span>${item.timestamp}</span>` : nothing}
                            </div>
                          `
                        : nothing}

                      ${item.actionLabel
                        ? html`
                            <div class="item-footer">
                              <button
                                type="button"
                                class="action-btn"
                                @click=${() => this.handleAction(item)}
                              >
                                ${item.actionLabel}
                              </button>
                            </div>
                          `
                        : nothing}
                    </div>

                    <div class="item-controls">
                      <button
                        type="button"
                        class="icon-btn"
                        aria-label=${unreadItem ? `Mark "${item.title}" as read` : `Mark "${item.title}" as unread`}
                        title=${unreadItem ? 'Mark as read' : 'Mark as unread'}
                        @click=${() => this.handleToggleRead(item)}
                      >
                        ${unsafeSVG(getChromeIconSvgString('check', 14))}
                      </button>
                      <button
                        type="button"
                        class="icon-btn"
                        aria-label=${`Dismiss "${item.title}"`}
                        title="Dismiss"
                        @click=${() => this.handleDismiss(item)}
                      >
                        ${unsafeSVG(getChromeIconSvgString('x', 14))}
                      </button>
                    </div>
                  </article>
                `;
              })}
            </div>
          `}
    `;
  }

  override render() {
    const unread = this.unreadCount;

    if (this.mode === 'popover') {
      return html`
        <be-popover
          .open=${this.open}
          placement=${this.popoverPlacement}
          @be-open-change=${this.handlePopoverOpenChange}
        >
          ${this.renderTrigger(true)}
          <div part="panel" class="popover-shell">
            <div class="popover-head">
              <h3 class="popover-title">
                <span>${this.heading}</span>
                ${unread > 0
                  ? html`<be-badge tone="accent" size="sm">${unread} unread</be-badge>`
                  : nothing}
              </h3>
            </div>
            ${this.renderInboxBody()}
          </div>
        </be-popover>
      `;
    }

    return html`
      ${this.renderTrigger(false)}
      <be-drawer
        .open=${this.open}
        placement=${this.placement}
        heading=${this.heading}
        @be-request-close=${this.handleDrawerRequestClose}
        @be-close=${this.handleDrawerClose}
      >
        <span slot="header" class="drawer-title">
          <span>${this.heading}</span>
          ${unread > 0
            ? html`<be-badge tone="accent" size="sm">${unread} unread</be-badge>`
            : nothing}
        </span>
        <div part="panel">${this.renderInboxBody()}</div>
      </be-drawer>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-notification-center': BeNotificationCenter;
  }
}
