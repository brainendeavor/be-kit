import { defineElement } from '../../internal/define.js';
import { BeRadio, BeRadioGroup } from './be-radio-group.js';

defineElement('be-radio-group', BeRadioGroup);
defineElement('be-radio', BeRadio);

export { BeRadioGroup, BeRadio };
export type { BeRadioChangeDetail } from './be-radio-group.js';
