import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../src/components/code-block/index.js';
import '../../src/components/json-viewer/index.js';
import '../../src/components/data-table/index.js';
import type { BeCodeBlock } from '../../src/components/code-block/index.js';
import type { BeDataTable, BeTableColumn } from '../../src/components/data-table/index.js';
import type {
  BeJsonCopyDetail,
  BeJsonQueryChangeDetail,
  BeJsonViewer,
} from '../../src/components/json-viewer/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-code-block> built-in JSON pretty-printing & syntax highlighting', () => {
  it('auto-highlights language="json" and pretty-prints when pretty is set', async () => {
    const block = document.createElement('be-code-block') as BeCodeBlock;
    block.language = 'json';
    block.pretty = true;
    block.code = '{"ok":true,"count":42,"msg":"hello","err":null}';
    document.body.appendChild(block);
    await block.updateComplete;

    const pre = block.shadowRoot?.querySelector('pre');
    expect(pre?.textContent).toContain('\n  "ok": true');
    expect(block.shadowRoot?.querySelectorAll('.tok-key').length).toBe(4);
    expect(block.shadowRoot?.querySelector('.tok-boolean')?.textContent).toBe('true');
    expect(block.shadowRoot?.querySelector('.tok-number')?.textContent).toBe('42');
    expect(block.shadowRoot?.querySelector('.tok-string')?.textContent).toBe('"hello"');
    expect(block.shadowRoot?.querySelector('.tok-null')?.textContent).toBe('null');
  });
});

describe('<be-json-viewer>', () => {
  const payload = {
    service: 'spectra-pg',
    spans: [
      { id: 'sp-1', ms: 12 },
      { id: 'sp-2', ms: 85 },
    ],
  };

  it('renders collapsible tree, switches to raw mode, filters via jq-lite, and copies path', async () => {
    const viewer = document.createElement('be-json-viewer') as BeJsonViewer;
    viewer.data = payload;
    document.body.appendChild(viewer);
    await viewer.updateComplete;

    expect(viewer.shadowRoot?.querySelector('[part="mode-switch"]')).toBeTruthy();
    expect(viewer.shadowRoot?.querySelector('[part="tree"]')).toBeTruthy();
    expect(viewer.shadowRoot?.querySelector('[part="tree"] [part="tree-actions"]')).toBeTruthy();
    expect(viewer.shadowRoot?.textContent).toContain('spectra-pg');

    // Filter with jq-lite via query input
    const queryEvents: BeJsonQueryChangeDetail[] = [];
    viewer.addEventListener('be-query-change', (e) =>
      queryEvents.push((e as CustomEvent<BeJsonQueryChangeDetail>).detail),
    );

    const input = viewer.shadowRoot?.querySelector<HTMLInputElement>('[part="query-input"]')!;
    input.value = '.spans[] | select(.ms > 50) | .id';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await viewer.updateComplete;

    expect(queryEvents[0]).toEqual({
      query: '.spans[] | select(.ms > 50) | .id',
      matchCount: 1,
      error: '',
    });
    expect(viewer.shadowRoot?.querySelector('[part="body"]')?.textContent).toContain('"sp-2"');

    // Switch to raw mode
    viewer.mode = 'raw';
    await viewer.updateComplete;
    expect(viewer.shadowRoot?.querySelector('[part="raw"]')).toBeTruthy();

    // Reset query, switch back to tree, and click a path copy button
    viewer.query = '';
    viewer.mode = 'tree';
    await viewer.updateComplete;

    const origExecCommand = Object.getOwnPropertyDescriptor(document, 'execCommand');
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: vi.fn().mockReturnValue(true),
    });

    try {
      const copyEvents: BeJsonCopyDetail[] = [];
      viewer.addEventListener('be-copy', (e) =>
        copyEvents.push((e as CustomEvent<BeJsonCopyDetail>).detail),
      );
      const pathBtn = viewer.shadowRoot?.querySelector<HTMLButtonElement>('.path-btn');
      pathBtn?.click();
      await new Promise((r) => setTimeout(r, 5));
      expect(copyEvents.length).toBe(1);
      expect(copyEvents[0]?.path).toBe('.');
    } finally {
      if (origExecCommand) {
        Object.defineProperty(document, 'execCommand', origExecCommand);
      } else {
        Reflect.deleteProperty(document, 'execCommand');
      }
    }
  });

  it('supports reflected fill attribute and viewport-locked flex layout styles', async () => {
    const viewer = document.createElement('be-json-viewer') as BeJsonViewer;
    viewer.data = payload;
    document.body.appendChild(viewer);
    await viewer.updateComplete;

    expect(viewer.fill).toBe(false);
    expect(viewer.hasAttribute('fill')).toBe(false);

    viewer.fill = true;
    await viewer.updateComplete;
    expect(viewer.hasAttribute('fill')).toBe(true);

    const cssText = (viewer.constructor as typeof BeJsonViewer).styles
      .map((s) => (typeof s === 'string' ? s : s.cssText))
      .join('\n');
    expect(cssText).toContain(':host([fill])');
    expect(cssText).toContain(':host([fill]) .frame');
    expect(cssText).toContain(':host([fill]) .body');
    expect(cssText).toContain('max-height: none');
    expect(cssText).toContain('var(--be-json-max-height, 28rem)');
  });

  it('supports a pluggable async queryEngine', async () => {
    const viewer = document.createElement('be-json-viewer') as BeJsonViewer;
    viewer.data = payload;
    viewer.queryEngine = async (_data, q) => ({ customEngineQuery: q });
    viewer.query = 'custom()';
    document.body.appendChild(viewer);
    await new Promise((r) => setTimeout(r, 10));
    await viewer.updateComplete;

    expect(viewer.shadowRoot?.querySelector('[part="body"]')?.textContent).toContain('custom()');
  });
});

describe('<be-data-table> v1.5 styling primitives & selection polish', () => {
  interface Item {
    id: string;
    status: 'ok' | 'error';
    ms: number;
  }

  const cols: BeTableColumn<Item>[] = [
    { id: 'id', header: 'ID', accessorKey: 'id', width: 100 },
    {
      id: 'ms',
      header: 'Latency',
      accessorKey: 'ms',
      width: 100,
      cellTone: ({ value }) => (Number(value) > 100 ? 'danger' : undefined),
    },
  ];

  const items: Item[] = [
    { id: 'r1', status: 'ok', ms: 10 },
    { id: 'r2', status: 'error', ms: 250 },
    { id: 'r3', status: 'ok', ms: 20 },
  ];

  it('applies striped, gridlines, compact, getRowTone, cellTone, part="cell", and Shift+Click range selection', async () => {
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
      const table = document.createElement('be-data-table') as unknown as BeDataTable<Item>;
      table.selectable = true;
      table.striped = true;
      table.gridlines = 'horizontal';
      table.compact = true;
      table.columns = cols;
      table.data = items;
      table.getRowTone = (row) => (row.status === 'error' ? 'danger' : undefined);
      document.body.appendChild(table);
      await table.updateComplete;
      table.requestUpdate();
      await table.updateComplete;

      expect(table.hasAttribute('striped')).toBe(true);
      expect(table.getAttribute('gridlines')).toBe('horizontal');
      expect(table.hasAttribute('compact')).toBe(true);

      // Compact height: 3 rows * 32px = 96px
      expect(table.shadowRoot?.querySelector('.tbody')?.getAttribute('style')).toContain(
        'height:96px',
      );

      const rows = table.shadowRoot?.querySelectorAll<HTMLElement>('[part="row"]')!;
      expect(rows[0]?.getAttribute('data-odd')).toBe('false');
      expect(rows[1]?.getAttribute('data-odd')).toBe('true');
      expect(rows[1]?.getAttribute('data-tone')).toBe('danger');

      const dangerCell = rows[1]?.querySelector<HTMLElement>('[part="cell"][data-tone="danger"]');
      expect(dangerCell).toBeTruthy();

      // Toolbar extension slots exist
      expect(table.shadowRoot?.querySelector('slot[name="toolbar-start"]')).toBeTruthy();
      expect(table.shadowRoot?.querySelector('slot[name="toolbar-end"]')).toBeTruthy();

      // Click first checkbox -> header select-all becomes indeterminate
      const rowCheckboxes = table.shadowRoot?.querySelectorAll<HTMLInputElement>(
        '.body-row input[type="checkbox"]',
      )!;
      const selectAll = table.shadowRoot?.querySelector<HTMLInputElement>(
        '.thead input[type="checkbox"]',
      )!;

      rowCheckboxes[0]!.click();
      await table.updateComplete;
      expect(selectAll.indeterminate).toBe(true);

      // Shift+Click third checkbox -> selects r1, r2, r3 range
      rowCheckboxes[2]!.dispatchEvent(
        new MouseEvent('click', { bubbles: true, shiftKey: true }),
      );
      await table.updateComplete;
      expect(selectAll.checked).toBe(true);
      expect(selectAll.indeterminate).toBe(false);
    } finally {
      if (origClientHeight) {
        Object.defineProperty(HTMLElement.prototype, 'clientHeight', origClientHeight);
      }
      if (origClientWidth) {
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
      }
    }
  });
});
