/**
 * Safely defines a custom element in the given registry (defaulting to global
 * `customElements`). Safe in SSR environments and compatible with Scoped
 * Custom Element Registries.
 */
export function defineElement(
  tagName: string,
  ctor: CustomElementConstructor,
  registry?: CustomElementRegistry,
): boolean {
  const target = registry ?? (typeof customElements !== 'undefined' ? customElements : undefined);
  if (!target) {
    return false;
  }
  if (target.get(tagName)) {
    return false;
  }
  target.define(tagName, ctor);
  return true;
}
