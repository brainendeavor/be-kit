import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/tabs/index.js';
import type { BeTab, BeTabChangeDetail, BeTabs } from '../../src/components/tabs/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-tabs> trailing actions slot and filter-only mode', () => {
  it('renders slot="actions" inside .tablist and toggles visibility based on slotted content', async () => {
    const tabs = document.createElement('be-tabs') as BeTabs;
    tabs.innerHTML = `
      <be-tab slot="tab" panel="all">All</be-tab>
      <be-tab slot="tab" panel="errors">Errors</be-tab>
    `;
    document.body.appendChild(tabs);
    await tabs.updateComplete;

    const actionsWrap = tabs.shadowRoot?.querySelector<HTMLElement>('[part="actions"]');
    const actionsSlot = tabs.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="actions"]');
    expect(actionsWrap).toBeTruthy();
    expect(actionsSlot).toBeTruthy();
    expect(actionsWrap?.hidden).toBe(true);

    // Add a trailing action control
    const btn = document.createElement('button');
    btn.setAttribute('slot', 'actions');
    btn.textContent = 'Filter App';
    tabs.appendChild(btn);
    actionsSlot?.dispatchEvent(new Event('slotchange'));
    await tabs.updateComplete;

    expect(actionsWrap?.hidden).toBe(false);
    expect(tabs.shadowRoot?.querySelector('[part="tablist"]')?.contains(actionsWrap!)).toBe(true);
    // role="tablist" only wraps tab items, not trailing actions
    const roleTablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
    expect(roleTablist).toBeTruthy();
    expect(roleTablist?.contains(actionsWrap!)).toBe(false);
  });

  it('keeps keyboard roving tabindex strictly on slot="tab" items and ignores slot="actions"', async () => {
    const tabs = document.createElement('be-tabs') as BeTabs;
    tabs.innerHTML = `
      <be-tab slot="tab" panel="logs">Logs</be-tab>
      <be-tab slot="tab" panel="traces">Traces</be-tab>
      <select slot="actions" aria-label="App">
        <option value="api">API</option>
        <option value="web">Web</option>
      </select>
    `;
    document.body.appendChild(tabs);
    await tabs.updateComplete;

    const tabEls = Array.from(tabs.querySelectorAll<BeTab>('be-tab'));
    const selectEl = tabs.querySelector<HTMLSelectElement>('select[slot="actions"]')!;

    const changes: BeTabChangeDetail[] = [];
    tabs.addEventListener('be-tab-change', (e) => {
      changes.push((e as CustomEvent<BeTabChangeDetail>).detail);
    });

    // Initial state in filter-only mode (no <be-tab-panel> children)
    expect(tabs.active).toBe('logs');
    expect(tabEls[0]?.tabIndex).toBe(0);
    expect(tabEls[1]?.tabIndex).toBe(-1);
    expect(tabEls[0]?.hasAttribute('aria-controls')).toBe(false);
    expect(tabEls[1]?.hasAttribute('aria-controls')).toBe(false);
    // Roving tabindex must not touch slot="actions" controls
    expect(selectEl.getAttribute('tabindex')).toBeNull();

    // Keyboard events on slot="actions" must NOT trigger roving tabindex or be-tab-change
    selectEl.focus();
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', ' ']) {
      selectEl.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true }));
    }
    await tabs.updateComplete;
    expect(changes).toHaveLength(0);
    expect(tabs.active).toBe('logs');

    // Keyboard navigation on slot="tab" works cleanly in filter-only mode
    tabEls[0]!.focus();
    tabEls[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }),
    );
    await tabs.updateComplete;

    expect(tabs.active).toBe('traces');
    expect(changes).toEqual([{ active: 'traces', previous: 'logs' }]);
    expect(tabEls[1]?.tabIndex).toBe(0);
    expect(tabEls[0]?.tabIndex).toBe(-1);
  });
});
