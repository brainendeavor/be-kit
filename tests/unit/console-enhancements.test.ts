import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../src/components/app-shell/index.js';
import '../../src/components/data-table/index.js';
import '../../src/components/page-header/index.js';
import '../../src/components/kv-list/index.js';
import type { BeAppShell, BeNavGroup, BeNavGroupToggleDetail } from '../../src/components/app-shell/index.js';
import type { BeDataTable, BeTableColumn } from '../../src/components/data-table/index.js';
import type { BePageHeader } from '../../src/components/page-header/index.js';
import type { BeKvCopyDetail, BeKvItem, BeKvList } from '../../src/components/kv-list/index.js';

afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-density');
});

describe('<be-nav-group> collapsible accordion & heading-end slot', () => {
  it('renders static heading by default and button trigger when collapsible', async () => {
    const group = document.createElement('be-nav-group') as BeNavGroup;
    group.heading = 'Telemetry';
    document.body.appendChild(group);
    await group.updateComplete;

    expect(group.open).toBe(true);
    expect(group.shadowRoot?.querySelector('[part="heading"]')).toBeTruthy();
    expect(group.shadowRoot?.querySelector('[part="items"]')).toBeTruthy();
    expect(group.shadowRoot?.querySelector('[part="trigger"]')).toBeNull();
    expect(group.shadowRoot?.querySelector('slot[name="heading-end"]')).toBeTruthy();

    group.collapsible = true;
    await group.updateComplete;

    const trigger = group.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    expect(trigger).toBeTruthy();
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');

    const events: BeNavGroupToggleDetail[] = [];
    group.addEventListener('be-toggle', (e) => {
      events.push((e as CustomEvent<BeNavGroupToggleDetail>).detail);
    });

    trigger?.click();
    await group.updateComplete;

    expect(events).toEqual([{ open: false }]);
    expect(group.open).toBe(false);
    expect(group.hasAttribute('open')).toBe(false);
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('supports controlled state via preventDefault() on be-toggle', async () => {
    const group = document.createElement('be-nav-group') as BeNavGroup;
    group.heading = 'System';
    group.collapsible = true;
    document.body.appendChild(group);
    await group.updateComplete;

    group.addEventListener(
      'be-toggle',
      (e) => {
        e.preventDefault();
      },
      { once: true },
    );

    const trigger = group.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    trigger?.click();
    await group.updateComplete;

    expect(group.open).toBe(true);
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('<be-app-shell> main-fill mode', () => {
  it('reflects main-fill attribute and exposes main part', async () => {
    const shell = document.createElement('be-app-shell') as BeAppShell;
    shell.mainFill = true;
    document.body.appendChild(shell);
    await shell.updateComplete;

    expect(shell.hasAttribute('main-fill')).toBe(true);
    expect(shell.shadowRoot?.querySelector('[part="main"]')).toBeTruthy();
  });
});

describe('<be-data-table> fill, grow columns, active row, parts, and compact density', () => {
  interface Row {
    id: string;
    query: string;
    ms: number;
  }

  const cols: BeTableColumn<Row>[] = [
    { id: 'id', header: 'ID', accessorKey: 'id', width: 100 },
    { id: 'query', header: 'Query', accessorKey: 'query', width: 200, minWidth: 140, grow: 1 },
    { id: 'ms', header: 'Duration', accessorKey: 'ms', width: 90, numeric: true },
  ];

  const rows: Row[] = [
    { id: 'r1', query: 'SELECT * FROM spans', ms: 12.4 },
    { id: 'r2', query: 'SELECT count(*) FROM logs', ms: 4.1 },
  ];

  it('reflects fill attribute, applies flex grow styles, exposes CSS parts, and sets aria-current on active row', async () => {
    const origClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get: () => 400,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 800,
    });
    try {
      const table = document.createElement('be-data-table') as unknown as BeDataTable<Row>;
      table.fill = true;
      table.columns = cols;
      table.data = rows;
      table.activeRowId = 'r2';
      document.body.appendChild(table);
      await table.updateComplete;
      table.requestUpdate();
      await table.updateComplete;

      expect(table.hasAttribute('fill')).toBe(true);
      expect(table.shadowRoot?.querySelector('[part="toolbar"]')).toBeTruthy();
      expect(table.shadowRoot?.querySelector('[part="viewport"]')).toBeTruthy();
      expect(table.shadowRoot?.querySelector('[part="header"]')).toBeTruthy();

      const headers = table.shadowRoot?.querySelectorAll<HTMLElement>('[role="columnheader"]');
      expect(headers?.[1]?.getAttribute('style')).toContain('flex:1 0 200px');
      expect(headers?.[1]?.getAttribute('style')).toContain('min-width:140px');
      expect(headers?.[0]?.getAttribute('style')).toContain('width:100px');

      const bodyRows = table.shadowRoot?.querySelectorAll<HTMLElement>('[part="row"]');
      expect(bodyRows?.length).toBeGreaterThan(0);
      const activeRow = Array.from(bodyRows ?? []).find(
        (r) => r.getAttribute('data-active') === 'true',
      );
      expect(activeRow).toBeTruthy();
      expect(activeRow?.getAttribute('aria-current')).toBe('true');
      expect(activeRow?.getAttribute('data-selected')).toBe('false');
    } finally {
      if (origClientHeight) {
        Object.defineProperty(HTMLElement.prototype, 'clientHeight', origClientHeight);
      }
      if (origClientWidth) {
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
      }
    }
  });

  it('syncs virtualizer total height with compact density (32px vs 40px)', async () => {
    const table = document.createElement('be-data-table') as unknown as BeDataTable<Row>;
    table.columns = cols;
    table.data = Array.from({ length: 10 }, (_, i) => ({
      id: `r${i}`,
      query: `SELECT ${i}`,
      ms: i,
    }));
    document.body.appendChild(table);
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    const tbody = table.shadowRoot?.querySelector<HTMLElement>('.tbody');
    expect(tbody?.getAttribute('style')).toContain('height:400px');

    document.documentElement.setAttribute('data-density', 'compact');
    // Allow MutationObserver microtask + Lit update
    await new Promise((r) => setTimeout(r, 10));
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    expect(tbody?.getAttribute('style')).toContain('height:320px');
  });
});

describe('<be-page-header>', () => {
  it('renders heading, subtitle, bordered attribute, and prefix/actions slots', async () => {
    const header = document.createElement('be-page-header') as BePageHeader;
    header.heading = 'Traces';
    header.subtitle = 'Distributed request spans';
    header.bordered = true;
    document.body.appendChild(header);
    await header.updateComplete;

    expect(header.hasAttribute('bordered')).toBe(true);
    expect(header.shadowRoot?.querySelector('[part="heading"]')?.textContent?.trim()).toBe('Traces');
    expect(header.shadowRoot?.querySelector('[part="subtitle"]')?.textContent?.trim()).toBe(
      'Distributed request spans',
    );
    expect(header.shadowRoot?.querySelector('slot[name="prefix"]')).toBeTruthy();
    expect(header.shadowRoot?.querySelector('slot[name="actions"]')).toBeTruthy();
  });
});

describe('<be-kv-list> and <be-kv-item>', () => {
  it('renders list/listitem semantics, mono/copyable states, and emits be-copy', async () => {
    const list = document.createElement('be-kv-list') as BeKvList;
    list.layout = 'stacked';
    const item = document.createElement('be-kv-item') as BeKvItem;
    item.label = 'Trace ID';
    item.value = 'tr_12345';
    item.mono = true;
    item.copyable = true;
    list.appendChild(item);
    document.body.appendChild(list);
    await list.updateComplete;
    await item.updateComplete;

    expect(list.getAttribute('layout')).toBe('stacked');
    expect(list.shadowRoot?.querySelector('[part="list"]')?.getAttribute('role')).toBe('list');
    expect(item.shadowRoot?.querySelector('[part="item"]')?.getAttribute('role')).toBe('listitem');
    expect(item.shadowRoot?.querySelector('[part="label"]')?.textContent?.trim()).toBe('Trace ID');
    expect(item.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim()).toBe('tr_12345');

    const origExecCommand = Object.getOwnPropertyDescriptor(document, 'execCommand');
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: vi.fn().mockReturnValue(true),
    });

    try {
      const copied: BeKvCopyDetail[] = [];
      item.addEventListener('be-copy', (e) => {
        copied.push((e as CustomEvent<BeKvCopyDetail>).detail);
      });

      const copyBtn = item.shadowRoot?.querySelector<HTMLButtonElement>('[part="copy-button"]');
      expect(copyBtn).toBeTruthy();
      copyBtn?.click();
      await new Promise((r) => setTimeout(r, 10));
      await item.updateComplete;

      expect(copied).toEqual([{ label: 'Trace ID', value: 'tr_12345' }]);
      expect(copyBtn?.getAttribute('data-copied')).toBe('true');
    } finally {
      if (origExecCommand) {
        Object.defineProperty(document, 'execCommand', origExecCommand);
      } else {
        Reflect.deleteProperty(document, 'execCommand');
      }
    }
  });
});
