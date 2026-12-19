import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { html, svg } from 'lit';
import '../../src/components/data-bar/index.js';
import '../../src/components/data-table/index.js';
import type { BeDataBar } from '../../src/components/data-bar/index.js';
import type {
  BeDataTable,
  BeRowClickDetail,
  BeRowReorderDetail,
  BeSortAppliedDetail,
  BeSortStaleChangeDetail,
  BeTableColumn,
} from '../../src/components/data-table/index.js';

const origClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => 400,
  });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 800,
  });
});

afterEach(() => {
  document.body.innerHTML = '';
  if (origClientHeight) {
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', origClientHeight);
  }
  if (origClientWidth) {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', origClientWidth);
  }
});

interface MetricRow {
  id: string;
  name: string;
  score: number;
  latencyMs: number;
}

describe('<be-data-bar>', () => {
  it('renders inline and fill variants with accessible meter semantics', async () => {
    const bar = document.createElement('be-data-bar') as BeDataBar;
    bar.value = 75;
    bar.max = 150;
    bar.label = '75 ms';
    bar.tone = 'warn';
    document.body.appendChild(bar);
    await bar.updateComplete;

    const meter = bar.shadowRoot?.querySelector('[role="meter"]');
    expect(meter?.getAttribute('aria-valuenow')).toBe('75');
    expect(meter?.getAttribute('aria-valuemax')).toBe('150');
    expect(bar.shadowRoot?.querySelector('[part="bar"]')?.getAttribute('style')).toContain('50.0%');
    expect(bar.shadowRoot?.querySelector('[part="value"]')?.textContent?.trim()).toBe('75 ms');

    bar.variant = 'fill';
    await bar.updateComplete;
    expect(bar.shadowRoot?.querySelector('.fill-bg')).toBeTruthy();
  });
});

describe('<be-data-table> SVG cells, columnStats, deferred sort, pagination & reorder', () => {
  it('supports SVG/data-bar cell rendering and exposes columnStats', async () => {
    const table = document.createElement('be-data-table') as unknown as BeDataTable<MetricRow>;
    const observedMax: number[] = [];
    const columns: BeTableColumn<MetricRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      {
        id: 'latencyMs',
        header: 'Latency',
        accessorKey: 'latencyMs',
        numeric: true,
        cell: (ctx) => {
          if (ctx.columnStats) observedMax.push(ctx.columnStats.max);
          return html`
            <be-data-bar
              .value=${Number(ctx.value)}
              .max=${ctx.columnStats?.max ?? 100}
              label="${ctx.value} ms"
            ></be-data-bar>
          `;
        },
      },
      {
        id: 'dot',
        header: 'SVG',
        accessorKey: 'score',
        cell: () => svg`<svg width="10" height="10"><circle cx="5" cy="5" r="4" /></svg>`,
      },
    ];
    table.columns = columns;
    table.data = [
      { id: 'r1', name: 'Alpha', score: 10, latencyMs: 40 },
      { id: 'r2', name: 'Beta', score: 20, latencyMs: 200 },
    ];
    document.body.appendChild(table);
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    expect(observedMax.length).toBeGreaterThan(0);
    expect(observedMax[0]).toBe(200);
    expect(table.shadowRoot?.querySelectorAll('be-data-bar').length).toBe(2);
    expect(table.shadowRoot?.querySelectorAll('.td svg circle').length).toBe(2);
  });

  it('defers sort reordering on in-cell data updates until applySort() is triggered', async () => {
    const table = document.createElement('be-data-table') as unknown as BeDataTable<MetricRow>;
    table.deferSortOnUpdate = true;
    table.sorting = [{ id: 'score', desc: true }];
    table.columns = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'score', header: 'Score', accessorKey: 'score', numeric: true },
    ];
    table.data = [
      { id: 'a', name: 'Alpha', score: 10, latencyMs: 50 },
      { id: 'b', name: 'Beta', score: 30, latencyMs: 60 },
      { id: 'c', name: 'Gamma', score: 20, latencyMs: 70 },
    ];

    const staleEvents: BeSortStaleChangeDetail[] = [];
    const appliedEvents: BeSortAppliedDetail[] = [];
    table.addEventListener('be-sort-stale-change', (e) => {
      staleEvents.push((e as CustomEvent<BeSortStaleChangeDetail>).detail);
    });
    table.addEventListener('be-sort-applied', (e) => {
      appliedEvents.push((e as CustomEvent<BeSortAppliedDetail>).detail);
    });

    document.body.appendChild(table);
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    const getRenderedNames = () =>
      Array.from(table.shadowRoot?.querySelectorAll('.body-row') ?? []).map(
        (r) => r.querySelector('.td')?.textContent?.trim() ?? '',
      );

    // Initial order: Beta (30), Gamma (20), Alpha (10)
    expect(getRenderedNames()).toEqual(['Beta', 'Gamma', 'Alpha']);
    expect(table.pendingSortCount).toBe(0);

    // Simulate in-cell edit bumping Alpha from 10 -> 99
    table.data = [
      { id: 'a', name: 'Alpha', score: 99, latencyMs: 50 },
      { id: 'b', name: 'Beta', score: 30, latencyMs: 60 },
      { id: 'c', name: 'Gamma', score: 20, latencyMs: 70 },
    ];
    await table.updateComplete;

    // Row order remains frozen!
    expect(getRenderedNames()).toEqual(['Beta', 'Gamma', 'Alpha']);
    expect(table.pendingSortCount).toBe(1);
    expect(table.pendingSortRowIds).toEqual(['a']);
    expect(staleEvents.at(-1)).toEqual({ count: 1, rowIds: ['a'] });

    // Live cell value shows 99 immediately, and Re-sort pill + header dot appear
    const alphaRow = Array.from(table.shadowRoot?.querySelectorAll('.body-row') ?? [])[2]!;
    expect(alphaRow.getAttribute('data-sort-stale')).toBe('true');
    expect(alphaRow.querySelectorAll('.td')[1]?.textContent?.trim()).toBe('99');
    expect(table.shadowRoot?.querySelector('.sort-stale-dot')).toBeTruthy();

    const resortBtn = table.shadowRoot?.querySelector<HTMLButtonElement>('.sort-stale-btn');
    expect(resortBtn).toBeTruthy();
    resortBtn?.click();
    await table.updateComplete;

    // After applying sort, Alpha moves to top!
    expect(getRenderedNames()).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(table.pendingSortCount).toBe(0);
    expect(appliedEvents.at(-1)?.updatedCount).toBe(1);
  });

  it('ignores clicks on interactive descendants when emitting be-row-click and renders custom headerCell', async () => {
    const table = document.createElement('be-data-table') as unknown as BeDataTable<MetricRow>;
    table.columns = [
      {
        id: 'name',
        header: 'Name',
        accessorKey: 'name',
        headerCell: () => html`<span class="custom-hdr">Entity</span>`,
      },
      {
        id: 'action',
        header: 'Vote',
        accessorKey: 'score',
        cell: (ctx) => html`<button type="button" class="vote-btn">${ctx.value}</button>`,
      },
    ];
    table.data = [{ id: 'a', name: 'Alpha', score: 5, latencyMs: 10 }];

    const clicks: BeRowClickDetail<MetricRow>[] = [];
    table.addEventListener('be-row-click', (e) => {
      clicks.push((e as CustomEvent<BeRowClickDetail<MetricRow>>).detail);
    });

    document.body.appendChild(table);
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    expect(table.shadowRoot?.querySelector('.custom-hdr')?.textContent).toBe('Entity');

    // Clicking button inside cell should NOT trigger be-row-click
    table.shadowRoot?.querySelector<HTMLButtonElement>('.vote-btn')?.click();
    expect(clicks.length).toBe(0);

    // Clicking plain cell text SHOULD trigger be-row-click
    table.shadowRoot?.querySelector<HTMLElement>('.body-row .td')?.click();
    expect(clicks.length).toBe(1);
    expect(clicks[0]?.rowId).toBe('a');
  });

  it('supports enhanced pagination controls and reorderable rows', async () => {
    const table = document.createElement('be-data-table') as unknown as BeDataTable<MetricRow>;
    table.paginated = true;
    table.pageSize = 2;
    table.pageSizeOptions = [2, 5];
    table.reorderable = true;
    table.dirtyRowIds = ['r2'];
    table.columns = [{ id: 'name', header: 'Name', accessorKey: 'name' }];
    table.data = [
      { id: 'r1', name: 'One', score: 1, latencyMs: 1 },
      { id: 'r2', name: 'Two', score: 2, latencyMs: 2 },
      { id: 'r3', name: 'Three', score: 3, latencyMs: 3 },
    ];

    const reorders: BeRowReorderDetail<MetricRow>[] = [];
    table.addEventListener('be-row-reorder', (e) => {
      reorders.push((e as CustomEvent<BeRowReorderDetail<MetricRow>>).detail);
    });

    document.body.appendChild(table);
    await table.updateComplete;
    table.requestUpdate();
    await table.updateComplete;

    // Dirty row attribute & drag handles rendered
    const rows = Array.from(table.shadowRoot?.querySelectorAll('.body-row') ?? []);
    expect(rows[1]?.getAttribute('data-dirty')).toBe('true');
    expect(table.shadowRoot?.querySelectorAll('.drag-handle').length).toBe(2);

    // Keyboard Alt+ArrowDown reorders first row to index 1
    const viewport = table.shadowRoot?.querySelector<HTMLElement>('.viewport');
    viewport?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
    );
    await table.updateComplete;
    expect(reorders.length).toBe(1);
    expect(reorders[0]?.orderedIds).toEqual(['r2', 'r1', 'r3']);

    // Page jumper input navigates to page 2
    const pageInput = table.shadowRoot?.querySelector<HTMLInputElement>(
      '.pager input[type="number"]',
    );
    expect(pageInput).toBeTruthy();
    if (pageInput) {
      pageInput.value = '2';
      pageInput.dispatchEvent(new Event('change'));
    }
    await table.updateComplete;
    expect(table.shadowRoot?.querySelectorAll('.body-row').length).toBe(1);
  });
});
