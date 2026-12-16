export interface BeEventOptions {
  bubbles?: boolean;
  composed?: boolean;
  cancelable?: boolean;
}

/**
 * Dispatches a typed `be-*` CustomEvent that crosses Shadow DOM boundaries by
 * default (`bubbles: true, composed: true`).
 */
export function emitEvent<T = undefined>(
  host: EventTarget,
  name: string,
  detail?: T,
  options: BeEventOptions = {},
): CustomEvent<T> {
  const event = new CustomEvent<T>(name, {
    bubbles: options.bubbles ?? true,
    composed: options.composed ?? true,
    cancelable: options.cancelable ?? false,
    detail: detail as T,
  });
  host.dispatchEvent(event);
  return event;
}

/**
 * Dispatches a cancelable `be-*` event for controlled-state (Flux-friendly)
 * components. Returns `true` if the transition is allowed to proceed, or
 * `false` if a listener called `event.preventDefault()`.
 */
export function emitCancelableEvent<T = undefined>(
  host: EventTarget,
  name: string,
  detail?: T,
  options: Omit<BeEventOptions, 'cancelable'> = {},
): boolean {
  const event = emitEvent<T>(host, name, detail, {
    ...options,
    cancelable: true,
  });
  return !event.defaultPrevented;
}
