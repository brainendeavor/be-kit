import { LitElement, css, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export interface BeFileRejection {
  file: File;
  reason: string;
}

export interface BeFilesChangeDetail {
  files: File[];
  rejected: BeFileRejection[];
}

/**
 * `<be-file-upload>` provides an accessible drag-and-drop file dropzone and
 * native file picker with size validation and removable file list.
 *
 * @slot - Optional custom dropzone prompt content.
 * @fires {CustomEvent<BeFilesChangeDetail>} be-files-change - Emitted when selected files change (`{ files, rejected }`).
 *
 * @csspart dropzone - Interactive dropzone button/region.
 * @csspart list - Selected files list.
 */
export class BeFileUpload extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        display: flex;
        flex-direction: column;
        gap: var(--be-space-2, 0.5rem);
      }

      .label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
      }

      .dropzone {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-5, 1.25rem);
        border: 1.5px dashed var(--be-border-strong);
        border-radius: var(--be-radius-md, 0.5rem);
        background: var(--be-surface-sunken);
        color: var(--be-text-secondary);
        font: inherit;
        font-size: var(--be-text-sm, 0.875rem);
        cursor: pointer;
        transition: border-color 120ms ease, background-color 120ms ease;
      }

      .dropzone:hover:not(:disabled),
      .dropzone[data-drag-over='true'] {
        border-color: var(--be-accent-primary);
        background: var(--be-accent-subtle);
        color: var(--be-text-primary);
      }

      .dropzone:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .hint {
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-muted);
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .file-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: 0.375rem var(--be-space-3, 0.75rem);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-raised);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .file-meta {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-width: 0;
      }

      .file-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
        color: var(--be-text-primary);
      }

      .file-size {
        color: var(--be-text-muted);
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }

      .remove-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        border: 0;
        padding: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
      }

      .remove-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      input[type='file'] {
        display: none;
      }
    `,
  ];

  @query('input[type="file"]')
  private inputEl?: HTMLInputElement;

  @property({ type: String })
  label = '';

  @property({ type: String })
  accept = '';

  @property({ type: Boolean })
  multiple = false;

  /** Optional maximum file size in bytes. */
  @property({ type: Number, attribute: 'max-size' })
  maxSize?: number;

  @property({ type: String })
  hint = 'Drop files here or click to browse';

  @property({ type: Boolean, reflect: true })
  disabled = false;

  @state() private files: File[] = [];
  @state() private dragOver = false;

  private formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private ingestFiles(incoming: FileList | File[]): void {
    const accepted: File[] = [];
    const rejected: BeFileRejection[] = [];

    for (const file of Array.from(incoming)) {
      if (this.maxSize !== undefined && file.size > this.maxSize) {
        rejected.push({
          file,
          reason: `File exceeds maximum size of ${this.formatBytes(this.maxSize)}`,
        });
        continue;
      }
      accepted.push(file);
    }

    const nextFiles = this.multiple ? [...this.files, ...accepted] : accepted.slice(0, 1);
    this.files = nextFiles;
    emitEvent<BeFilesChangeDetail>(this, 'be-files-change', {
      files: [...nextFiles],
      rejected,
    });
  }

  private removeFile(index: number): void {
    const nextFiles = this.files.filter((_, i) => i !== index);
    this.files = nextFiles;
    emitEvent<BeFilesChangeDetail>(this, 'be-files-change', {
      files: [...nextFiles],
      rejected: [],
    });
  }

  override render() {
    return html`
      <div class="base">
        ${this.label ? html`<span class="label">${this.label}</span>` : nothing}
        <button
          part="dropzone"
          class="dropzone"
          type="button"
          data-drag-over=${this.dragOver ? 'true' : 'false'}
          ?disabled=${this.disabled}
          @click=${() => this.inputEl?.click()}
          @dragover=${(e: DragEvent) => {
            if (this.disabled) return;
            e.preventDefault();
            this.dragOver = true;
          }}
          @dragleave=${() => {
            this.dragOver = false;
          }}
          @drop=${(e: DragEvent) => {
            if (this.disabled) return;
            e.preventDefault();
            this.dragOver = false;
            if (e.dataTransfer?.files?.length) {
              this.ingestFiles(e.dataTransfer.files);
            }
          }}
        >
          ${unsafeSVG(getChromeIconSvgString('upload', 20))}
          <slot>
            <span>${this.hint}</span>
          </slot>
          ${this.accept ? html`<span class="hint">Accepted: ${this.accept}</span>` : nothing}
        </button>

        <input
          type="file"
          accept=${this.accept}
          ?multiple=${this.multiple}
          ?disabled=${this.disabled}
          @change=${(e: Event) => {
            const input = e.target as HTMLInputElement;
            if (input.files?.length) {
              this.ingestFiles(input.files);
              input.value = '';
            }
          }}
        />

        ${this.files.length > 0
          ? html`
              <ul part="list" class="list">
                ${this.files.map(
                  (file, idx) => html`
                    <li class="file-item">
                      <span class="file-meta">
                        <span class="file-name">${file.name}</span>
                        <span class="file-size">${this.formatBytes(file.size)}</span>
                      </span>
                      <button
                        type="button"
                        class="remove-btn"
                        aria-label="Remove ${file.name}"
                        @click=${() => this.removeFile(idx)}
                      >
                        ${unsafeSVG(getChromeIconSvgString('x', 13))}
                      </button>
                    </li>
                  `,
                )}
              </ul>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-file-upload': BeFileUpload;
  }
}
