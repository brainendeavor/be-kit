export type BeFlowDirection = 'LR' | 'TB';
export type BeFlowTone = 'neutral' | 'info' | 'success' | 'warn' | 'danger';

export interface BeFlowNode {
  id: string;
  label: string;
  kind?: string;
  subtitle?: string;
  metric?: string;
  tone?: BeFlowTone;
  x?: number;
  y?: number;
}

export interface BeFlowEdge {
  id?: string;
  from: string;
  to: string;
  label?: string;
  tone?: BeFlowTone;
  dashed?: boolean;
  animated?: boolean;
}

export interface BeFlowLayoutOptions {
  direction: BeFlowDirection;
  nodeWidth: number;
  nodeHeight: number;
  layerGap: number;
  nodeGap: number;
  padding: number;
}

export type BeFlowLayoutEngine = (
  nodes: BeFlowNode[],
  edges: BeFlowEdge[],
  options: BeFlowLayoutOptions,
) => Map<string, { x: number; y: number }>;

export interface ComputedFlowLayout {
  positions: Map<string, { x: number; y: number }>;
  width: number;
  height: number;
}

/**
 * Zero-dependency Sugiyama-lite layered DAG layout engine:
 * 1. Breaks cycles via DFS back-edge filtering so cyclic graphs never hang.
 * 2. Assigns layers via longest-path topological ranking.
 * 3. Orders nodes within each layer using predecessor barycenters to minimize crossings.
 * 4. Centers layers cleanly and respects explicit `node.x` / `node.y` overrides.
 */
export function computeLayeredLayout(
  nodes: BeFlowNode[],
  edges: BeFlowEdge[],
  options: BeFlowLayoutOptions,
  customEngine?: BeFlowLayoutEngine,
): ComputedFlowLayout {
  const { direction, nodeWidth, nodeHeight, layerGap, nodeGap, padding } = options;

  if (nodes.length === 0) {
    return { positions: new Map(), width: padding * 2, height: padding * 2 };
  }

  if (customEngine) {
    const positions = customEngine(nodes, edges, options);
    return finalizeBounds(nodes, positions, nodeWidth, nodeHeight, padding);
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  const rawOut = new Map<string, string[]>();
  for (const n of nodes) rawOut.set(n.id, []);
  for (const e of edges) {
    if (nodeIds.has(e.from) && nodeIds.has(e.to) && e.from !== e.to) {
      rawOut.get(e.from)!.push(e.to);
    }
  }

  // 1. Cycle-breaking DFS -> acyclic edge list
  const visited = new Set<string>();
  const inStack = new Set<string>();
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  for (const n of nodes) {
    dagOut.set(n.id, []);
    dagIn.set(n.id, []);
  }

  const dfs = (u: string) => {
    visited.add(u);
    inStack.add(u);
    for (const v of rawOut.get(u) ?? []) {
      if (inStack.has(v)) continue; // skip back-edge to break cycle
      dagOut.get(u)!.push(v);
      dagIn.get(v)!.push(u);
      if (!visited.has(v)) dfs(v);
    }
    inStack.delete(u);
  };

  for (const n of nodes) {
    if (!visited.has(n.id)) dfs(n.id);
  }

  // 2. Longest-path layering (Kahn's topological traversal)
  const inDegree = new Map<string, number>();
  const layerMap = new Map<string, number>();
  const queue: string[] = [];
  for (const n of nodes) {
    const deg = dagIn.get(n.id)!.length;
    inDegree.set(n.id, deg);
    layerMap.set(n.id, 0);
    if (deg === 0) queue.push(n.id);
  }

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++]!;
    const uLayer = layerMap.get(u) ?? 0;
    for (const v of dagOut.get(u) ?? []) {
      const nextLayer = Math.max(layerMap.get(v) ?? 0, uLayer + 1);
      layerMap.set(v, nextLayer);
      const nextDeg = (inDegree.get(v) ?? 1) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  // 3. Group into layers & apply barycenter ordering
  let maxLayer = 0;
  for (const l of layerMap.values()) {
    if (l > maxLayer) maxLayer = l;
  }

  const layers: string[][] = Array.from({ length: maxLayer + 1 }, () => []);
  for (const n of nodes) {
    layers[layerMap.get(n.id) ?? 0]!.push(n.id);
  }

  const orderIndex = new Map<string, number>();
  layers[0]!.forEach((id, idx) => orderIndex.set(id, idx));

  for (let l = 1; l < layers.length; l += 1) {
    const group = layers[l]!;
    group.sort((a, b) => {
      const predsA = dagIn.get(a) ?? [];
      const predsB = dagIn.get(b) ?? [];
      const baryA =
        predsA.length > 0
          ? predsA.reduce((s, p) => s + (orderIndex.get(p) ?? 0), 0) / predsA.length
          : 0;
      const baryB =
        predsB.length > 0
          ? predsB.reduce((s, p) => s + (orderIndex.get(p) ?? 0), 0) / predsB.length
          : 0;
      return baryA - baryB;
    });
    group.forEach((id, idx) => orderIndex.set(id, idx));
  }

  // 4. Compute coordinates centered across the broadest layer
  const isHorizontal = direction === 'LR';
  const maxNodesInLayer = Math.max(...layers.map((g) => g.length), 1);
  const maxCrossSpan = isHorizontal
    ? maxNodesInLayer * nodeHeight + (maxNodesInLayer - 1) * nodeGap
    : maxNodesInLayer * nodeWidth + (maxNodesInLayer - 1) * nodeGap;

  const positions = new Map<string, { x: number; y: number }>();

  layers.forEach((group, lIdx) => {
    const crossSpan = isHorizontal
      ? group.length * nodeHeight + (group.length - 1) * nodeGap
      : group.length * nodeWidth + (group.length - 1) * nodeGap;
    const crossOffset = (maxCrossSpan - crossSpan) / 2;

    group.forEach((id, nIdx) => {
      const node = nodes.find((n) => n.id === id);
      const calcX = isHorizontal
        ? padding + lIdx * (nodeWidth + layerGap)
        : padding + crossOffset + nIdx * (nodeWidth + nodeGap);
      const calcY = isHorizontal
        ? padding + crossOffset + nIdx * (nodeHeight + nodeGap)
        : padding + lIdx * (nodeHeight + layerGap);

      positions.set(id, {
        x: node?.x !== undefined ? node.x : Math.round(calcX),
        y: node?.y !== undefined ? node.y : Math.round(calcY),
      });
    });
  });

  return finalizeBounds(nodes, positions, nodeWidth, nodeHeight, padding);
}

function finalizeBounds(
  nodes: BeFlowNode[],
  positions: Map<string, { x: number; y: number }>,
  nodeWidth: number,
  nodeHeight: number,
  padding: number,
): ComputedFlowLayout {
  let maxX = 0;
  let maxY = 0;
  for (const n of nodes) {
    const pos = positions.get(n.id);
    if (!pos) continue;
    maxX = Math.max(maxX, pos.x + nodeWidth);
    maxY = Math.max(maxY, pos.y + nodeHeight);
  }
  return {
    positions,
    width: Math.max(maxX + padding, padding * 2 + nodeWidth),
    height: Math.max(maxY + padding, padding * 2 + nodeHeight),
  };
}

/**
 * Generates a smooth cubic Bezier SVG path and label midpoint between two nodes.
 */
export function buildEdgePath(
  fromPos: { x: number; y: number },
  toPos: { x: number; y: number },
  direction: BeFlowDirection,
  nodeWidth: number,
  nodeHeight: number,
): { d: string; mx: number; my: number } {
  if (direction === 'LR') {
    const x1 = fromPos.x + nodeWidth;
    const y1 = fromPos.y + nodeHeight / 2;
    const x2 = toPos.x;
    const y2 = toPos.y + nodeHeight / 2;
    const dx = Math.max(36, Math.abs(x2 - x1) * 0.5);
    const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    return { d, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
  }

  const x1 = fromPos.x + nodeWidth / 2;
  const y1 = fromPos.y + nodeHeight;
  const x2 = toPos.x + nodeWidth / 2;
  const y2 = toPos.y;
  const dy = Math.max(32, Math.abs(y2 - y1) * 0.5);
  const d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
  return { d, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}
