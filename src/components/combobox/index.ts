import { defineElement } from '../../internal/define.js';
import { BeCombobox } from './be-combobox.js';

defineElement('be-combobox', BeCombobox);

export { BeCombobox };
export type {
  BeComboboxChangeDetail,
  BeComboboxOption,
  BeComboboxOptionInput,
} from './be-combobox.js';
