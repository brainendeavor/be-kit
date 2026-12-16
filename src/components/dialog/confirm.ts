import { defineElement } from '../../internal/define.js';
import { BeButton } from '../button/be-button.js';
import { BeInput } from '../input/be-input.js';
import { BeDialog } from './be-dialog.js';

export interface ConfirmDialogOptions {
  heading: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  /**
   * Optional phrase the user must type before the confirm button enables
   * (ideal for high-risk destructive actions in admin consoles).
   */
  confirmText?: string;
}

/**
 * Imperative confirmation helper built on `<be-dialog>` returning
 * `Promise<boolean>`. Supports danger styling and optional typed confirmation.
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  defineElement('be-dialog', BeDialog);
  defineElement('be-button', BeButton);
  if (options.confirmText) {
    defineElement('be-input', BeInput);
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const dialog = document.createElement('be-dialog');
    dialog.heading = options.heading;
    dialog.lightDismiss = true;

    const msg = document.createElement('p');
    msg.style.margin = '0';
    msg.textContent = options.message;
    dialog.append(msg);

    const cancelBtn = document.createElement('be-button');
    cancelBtn.slot = 'footer';
    cancelBtn.variant = 'secondary';
    cancelBtn.textContent = options.cancelLabel ?? 'Cancel';

    const confirmBtn = document.createElement('be-button');
    confirmBtn.slot = 'footer';
    confirmBtn.variant = options.variant ?? 'primary';
    confirmBtn.textContent = options.confirmLabel ?? 'Confirm';

    if (options.confirmText) {
      confirmBtn.disabled = true;
      const input = document.createElement('be-input');
      input.style.marginTop = '0.75rem';
      input.label = `Type "${options.confirmText}" to confirm`;
      input.placeholder = options.confirmText;
      input.mono = true;
      input.addEventListener('be-input', (e) => {
        const val = (e as CustomEvent<{ value: string }>).detail.value;
        confirmBtn.disabled = val !== options.confirmText;
      });
      dialog.append(input);
    }

    dialog.append(cancelBtn, confirmBtn);

    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      dialog.open = false;
      queueMicrotask(() => dialog.remove());
      resolve(result);
    };

    cancelBtn.addEventListener('click', () => finish(false));
    confirmBtn.addEventListener('click', () => {
      if (!confirmBtn.disabled) finish(true);
    });
    dialog.addEventListener('be-request-close', () => finish(false));

    document.body.append(dialog);
    queueMicrotask(() => {
      dialog.open = true;
    });
  });
}
