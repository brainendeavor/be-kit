import { defineElement } from '../../internal/define.js';
import { BeToast, toast } from './be-toast.js';

defineElement('be-toast', BeToast);

export { BeToast, toast };
export type { BeToastTone, ToastShowOptions } from './be-toast.js';
