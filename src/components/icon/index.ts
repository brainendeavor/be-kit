import { defineElement } from '../../internal/define.js';
import { BeIcon } from './be-icon.js';

defineElement('be-icon', BeIcon);

export { BeIcon };
export {
  clearIconRegistry,
  lucideNodeToSvg,
  registerIcon,
  registerIconLibrary,
  registerLucideIcons,
  resolveIconSvg,
  unregisterIcon,
} from './registry.js';
export type { IconLibrary, IconResolver, LucideIconNode } from './registry.js';
