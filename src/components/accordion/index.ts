import { defineElement } from '../../internal/define.js';
import { BeAccordion, BeDisclosure } from './be-accordion.js';

defineElement('be-disclosure', BeDisclosure);
defineElement('be-accordion', BeAccordion);

export { BeAccordion, BeDisclosure };
export type { BeToggleDetail } from './be-accordion.js';
