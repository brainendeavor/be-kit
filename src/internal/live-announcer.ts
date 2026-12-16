export type AnnouncePoliteness = 'polite' | 'assertive';

export interface AnnounceOptions {
  /**
   * Minimum debounce window in milliseconds before updating the live region.
   * Defaults to `150` for polite announcements (preventing spam in streaming
   * consoles) and `0` for assertive announcements.
   */
  debounceMs?: number;
}

const SR_ONLY_STYLES =
  'position:fixed;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';

class BeLiveAnnouncer {
  private container: HTMLDivElement | null = null;
  private politeEl: HTMLDivElement | null = null;
  private assertiveEl: HTMLDivElement | null = null;
  private timers: Partial<Record<AnnouncePoliteness, ReturnType<typeof setTimeout>>> = {};

  private ensureRegions(): void {
    if (typeof document === 'undefined') return;
    if (this.container && this.container.isConnected) return;

    const container = document.createElement('div');
    container.setAttribute('data-be-live-announcer', '');
    container.setAttribute('style', SR_ONLY_STYLES);

    const polite = document.createElement('div');
    polite.setAttribute('role', 'status');
    polite.setAttribute('aria-live', 'polite');
    polite.setAttribute('aria-atomic', 'true');

    const assertive = document.createElement('div');
    assertive.setAttribute('role', 'alert');
    assertive.setAttribute('aria-live', 'assertive');
    assertive.setAttribute('aria-atomic', 'true');

    container.append(polite, assertive);
    document.body.append(container);

    this.container = container;
    this.politeEl = polite;
    this.assertiveEl = assertive;
  }

  announce(
    message: string,
    politeness: AnnouncePoliteness = 'polite',
    options: AnnounceOptions = {},
  ): void {
    const trimmed = message.trim();
    if (!trimmed || typeof document === 'undefined') return;

    this.ensureRegions();
    const region = politeness === 'assertive' ? this.assertiveEl : this.politeEl;
    if (!region) return;

    const debounceMs = options.debounceMs ?? (politeness === 'assertive' ? 0 : 150);

    const existingTimer = this.timers[politeness];
    if (existingTimer !== undefined) {
      clearTimeout(existingTimer);
    }

    const flush = () => {
      // Clear first so identical consecutive announcements are re-read by AT.
      region.textContent = '';
      queueMicrotask(() => {
        if (region.isConnected) {
          region.textContent = trimmed;
        }
      });
    };

    if (debounceMs <= 0) {
      flush();
    } else {
      this.timers[politeness] = setTimeout(flush, debounceMs);
    }
  }

  clear(): void {
    for (const key of Object.keys(this.timers) as AnnouncePoliteness[]) {
      const timer = this.timers[key];
      if (timer !== undefined) clearTimeout(timer);
    }
    this.timers = {};
    if (this.politeEl) this.politeEl.textContent = '';
    if (this.assertiveEl) this.assertiveEl.textContent = '';
  }

  destroy(): void {
    this.clear();
    this.container?.remove();
    this.container = null;
    this.politeEl = null;
    this.assertiveEl = null;
  }
}

const singleton = new BeLiveAnnouncer();

/**
 * Announces a message to assistive technologies via a shared, throttled
 * visually-hidden live region.
 */
export function announce(
  message: string,
  politeness: AnnouncePoliteness = 'polite',
  options?: AnnounceOptions,
): void {
  singleton.announce(message, politeness, options);
}

/** Clears any pending live-region announcements (useful in tests). */
export function clearLiveAnnouncer(): void {
  singleton.clear();
}

/** Removes the shared live-region DOM node (useful in test teardown). */
export function destroyLiveAnnouncer(): void {
  singleton.destroy();
}
