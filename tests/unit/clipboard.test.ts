import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyTextToClipboard } from '../../src/internal/clipboard.js';
import { destroyLiveAnnouncer } from '../../src/internal/live-announcer.js';
import '../../src/components/copy-button/index.js';
import '../../src/components/kv-list/index.js';
import '../../src/components/json-viewer/index.js';
import type { BeCopyButton, BeCopyDetail } from '../../src/components/copy-button/index.js';
import type { BeKvCopyDetail, BeKvItem } from '../../src/components/kv-list/index.js';
import type { BeJsonCopyDetail, BeJsonViewer } from '../../src/components/json-viewer/index.js';

const origIsSecureContext = Object.getOwnPropertyDescriptor(window, 'isSecureContext');
const origClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
const origExecCommand = Object.getOwnPropertyDescriptor(document, 'execCommand');

function setSecureContext(value: boolean): void {
  Object.defineProperty(window, 'isSecureContext', {
    configurable: true,
    value,
  });
}

function setClipboard(value: unknown): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value,
  });
}

function setExecCommand(fn: ((commandId: string) => boolean) | undefined): void {
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    writable: true,
    value: fn,
  });
}

afterEach(() => {
  document.body.innerHTML = '';
  destroyLiveAnnouncer();

  if (origIsSecureContext) {
    Object.defineProperty(window, 'isSecureContext', origIsSecureContext);
  }
  if (origClipboard) {
    Object.defineProperty(navigator, 'clipboard', origClipboard);
  } else {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
  if (origExecCommand) {
    Object.defineProperty(document, 'execCommand', origExecCommand);
  } else {
    Reflect.deleteProperty(document, 'execCommand');
  }
  vi.restoreAllMocks();
});

describe('copyTextToClipboard()', () => {
  it('returns false for empty text without touching clipboard APIs', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setSecureContext(true);
    setClipboard({ writeText });

    expect(await copyTextToClipboard('')).toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('uses navigator.clipboard.writeText in a secure context', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const execCommand = vi.fn().mockReturnValue(true);
    setSecureContext(true);
    setClipboard({ writeText });
    setExecCommand(execCommand);

    expect(await copyTextToClipboard('trace-123')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('trace-123');
    expect(execCommand).not.toHaveBeenCalled();
  });

  it('falls back to off-screen textarea + execCommand("copy") on non-HTTPS origins', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    let capturedTextareaValue = '';
    const execCommand = vi.fn((cmd: string) => {
      const ta = document.body.querySelector('textarea');
      capturedTextareaValue = ta?.value ?? '';
      return cmd === 'copy' && ta?.readOnly === true;
    });

    setSecureContext(false);
    setClipboard({ writeText });
    setExecCommand(execCommand);

    expect(await copyTextToClipboard('http-lan-copy')).toBe(true);
    expect(writeText).not.toHaveBeenCalled();
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(capturedTextareaValue).toBe('http-lan-copy');
    // Temporary textarea must be cleaned up
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('falls back to execCommand("copy") when navigator.clipboard.writeText rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    const execCommand = vi.fn().mockReturnValue(true);

    setSecureContext(true);
    setClipboard({ writeText });
    setExecCommand(execCommand);

    expect(await copyTextToClipboard('fallback-after-reject')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('fallback-after-reject');
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(document.body.querySelector('textarea')).toBeNull();
  });

  it('returns false when both Clipboard API and execCommand fail', async () => {
    setSecureContext(false);
    setClipboard(undefined);
    setExecCommand(vi.fn().mockReturnValue(false));

    expect(await copyTextToClipboard('will-fail')).toBe(false);
    expect(document.body.querySelector('textarea')).toBeNull();
  });
});

describe('Clipboard components gate copied state and events on actual success', () => {
  it('<be-copy-button> uses fallback on HTTP and does not report success when copy fails', async () => {
    setSecureContext(false);
    setClipboard(undefined);
    setExecCommand(vi.fn().mockReturnValue(false));

    const el = document.createElement('be-copy-button') as BeCopyButton;
    el.value = 'secret-token';
    document.body.appendChild(el);
    await el.updateComplete;

    const events: BeCopyDetail[] = [];
    el.addEventListener('be-copy', (e) => events.push((e as CustomEvent<BeCopyDetail>).detail));

    const btn = el.shadowRoot?.querySelector<HTMLButtonElement>('button')!;
    btn.click();
    await new Promise((r) => setTimeout(r, 10));
    await el.updateComplete;

    expect(events).toHaveLength(0);
    expect(btn.getAttribute('data-copied')).toBe('false');

    // Now succeed via execCommand fallback
    setExecCommand(vi.fn().mockReturnValue(true));
    btn.click();
    await new Promise((r) => setTimeout(r, 10));
    await el.updateComplete;

    expect(events).toEqual([{ value: 'secret-token' }]);
    expect(btn.getAttribute('data-copied')).toBe('true');
  });

  it('<be-kv-item> uses fallback on HTTP and does not report success when copy fails', async () => {
    setSecureContext(false);
    setClipboard(undefined);
    setExecCommand(vi.fn().mockReturnValue(false));

    const item = document.createElement('be-kv-item') as BeKvItem;
    item.label = 'Span ID';
    item.value = 'sp_999';
    item.copyable = true;
    document.body.appendChild(item);
    await item.updateComplete;

    const events: BeKvCopyDetail[] = [];
    item.addEventListener('be-copy', (e) => events.push((e as CustomEvent<BeKvCopyDetail>).detail));

    const btn = item.shadowRoot?.querySelector<HTMLButtonElement>('[part="copy-button"]')!;
    btn.click();
    await new Promise((r) => setTimeout(r, 10));
    await item.updateComplete;

    expect(events).toHaveLength(0);
    expect(btn.getAttribute('data-copied')).toBe('false');

    setExecCommand(vi.fn().mockReturnValue(true));
    btn.click();
    await new Promise((r) => setTimeout(r, 10));
    await item.updateComplete;

    expect(events).toEqual([{ label: 'Span ID', value: 'sp_999' }]);
    expect(btn.getAttribute('data-copied')).toBe('true');
  });

  it('<be-json-viewer> path copy gates be-copy on clipboard success and supports HTTP fallback', async () => {
    setSecureContext(false);
    setClipboard(undefined);
    setExecCommand(vi.fn().mockReturnValue(false));

    const viewer = document.createElement('be-json-viewer') as BeJsonViewer;
    viewer.data = { ok: true };
    document.body.appendChild(viewer);
    await viewer.updateComplete;

    const events: BeJsonCopyDetail[] = [];
    viewer.addEventListener('be-copy', (e) =>
      events.push((e as CustomEvent<BeJsonCopyDetail>).detail),
    );

    const pathBtn = viewer.shadowRoot?.querySelector<HTMLButtonElement>('.path-btn')!;
    pathBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    await viewer.updateComplete;

    expect(events).toHaveLength(0);
    expect(pathBtn.textContent?.trim()).toBe('.');

    setExecCommand(vi.fn().mockReturnValue(true));
    pathBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    await viewer.updateComplete;

    expect(events).toHaveLength(1);
    expect(events[0]?.path).toBe('.');
    expect(pathBtn.textContent?.trim()).toBe('Copied');
  });
});
