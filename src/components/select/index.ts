import { defineElement } from '../../internal/define.js';
import { BeOption } from './be-option.js';
import { BeSelect } from './be-select.js';

defineElement('be-option', BeOption);
defineElement('be-select', BeSelect);

export { BeOption, BeSelect };
export type { BeSelectChangeDetail, BeSelectOption } from './be-select.js';
