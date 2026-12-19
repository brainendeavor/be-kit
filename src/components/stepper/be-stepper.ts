import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import { emitCancelableEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { beBaseStyles } from '../../styles/reset.js';

export type BeStepStatus = 'pending' | 'active' | 'complete' | 'error';

export interface BeStepChangeDetail {
  index: number;
  value: string;
}

/**
 * `<be-step>` represents an individual step inside `<be-stepper>`.
 *
 * @slot - Optional custom step label (overrides `label`).
 * @csspart button - Step trigger button.
 * @csspart indicator - Numbered or checkmark status circle.
 */
export class BeStep extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: flex;
        align-items: center;
        flex: 1 1 0;
        min-width: 0;
      }

      :host(:last-of-type) {
        flex: 0 1 auto;
      }

      button {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        min-height: 2rem;
        padding: 0.25rem 0.375rem;
        border: 0;
        border-radius: var(--be-radius-subtle, 0.375rem);
        background: transparent;
        color: var(--be-text-secondary);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }

      button:hover:not(:disabled) {
        background: var(--be-surface-hover);
      }

      button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .indicator {
        width: 1.5rem;
        height: 1.5rem;
        border-radius: 9999px;
        border: 1.5px solid var(--be-border-strong);
        background: var(--be-surface-bg);
        color: var(--be-text-secondary);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      :host([status='active']) .indicator {
        border-color: var(--be-accent-primary);
        background: var(--be-accent-primary);
        color: var(--be-accent-on-primary, #fff);
      }

      :host([status='complete']) .indicator {
        border-color: var(--be-status-success);
        background: var(--be-status-success-bg);
        color: var(--be-status-success);
      }

      :host([status='error']) .indicator {
        border-color: var(--be-status-danger);
        background: var(--be-status-danger-bg);
        color: var(--be-status-danger);
      }

      .meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .label {
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        color: var(--be-text-secondary);
        white-space: nowrap;
      }

      :host([status='active']) .label {
        color: var(--be-text-primary);
      }

      .desc {
        font-size: 0.6875rem;
        color: var(--be-text-muted);
      }

      .connector {
        flex: 1 1 1rem;
        height: 1px;
        background: var(--be-border-subtle);
        margin: 0 var(--be-space-2, 0.5rem);
      }

      :host([status='complete']) .connector {
        background: var(--be-status-success);
      }

      :host(:last-of-type) .connector {
        display: none;
      }
    `,
  ];

  @property({ type: String })
  label = '';

  @property({ type: String })
  description = '';

  @property({ type: String, reflect: true })
  value = '';

  @property({ type: Number })
  index = 0;

  @property({ type: String, reflect: true })
  status: BeStepStatus = 'pending';

  @property({ type: Boolean, reflect: true })
  disabled = false;

  override render() {
    return html`
      <button
        part="button"
        type="button"
        aria-current=${this.status === 'active' ? 'step' : nothing}
        ?disabled=${this.disabled}
      >
        <span part="indicator" class="indicator" aria-hidden="true">
          ${this.status === 'complete'
            ? unsafeSVG(getChromeIconSvgString('check', 12))
            : this.index + 1}
        </span>
        <span class="meta">
          <span class="label"><slot>${this.label}</slot></span>
          ${this.description ? html`<span class="desc">${this.description}</span>` : nothing}
        </span>
      </button>
      <span class="connector" aria-hidden="true"></span>
    `;
  }
}

/**
 * `<be-stepper>` renders a multi-step wizard progress bar with clickable step
 * transitions and cancelable `be-step-change`.
 *
 * @slot - `<be-step>` items.
 * @fires {CustomEvent<BeStepChangeDetail>} be-step-change - Cancelable event emitted when the user selects a step (`{ index, value }`).
 * @csspart base - Step list container.
 */
export class BeStepper extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: block;
      }

      .base {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        row-gap: var(--be-space-2, 0.5rem);
        width: 100%;
        max-width: 100%;
      }

      :host([orientation='vertical']) .base {
        flex-direction: column;
        align-items: stretch;
        gap: var(--be-space-2, 0.5rem);
      }
    `,
  ];

  /** Zero-based active step index. */
  @property({ type: Number, reflect: true })
  active = 0;

  /** When true, prevents clicking ahead of the active step. */
  @property({ type: Boolean })
  linear = false;

  @property({ type: String, reflect: true })
  orientation: 'horizontal' | 'vertical' = 'horizontal';

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('active') || changed.has('linear')) {
      this.syncSteps();
    }
  }

  private getSteps(): BeStep[] {
    return Array.from(this.children).filter((el): el is BeStep => el.tagName === 'BE-STEP');
  }

  private syncSteps(): void {
    const steps = this.getSteps();
    steps.forEach((step, idx) => {
      step.index = idx;
      if (step.status !== 'error') {
        step.status = idx < this.active ? 'complete' : idx === this.active ? 'active' : 'pending';
      }
      if (this.linear && idx > this.active) {
        step.disabled = true;
      }
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.handleClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.handleClick);
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const step = event
      .composedPath()
      .find((n): n is BeStep => n instanceof Element && n.tagName === 'BE-STEP');
    if (!step || step.disabled) return;
    const steps = this.getSteps();
    const idx = steps.indexOf(step);
    if (idx === -1 || idx === this.active) return;
    if (this.linear && idx > this.active) return;

    const allowed = emitCancelableEvent<BeStepChangeDetail>(this, 'be-step-change', {
      index: idx,
      value: step.value || String(idx),
    });
    if (allowed) {
      this.active = idx;
      this.syncSteps();
    }
  };

  override render() {
    return html`
      <div part="base" class="base" role="group" aria-label="Progress steps">
        <slot @slotchange=${this.syncSteps}></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-stepper': BeStepper;
    'be-step': BeStep;
  }
}
