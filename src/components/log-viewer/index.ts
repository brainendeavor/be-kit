import { defineElement } from '../../internal/define.js';
import { BeLogViewer } from './be-log-viewer.js';

defineElement('be-log-viewer', BeLogViewer);

export { BeLogViewer };
export type { BeLogEntry, BeLogLevel } from './be-log-viewer.js';
