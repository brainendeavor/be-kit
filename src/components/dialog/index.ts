import { defineElement } from '../../internal/define.js';
import { BeDialog } from './be-dialog.js';

defineElement('be-dialog', BeDialog);

export { BeDialog };
export { confirmDialog } from './confirm.js';
export type {
  BeCloseReason,
  BeDialogSize,
  BeMaximizeChangeDetail,
  BeRequestCloseDetail,
} from './be-dialog.js';
export type { ConfirmDialogOptions } from './confirm.js';
