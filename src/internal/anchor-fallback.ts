export type BePlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'right';

/**
 * Lightweight zero-dep positioning fallback for browsers without native CSS
 * Anchor Positioning (`!CSS.supports('position-anchor', '--a')`).
 * Dynamically imported only when needed; safe to delete once Baseline 2026 is
 * widely available.
 */
export function attachAnchorFallback(
  anchor: HTMLElement,
  floating: HTMLElement,
  placement: BePlacement = 'bottom',
  offset = 6,
): () => void {
  const update = () => {
    const a = anchor.getBoundingClientRect();
    const f = floating.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    let top = a.bottom + offset;
    let left = a.left + (a.width - f.width) / 2;

    if (placement.startsWith('top')) {
      top = a.top - f.height - offset;
      if (top < pad && a.bottom + offset + f.height <= vh) {
        top = a.bottom + offset;
      }
    } else if (placement.startsWith('bottom')) {
      top = a.bottom + offset;
      if (top + f.height > vh - pad && a.top - offset - f.height >= pad) {
        top = a.top - f.height - offset;
      }
    } else if (placement === 'left') {
      top = a.top + (a.height - f.height) / 2;
      left = a.left - f.width - offset;
      if (left < pad) left = a.right + offset;
    } else if (placement === 'right') {
      top = a.top + (a.height - f.height) / 2;
      left = a.right + offset;
      if (left + f.width > vw - pad) left = a.left - f.width - offset;
    }

    if (placement.endsWith('-start')) {
      left = a.left;
    } else if (placement.endsWith('-end')) {
      left = a.right - f.width;
    }

    left = Math.max(pad, Math.min(left, vw - f.width - pad));
    top = Math.max(pad, Math.min(top, vh - f.height - pad));

    floating.style.position = 'fixed';
    floating.style.margin = '0';
    floating.style.inset = 'auto';
    floating.style.left = `${Math.round(left)}px`;
    floating.style.top = `${Math.round(top)}px`;
  };

  update();
  window.addEventListener('scroll', update, { capture: true, passive: true });
  window.addEventListener('resize', update, { passive: true });

  return () => {
    window.removeEventListener('scroll', update, true);
    window.removeEventListener('resize', update);
  };
}
