import type { ReactiveController, ReactiveControllerHost } from 'lit';
import {
  Virtualizer,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  type VirtualItem,
  type VirtualizerOptions,
} from '@tanstack/virtual-core';

export interface VirtualizerControllerConfig {
  getCount: () => number;
  getScrollElement: () => HTMLElement | null;
  estimateSize: (index: number) => number;
  overscan?: number;
  getItemKey?: (index: number) => string | number;
}

/**
 * Lightweight Lit `ReactiveController` wrapping `@tanstack/virtual-core`.
 * Shared by `<be-data-table>` and `<be-log-viewer>`.
 */
export class VirtualizerController implements ReactiveController {
  private readonly host: ReactiveControllerHost;
  private readonly config: VirtualizerControllerConfig;
  private virtualizer: Virtualizer<HTMLElement, Element> | null = null;
  private cleanup: (() => void) | undefined;

  constructor(host: ReactiveControllerHost, config: VirtualizerControllerConfig) {
    this.host = host;
    this.config = config;
    host.addController(this);
  }

  private buildOptions(): VirtualizerOptions<HTMLElement, Element> {
    return {
      count: this.config.getCount(),
      getScrollElement: this.config.getScrollElement,
      estimateSize: this.config.estimateSize,
      overscan: this.config.overscan ?? 8,
      getItemKey: this.config.getItemKey,
      scrollToFn: elementScroll,
      observeElementRect,
      observeElementOffset,
      onChange: () => {
        this.host.requestUpdate();
      },
    };
  }

  hostConnected(): void {
    this.virtualizer = new Virtualizer(this.buildOptions());
  }

  hostUpdated(): void {
    if (!this.virtualizer) {
      this.virtualizer = new Virtualizer(this.buildOptions());
    }
    this.virtualizer.setOptions(this.buildOptions());
    if (!this.cleanup && this.config.getScrollElement()) {
      this.cleanup = this.virtualizer._didMount();
    }
    this.virtualizer._willUpdate();
  }

  hostDisconnected(): void {
    this.cleanup?.();
    this.cleanup = undefined;
  }

  getVirtualItems(): VirtualItem[] {
    return this.virtualizer?.getVirtualItems() ?? [];
  }

  getTotalSize(): number {
    return this.virtualizer?.getTotalSize() ?? 0;
  }

  measure(): void {
    this.virtualizer?.measure();
  }

  measureElement(el: Element | null | undefined): void {
    if (el) {
      this.virtualizer?.measureElement(el);
    }
  }

  scrollToIndex(index: number, options?: { align?: 'auto' | 'start' | 'center' | 'end' }): void {
    this.virtualizer?.scrollToIndex(index, options);
  }
}
