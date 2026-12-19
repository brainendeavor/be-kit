import { defineElement } from '../../internal/define.js';
import { BeSlider } from './be-slider.js';

defineElement('be-slider', BeSlider);

export { BeSlider };
export type { BeSliderChangeDetail, BeSliderTone } from './be-slider.js';
