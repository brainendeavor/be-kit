import { defineElement } from '../../internal/define.js';
import { BeAppShell } from './be-app-shell.js';
import { BeNavGroup } from './be-nav-group.js';
import { BeNavItem } from './be-nav-item.js';

defineElement('be-app-shell', BeAppShell);
defineElement('be-nav-group', BeNavGroup);
defineElement('be-nav-item', BeNavItem);

export { BeAppShell, BeNavGroup, BeNavItem };
export type { BeCollapseChangeDetail, BeSidebarResizeDetail } from './be-app-shell.js';
export type { BeNavGroupToggleDetail } from './be-nav-group.js';
export type { BeNavSelectDetail } from './be-nav-item.js';
