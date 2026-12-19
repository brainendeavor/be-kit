import { defineElement } from '../../internal/define.js';
import { BeSegment, BeSegmentedControl } from './be-segmented-control.js';

defineElement('be-segmented-control', BeSegmentedControl);
defineElement('be-segment', BeSegment);

export { BeSegmentedControl, BeSegment };
export type { BeSegmentedChangeDetail } from './be-segmented-control.js';
