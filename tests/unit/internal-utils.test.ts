import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHROME_ICONS,
  announce,
  createUniqueId,
  defineElement,
  destroyLiveAnnouncer,
  emitCancelableEvent,
  emitEvent,
  forwardHostAria,
  getChromeIconSvgString,
} from '../../src/internal/index.js';

describe('Shared internal & accessibility utilities', () => {
  afterEach(() => {
    destroyLiveAnnouncer();
  });

  it('emits composed bubbling events and honors preventDefault on cancelable events', () => {
    const target = document.createElement('div');
    let received: string | undefined;

    target.addEventListener('be-change', (e) => {
      received = (e as CustomEvent<{ value: string }>).detail.value;
    });

    const ev = emitEvent(target, 'be-change', { value: 'hello' });
    expect(ev.bubbles).toBe(true);
    expect(ev.composed).toBe(true);
    expect(received).toBe('hello');

    // Unprevented cancelable event returns true
    expect(emitCancelableEvent(target, 'be-request-close', { reason: 'escape' })).toBe(true);

    // Prevented cancelable event returns false (Flux controlled-state interop)
    target.addEventListener('be-request-close', (e) => e.preventDefault());
    expect(emitCancelableEvent(target, 'be-request-close', { reason: 'escape' })).toBe(false);
  });

  it('registers elements idempotently via defineElement', () => {
    class DummyEl extends HTMLElement {}
    const tag = `be-test-${createUniqueId('el')}`;
    expect(defineElement(tag, DummyEl)).toBe(true);
    expect(defineElement(tag, DummyEl)).toBe(false);
  });

  it('forwards host ARIA attributes to inner target and strips host duplicates', () => {
    const host = document.createElement('div');
    const inner = document.createElement('button');
    host.setAttribute('aria-label', 'Close dialog');

    forwardHostAria(host, inner);
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(inner.getAttribute('aria-label')).toBe('Close dialog');
  });

  it('provides inline chrome SVGs for internal component UI', () => {
    expect(Object.keys(CHROME_ICONS).length).toBeGreaterThanOrEqual(18);
    const svg = getChromeIconSvgString('search', 18);
    expect(svg).toContain('width="18"');
    expect(svg).toContain('aria-hidden="true"');
  });

  it('throttles polite LiveAnnouncer messages and announces assertive immediately', async () => {
    vi.useFakeTimers();
    announce('Tick 1', 'polite', { debounceMs: 100 });
    announce('Tick 2', 'polite', { debounceMs: 100 });

    const region = document.querySelector('[data-be-live-announcer] [aria-live="polite"]');
    expect(region).not.toBeNull();
    expect(region?.textContent).toBe('');

    vi.advanceTimersByTime(100);
    await Promise.resolve();
    expect(region?.textContent).toBe('Tick 2');

    announce('Critical alert', 'assertive');
    await Promise.resolve();
    const assertive = document.querySelector('[data-be-live-announcer] [aria-live="assertive"]');
    expect(assertive?.textContent).toBe('Critical alert');
    vi.useRealTimers();
  });
});
