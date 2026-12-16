import { defineElement } from '../../internal/define.js';
import { BeMenuDivider } from './be-menu-divider.js';
import { BeMenuItem } from './be-menu-item.js';
import { BeMenu } from './be-menu.js';

defineElement('be-menu', BeMenu);
defineElement('be-menu-item', BeMenuItem);
defineElement('be-menu-divider', BeMenuDivider);

export { BeMenu, BeMenuDivider, BeMenuItem };
export type { BeMenuSelectDetail } from './be-menu.js';
export type { BeMenuItemVariant } from './be-menu-item.js';
