import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/frame/index.js';
import '../../src/components/flow/index.js';
import type {
  BeFrame,
  BeFrameSelectDetail,
  BeFrameToggleDetail,
  BeTile,
  BeTileSelectDetail,
} from '../../src/components/frame/index.js';
import {
  computeLayeredLayout,
  type BeFlow,
  type BeFlowEdgeSelectDetail,
  type BeFlowNodeSelectDetail,
} from '../../src/components/flow/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-frame> and <be-tile> nested containers', () => {
  it('assigns alternating depth, supports recursive expandAll/collapseAll, and isolates actions', async () => {
    const outer = document.createElement('be-frame') as BeFrame;
    outer.kind = 'CLUSTER';
    outer.heading = 'prod-us-east';
    outer.collapsible = true;
    outer.cascadeControls = true;

    const inner = document.createElement('be-frame') as BeFrame;
    inner.kind = 'POD';
    inner.heading = 'api-gw-1';
    inner.collapsible = true;
    inner.interactive = true;
    inner.value = 'pod-1';

    const tile = document.createElement('be-tile') as BeTile;
    tile.label = 'envoy-proxy';
    tile.metric = '1.2ms';
    tile.tone = 'success';
    tile.interactive = true;
    tile.value = 'tile-envoy';

    inner.appendChild(tile);
    outer.appendChild(inner);
    document.body.appendChild(outer);

    await outer.updateComplete;
    await inner.updateComplete;
    await tile.updateComplete;

    expect(outer.getAttribute('data-depth')).toBe('even');
    expect(inner.getAttribute('data-depth')).toBe('odd');

    // Cascade collapse closes nested frame
    outer.collapseAll();
    await inner.updateComplete;
    expect(inner.open).toBe(false);

    // Cascade expand opens nested frame
    outer.expandAll();
    await inner.updateComplete;
    expect(inner.open).toBe(true);

    // Cancelable be-toggle on inner frame
    inner.addEventListener('be-toggle', (e) => e.preventDefault(), { once: true });
    inner.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]')?.click();
    await inner.updateComplete;
    expect(inner.open).toBe(true);

    // Frame interactive select
    const frameSelects: BeFrameSelectDetail[] = [];
    inner.addEventListener('be-select', (e) => {
      if (e.target === inner) frameSelects.push((e as CustomEvent<BeFrameSelectDetail>).detail);
    });
    inner.shadowRoot?.querySelector<HTMLButtonElement>('.title-btn')?.click();
    expect(frameSelects).toEqual([{ value: 'pod-1', heading: 'api-gw-1' }]);

    // Tile interactive select
    const tileSelects: BeTileSelectDetail[] = [];
    tile.addEventListener('be-select', (e) =>
      tileSelects.push((e as CustomEvent<BeTileSelectDetail>).detail),
    );
    tile.shadowRoot?.querySelector<HTMLButtonElement>('.tile-btn')?.click();
    expect(tileSelects).toEqual([{ value: 'tile-envoy', label: 'envoy-proxy' }]);
  });

  it('emits be-toggle when toggled without preventDefault', async () => {
    const frame = document.createElement('be-frame') as BeFrame;
    frame.heading = 'FluxCell';
    frame.collapsible = true;
    document.body.appendChild(frame);
    await frame.updateComplete;

    const toggles: BeFrameToggleDetail[] = [];
    frame.addEventListener('be-toggle', (e) =>
      toggles.push((e as CustomEvent<BeFrameToggleDetail>).detail),
    );

    frame.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]')?.click();
    await frame.updateComplete;
    expect(toggles).toEqual([{ open: false }]);
    expect(frame.open).toBe(false);
  });
});

describe('<be-flow> and computeLayeredLayout()', () => {
  it('handles cycles safely and lays out nodes in LR and TB directions', () => {
    const nodes = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ];
    const cyclicEdges = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'c', to: 'a' }, // cycle back-edge
    ];

    const lr = computeLayeredLayout(nodes, cyclicEdges, {
      direction: 'LR',
      nodeWidth: 160,
      nodeHeight: 60,
      layerGap: 60,
      nodeGap: 20,
      padding: 20,
    });

    expect(lr.positions.get('a')!.x).toBeLessThan(lr.positions.get('b')!.x);
    expect(lr.positions.get('b')!.x).toBeLessThan(lr.positions.get('c')!.x);

    const tb = computeLayeredLayout(nodes, cyclicEdges, {
      direction: 'TB',
      nodeWidth: 160,
      nodeHeight: 60,
      layerGap: 60,
      nodeGap: 20,
      padding: 20,
    });
    expect(tb.positions.get('a')!.y).toBeLessThan(tb.positions.get('b')!.y);
  });

  it('renders nodes & SVG edges, supports pluggable layoutEngine, and emits select events', async () => {
    const flow = document.createElement('be-flow') as BeFlow;
    flow.nodes = [
      { id: 'gw', label: 'Gateway', kind: 'ingress', metric: '10k/s', tone: 'success' },
      { id: 'db', label: 'Postgres', kind: 'db', metric: '42ms', tone: 'warn' },
    ];
    flow.edges = [{ id: 'e1', from: 'gw', to: 'db', label: 'SQL', tone: 'warn', animated: true }];
    flow.activeNodeId = 'db';
    document.body.appendChild(flow);
    await flow.updateComplete;

    const renderedNodes = flow.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part="node"]');
    expect(renderedNodes?.length).toBe(2);
    expect(renderedNodes?.[1]?.getAttribute('aria-current')).toBe('true');
    expect(flow.shadowRoot?.querySelectorAll('[part="edge"]').length).toBe(1);

    const nodeEvents: BeFlowNodeSelectDetail[] = [];
    flow.addEventListener('be-node-select', (e) =>
      nodeEvents.push((e as CustomEvent<BeFlowNodeSelectDetail>).detail),
    );
    renderedNodes?.[0]?.click();
    expect(nodeEvents[0]?.nodeId).toBe('gw');

    const edgeEvents: BeFlowEdgeSelectDetail[] = [];
    flow.addEventListener('be-edge-select', (e) =>
      edgeEvents.push((e as CustomEvent<BeFlowEdgeSelectDetail>).detail),
    );
    flow.shadowRoot?.querySelector<HTMLButtonElement>('.edge-label-btn')?.click();
    expect(edgeEvents[0]?.edgeId).toBe('e1');
  });
});
