import { defineElement } from '../../internal/define.js';
import { BeCommandPalette, fuzzyMatchCommand } from './be-command-palette.js';

defineElement('be-command-palette', BeCommandPalette);

export { BeCommandPalette, fuzzyMatchCommand };
export type { BeCommandItem, BeCommandSelectDetail } from './be-command-palette.js';
