import { defineElement } from '../../internal/define.js';
import { BeFileUpload } from './be-file-upload.js';

defineElement('be-file-upload', BeFileUpload);

export { BeFileUpload };
export type { BeFileRejection, BeFilesChangeDetail } from './be-file-upload.js';
