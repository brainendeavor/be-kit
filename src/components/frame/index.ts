import { defineElement } from '../../internal/define.js';
import { BeFrame } from './be-frame.js';
import { BeTile } from './be-tile.js';

defineElement('be-frame', BeFrame);
defineElement('be-tile', BeTile);

export { BeFrame, BeTile };
export type {
  BeFrameLayout,
  BeFrameSelectDetail,
  BeFrameToggleDetail,
  BeFrameTone,
} from './be-frame.js';
export type { BeTileSelectDetail } from './be-tile.js';
