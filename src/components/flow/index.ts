import { defineElement } from '../../internal/define.js';
import { BeFlow } from './be-flow.js';

defineElement('be-flow', BeFlow);

export { BeFlow };
export { buildEdgePath, computeLayeredLayout } from './layout.js';
export type { BeFlowEdgeSelectDetail, BeFlowNodeSelectDetail } from './be-flow.js';
export type {
  BeFlowDirection,
  BeFlowEdge,
  BeFlowLayoutEngine,
  BeFlowLayoutOptions,
  BeFlowNode,
  BeFlowTone,
  ComputedFlowLayout,
} from './layout.js';
