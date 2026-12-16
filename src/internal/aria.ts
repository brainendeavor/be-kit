let idCounter = 0;

/**
 * Generates a unique, DOM-safe ID for internal Shadow DOM ARIA pairs
 * (e.g., label/input, trigger/popover, error/input).
 */
export function createUniqueId(prefix = 'be'): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

type AriaElementReflectionTarget = HTMLElement & {
  ariaDescribedByElements?: readonly Element[] | null;
  ariaLabelledByElements?: readonly Element[] | null;
  ariaControlsElements?: readonly Element[] | null;
};

/**
 * Associates `aria-describedby` across Shadow DOM boundaries using ARIA Element
 * Reflection when available, falling back to space-separated IDs when elements
 * share the same root.
 */
export function setAriaDescribedBy(
  target: HTMLElement,
  elements: readonly (Element | null | undefined)[],
): void {
  const valid = elements.filter((el): el is Element => Boolean(el));
  const reflectTarget = target as AriaElementReflectionTarget;

  if ('ariaDescribedByElements' in reflectTarget) {
    reflectTarget.ariaDescribedByElements = valid.length > 0 ? valid : null;
    return;
  }

  const sameRootIds = valid
    .filter((el) => el.getRootNode() === target.getRootNode())
    .map((el) => {
      if (!el.id) {
        el.id = createUniqueId('be-desc');
      }
      return el.id;
    });

  if (sameRootIds.length > 0) {
    target.setAttribute('aria-describedby', sameRootIds.join(' '));
  } else {
    target.removeAttribute('aria-describedby');
  }
}

/**
 * Associates `aria-labelledby` across Shadow DOM boundaries using ARIA Element
 * Reflection when available, falling back to space-separated IDs in the same root.
 */
export function setAriaLabelledBy(
  target: HTMLElement,
  elements: readonly (Element | null | undefined)[],
): void {
  const valid = elements.filter((el): el is Element => Boolean(el));
  const reflectTarget = target as AriaElementReflectionTarget;

  if ('ariaLabelledByElements' in reflectTarget) {
    reflectTarget.ariaLabelledByElements = valid.length > 0 ? valid : null;
    return;
  }

  const sameRootIds = valid
    .filter((el) => el.getRootNode() === target.getRootNode())
    .map((el) => {
      if (!el.id) {
        el.id = createUniqueId('be-lbl');
      }
      return el.id;
    });

  if (sameRootIds.length > 0) {
    target.setAttribute('aria-labelledby', sameRootIds.join(' '));
  } else {
    target.removeAttribute('aria-labelledby');
  }
}

/**
 * Moves specified host ARIA attributes (such as `aria-label`) onto an inner
 * focusable element so screen readers do not announce them twice.
 */
export function forwardHostAria(
  host: HTMLElement,
  target: HTMLElement,
  attributes: readonly string[] = ['aria-label', 'aria-description'],
): void {
  for (const attr of attributes) {
    if (host.hasAttribute(attr)) {
      const value = host.getAttribute(attr);
      if (value !== null) {
        target.setAttribute(attr, value);
      }
      host.removeAttribute(attr);
    }
  }
}
