import { LitElement, css, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { createUniqueId } from '../../internal/aria.js';
import { defineElement } from '../../internal/define.js';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { cutCornerFallback } from '../../styles/cut-corners.js';
import { beBaseStyles } from '../../styles/reset.js';
import { BeKbd } from '../kbd/be-kbd.js';

export interface BeCommandItem {
  id: string;
  label: string;
  group?: string;
  shortcut?: string[];
  keywords?: string[];
  disabled?: boolean;
}

export interface BeCommandSelectDetail {
  command: BeCommandItem;
}

/** Simple subsequence fuzzy matcher (case-insensitive). */
export function fuzzyMatchCommand(query: string, item: BeCommandItem): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${item.label} ${item.group ?? ''} ${(item.keywords ?? []).join(' ')}`.toLowerCase();
  if (haystack.includes(q)) return true;

  let qi = 0;
  for (let i = 0; i < haystack.length && qi < q.length; i += 1) {
    if (haystack[i] === q[qi]) qi += 1;
  }
  return qi === q.length;
}

/**
 * `<be-command-palette>` is a native `<dialog>`-based `Cmd+K` / `Ctrl+K`
 * quick-switcher with grouped commands, fuzzy filtering, keyboard navigation,
 * and `<be-kbd>` shortcut hints.
 *
 * @fires {CustomEvent<BeCommandSelectDetail>} be-command-select - Emitted when a command is chosen (`{ command }`).
 * @fires {CustomEvent<{ open: boolean }>} be-open-change - Cancelable event emitted when open state changes (`{ open }`).
 */
export class BeCommandPalette extends LitElement {
  static override styles = [
    beBaseStyles,
    cutCornerFallback('dialog', 'lg', {
      borderColor: 'var(--be-border-strong)',
      mode: 'overlay',
      setPositionRelative: false,
    }),
    cutCornerFallback('.item', 'sm'),
    css`
      dialog {
        width: min(36rem, calc(100vw - 2rem));
        margin: 12vh auto auto;
        padding: 0;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-lg, 0.75rem);
        corner-shape: var(--be-corner-shape, round);
        background: var(--be-surface-raised);
        color: var(--be-text-primary);
        box-shadow: var(--be-shadow-lg);
        overflow: hidden;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: oklch(10% 0.01 255 / 0.55);
        backdrop-filter: blur(2px);
      }

      .search-bar {
        display: flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border-bottom: 1px solid var(--be-border-subtle);
        color: var(--be-text-muted);
      }

      .search-bar input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        outline: none;
      }

      .results {
        max-height: 22rem;
        overflow-y: auto;
        padding: var(--be-space-2, 0.5rem);
      }

      .group-title {
        padding: var(--be-space-1, 0.25rem) var(--be-space-2, 0.5rem);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--be-text-muted);
      }

      .item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        min-height: var(--be-control-height-md, 2.25rem);
        padding: 0 var(--be-space-3, 0.75rem);
        border-radius: var(--be-radius-sm, 0.25rem);
        corner-shape: var(--be-corner-shape, round);
        font-size: var(--be-text-sm, 0.875rem);
        cursor: pointer;
        user-select: none;
      }

      .item[data-active='true'],
      .item:hover:not([aria-disabled='true']) {
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
      }

      .item[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .shortcuts {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
      }

      .empty {
        padding: var(--be-space-6, 1.5rem);
        text-align: center;
        font-size: var(--be-text-sm, 0.875rem);
        color: var(--be-text-muted);
      }
    `,
  ];

  private readonly listboxId = createUniqueId('be-cmd-list');
  private previouslyFocused: HTMLElement | null = null;

  @query('dialog')
  private dialogEl?: HTMLDialogElement;

  @query('input')
  private inputEl?: HTMLInputElement;

  @property({ type: Boolean, reflect: true })
  open = false;

  @property({ attribute: false })
  commands: BeCommandItem[] = [];

  @property({ type: String })
  placeholder = 'Type a command or search...';

  /** Automatically binds global Cmd+K / Ctrl+K shortcut. */
  @property({ type: Boolean })
  hotkey = true;

  @state()
  private queryText = '';

  @state()
  private activeIndex = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    defineElement('be-kbd', BeKbd);
    window.addEventListener('keydown', this.handleGlobalKeyDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this.handleGlobalKeyDown);
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open')) {
      this.syncDialog();
    }
  }

  private syncDialog(): void {
    const dialog = this.dialogEl;
    if (!dialog) return;

    if (this.open) {
      if (!dialog.open) {
        this.previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        this.queryText = '';
        this.activeIndex = 0;
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
        queueMicrotask(() => this.inputEl?.focus());
      }
    } else if (dialog.open) {
      dialog.close();
      this.previouslyFocused?.focus();
      this.previouslyFocused = null;
    }
  }

  private setOpen(next: boolean): void {
    if (next === this.open) return;
    const allowed = emitCancelableEvent(this, 'be-open-change', { open: next });
    if (allowed) {
      this.open = next;
    }
  }

  private getFiltered(): BeCommandItem[] {
    return this.commands.filter((c) => fuzzyMatchCommand(this.queryText, c));
  }

  private executeCommand(cmd: BeCommandItem): void {
    if (cmd.disabled) return;
    emitEvent<BeCommandSelectDetail>(this, 'be-command-select', { command: cmd });
    this.setOpen(false);
  }

  private readonly handleGlobalKeyDown = (event: KeyboardEvent): void => {
    if (!this.hotkey) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.setOpen(!this.open);
    }
  };

  private handleInputKeyDown(event: KeyboardEvent): void {
    const items = this.getFiltered();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (items.length > 0) this.activeIndex = (this.activeIndex + 1) % items.length;
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (items.length > 0) this.activeIndex = (this.activeIndex - 1 + items.length) % items.length;
        break;
      case 'Enter':
        event.preventDefault();
        if (items[this.activeIndex]) this.executeCommand(items[this.activeIndex]!);
        break;
      case 'Escape':
        event.preventDefault();
        this.setOpen(false);
        break;
      default:
        break;
    }
  }

  override render() {
    const filtered = this.getFiltered();
    const groups = new Map<string, Array<{ item: BeCommandItem; flatIndex: number }>>();
    filtered.forEach((item, idx) => {
      const g = item.group ?? 'Commands';
      const arr = groups.get(g) ?? [];
      arr.push({ item, flatIndex: idx });
      groups.set(g, arr);
    });

    const activeOptId =
      filtered[this.activeIndex] ? `${this.listboxId}-opt-${this.activeIndex}` : undefined;

    return html`
      <dialog
        part="dialog"
        aria-label="Command palette"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.setOpen(false);
        }}
        @click=${(e: MouseEvent) => {
          if (e.target === this.dialogEl) this.setOpen(false);
        }}
      >
        <div class="search-bar">
          ${unsafeSVG(getChromeIconSvgString('search', 16))}
          <input
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls=${this.listboxId}
            aria-activedescendant=${ifDefined(activeOptId)}
            aria-label="Search commands"
            placeholder=${this.placeholder}
            .value=${this.queryText}
            @input=${(e: Event) => {
              this.queryText = (e.target as HTMLInputElement).value;
              this.activeIndex = 0;
              announce(`${this.getFiltered().length} commands available`);
            }}
            @keydown=${this.handleInputKeyDown}
          />
          <be-kbd>Esc</be-kbd>
        </div>

        <div id=${this.listboxId} class="results" role="listbox" aria-label="Matching commands">
          ${filtered.length === 0
            ? html`<div class="empty">No matching commands.</div>`
            : Array.from(groups.entries()).map(
                ([groupName, entries]) => html`
                  <div class="group-title" role="presentation">${groupName}</div>
                  ${entries.map(
                    ({ item, flatIndex }) => html`
                      <div
                        id="${this.listboxId}-opt-${flatIndex}"
                        class="item"
                        role="option"
                        aria-selected=${flatIndex === this.activeIndex ? 'true' : 'false'}
                        aria-disabled=${item.disabled ? 'true' : 'false'}
                        data-active=${flatIndex === this.activeIndex ? 'true' : 'false'}
                        @click=${() => this.executeCommand(item)}
                      >
                        <span>${item.label}</span>
                        ${item.shortcut?.length
                          ? html`
                              <span class="shortcuts">
                                ${item.shortcut.map((k) => html`<be-kbd>${k}</be-kbd>`)}
                              </span>
                            `
                          : nothing}
                      </div>
                    `,
                  )}
                `,
              )}
        </div>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-command-palette': BeCommandPalette;
  }
}
