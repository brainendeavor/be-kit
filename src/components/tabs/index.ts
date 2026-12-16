import { defineElement } from '../../internal/define.js';
import { BeTab } from './be-tab.js';
import { BeTabPanel } from './be-tab-panel.js';
import { BeTabs } from './be-tabs.js';

defineElement('be-tabs', BeTabs);
defineElement('be-tab', BeTab);
defineElement('be-tab-panel', BeTabPanel);

export { BeTab, BeTabPanel, BeTabs };
export type { BeTabChangeDetail } from './be-tabs.js';
