import { defineElement } from '../../internal/define.js';
import { BeStep, BeStepper } from './be-stepper.js';

defineElement('be-stepper', BeStepper);
defineElement('be-step', BeStep);

export { BeStepper, BeStep };
export type { BeStepChangeDetail, BeStepStatus } from './be-stepper.js';
