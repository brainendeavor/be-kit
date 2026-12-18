import { defineElement } from '../../internal/define.js';
import { BeResizeHandle } from './be-resize-handle.js';

defineElement('be-resize-handle', BeResizeHandle);

export { BeResizeHandle };
export type {
  BeResizeDetail,
  BeResizeEdge,
  BeResizeEndDetail,
  BeResizeOrientation,
  BeResizeStartDetail,
} from './be-resize-handle.js';
