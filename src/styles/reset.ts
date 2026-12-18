import { css } from 'lit';

/**
 * Shared Shadow DOM base stylesheet adopted by all `be-*` components.
 * Includes box-sizing, visually-hidden utility, WCAG 2.2 `:focus-visible` ring,
 * `forced-colors: active` border preservation, and `prefers-reduced-motion`.
 */
export const beBaseStyles = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    scrollbar-width: thin;
    scrollbar-color: var(--be-border-strong) transparent;
  }

  :host {
    font-family: var(--be-font-sans, system-ui, -apple-system, sans-serif);
    color: var(--be-text-primary);
  }

  :host([hidden]) {
    display: none !important;
  }

  .be-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .be-tabular {
    font-variant-numeric: tabular-nums;
  }

  .be-mono {
    font-family: var(--be-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  }

  :focus-visible {
    outline: var(--be-focus-ring-width, 2px) solid var(--be-focus-ring, currentColor);
    outline-offset: var(--be-focus-ring-offset, 2px);
  }

  @media (forced-colors: active) {
    :focus-visible {
      outline: 2px solid Highlight;
      outline-offset: 2px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.001ms !important;
      scroll-behavior: auto !important;
    }
  }
`;
