import { defineElement } from '../../internal/define.js';
import { BeKvItem } from './be-kv-item.js';
import { BeKvList } from './be-kv-list.js';

defineElement('be-kv-list', BeKvList);
defineElement('be-kv-item', BeKvItem);

export { BeKvList, BeKvItem };
export type { BeKvListLayout } from './be-kv-list.js';
export type { BeKvCopyDetail } from './be-kv-item.js';
