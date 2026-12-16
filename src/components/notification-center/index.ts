import { defineElement } from '../../internal/define.js';
import { BeNotificationCenter } from './be-notification-center.js';

defineElement('be-notification-center', BeNotificationCenter);

export { BeNotificationCenter, notifications } from './be-notification-center.js';
export type {
  BeNotificationBulkDetail,
  BeNotificationFilter,
  BeNotificationItem,
  BeNotificationItemDetail,
  BeNotificationMode,
  BeNotificationPushOptions,
  BeNotificationReadDetail,
  BeNotificationTone,
} from './be-notification-center.js';
