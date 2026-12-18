import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/resize-handle/index.js';
import '../../src/components/app-shell/index.js';
import '../../src/components/drawer/index.js';
import type { BeAppShell, BeSidebarResizeDetail } from '../../src/components/app-shell/index.js';
import type { BeDrawer, BeDrawerResizeDetail } from '../../src/components/drawer/index.js';
import type {
  BeResizeDetail,
  BeResizeEndDetail,
  BeResizeHandle,
  BeResizeStartDetail,
} from '../../src/components/resize-handle/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-resize-handle>', () => {
  it('resizes previous sibling via keyboard arrows, clamps min/max, and resets on Enter', async () => {
    const wrap = document.createElement('div');
    const left = document.createElement('div');
    left.style.width = '200px';
    const handle = document.createElement('be-resize-handle') as BeResizeHandle;
    handle.value = 200;
    handle.min = 150;
    handle.max = 300;
    handle.step = 20;
    handle.defaultSize = 200;

    wrap.append(left, handle);
    document.body.appendChild(wrap);
    await handle.updateComplete;

    const starts: BeResizeStartDetail[] = [];
    const moves: BeResizeDetail[] = [];
    const ends: BeResizeEndDetail[] = [];
    handle.addEventListener('be-resize-start', (e) =>
      starts.push((e as CustomEvent<BeResizeStartDetail>).detail),
    );
    handle.addEventListener('be-resize', (e) =>
      moves.push((e as CustomEvent<BeResizeDetail>).detail),
    );
    handle.addEventListener('be-resize-end', (e) =>
      ends.push((e as CustomEvent<BeResizeEndDetail>).detail),
    );

    const sep = handle.shadowRoot?.querySelector<HTMLElement>('[part="handle"]')!;
    expect(sep.getAttribute('role')).toBe('separator');
    expect(sep.getAttribute('aria-valuenow')).toBe('200');

    // ArrowRight grows by step (20)
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await handle.updateComplete;
    expect(left.style.width).toBe('220px');
    expect(handle.value).toBe(220);
    expect(starts).toHaveLength(1);
    expect(moves[0]).toEqual({ size: 220, delta: 20, orientation: 'vertical' });
    expect(ends[0]).toEqual({ size: 220, orientation: 'vertical' });

    // Shift+ArrowLeft shrinks by fine step (4)
    sep.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }),
    );
    await handle.updateComplete;
    expect(left.style.width).toBe('216px');

    // End jumps to max (300)
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await handle.updateComplete;
    expect(left.style.width).toBe('300px');

    // Home jumps to min (150)
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await handle.updateComplete;
    expect(left.style.width).toBe('150px');

    // Enter resets to defaultSize (200)
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await handle.updateComplete;
    expect(left.style.width).toBe('200px');
  });

  it('inverts direction automatically for target="next" and updates css-var when configured', async () => {
    const wrap = document.createElement('div');
    const handle = document.createElement('be-resize-handle') as BeResizeHandle;
    handle.target = 'next';
    handle.cssVar = '--panel-w';
    handle.value = 240;
    handle.min = 120;
    handle.max = 400;
    handle.step = 20;
    const right = document.createElement('div');

    wrap.append(handle, right);
    document.body.appendChild(wrap);
    await handle.updateComplete;

    const sep = handle.shadowRoot?.querySelector<HTMLElement>('[part="handle"]')!;
    // For target="next" (edge="start"), ArrowLeft widens the right-side panel!
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await handle.updateComplete;
    expect(right.style.getPropertyValue('--panel-w')).toBe('260px');
  });

  it('honors cancelable be-resize preventDefault() and disabled attribute', async () => {
    const wrap = document.createElement('div');
    const panel = document.createElement('div');
    const handle = document.createElement('be-resize-handle') as BeResizeHandle;
    handle.value = 200;
    wrap.append(panel, handle);
    document.body.appendChild(wrap);
    await handle.updateComplete;

    handle.addEventListener('be-resize', (e) => e.preventDefault(), { once: true });
    const sep = handle.shadowRoot?.querySelector<HTMLElement>('[part="handle"]')!;
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await handle.updateComplete;
    expect(handle.value).toBe(200);
    expect(panel.style.width).toBe('');

    handle.disabled = true;
    await handle.updateComplete;
    expect(sep.getAttribute('tabindex')).toBe('-1');
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await handle.updateComplete;
    expect(handle.value).toBe(200);
  });
});

describe('<be-app-shell resizable-sidebar> and <be-drawer resizable>', () => {
  it('resizes <be-app-shell> sidebar via keyboard and emits be-sidebar-resize', async () => {
    const shell = document.createElement('be-app-shell') as BeAppShell;
    shell.resizableSidebar = true;
    document.body.appendChild(shell);
    await shell.updateComplete;

    const events: BeSidebarResizeDetail[] = [];
    shell.addEventListener('be-sidebar-resize', (e) =>
      events.push((e as CustomEvent<BeSidebarResizeDetail>).detail),
    );

    const resizer = shell.shadowRoot?.querySelector<HTMLElement>('[part="sidebar-resizer"]');
    expect(resizer).toBeTruthy();
    resizer?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await shell.updateComplete;

    expect(events).toEqual([{ width: 256 }]);
    expect(shell.style.getPropertyValue('--be-nav-width')).toBe('256px');
  });

  it('resizes <be-drawer> via keyboard and emits be-resize', async () => {
    const drawer = document.createElement('be-drawer') as BeDrawer;
    drawer.resizable = true;
    drawer.open = true;
    document.body.appendChild(drawer);
    await drawer.updateComplete;

    const events: BeDrawerResizeDetail[] = [];
    drawer.addEventListener('be-resize', (e) =>
      events.push((e as CustomEvent<BeDrawerResizeDetail>).detail),
    );

    const resizer = drawer.shadowRoot?.querySelector<HTMLElement>('[part="resizer"]');
    expect(resizer).toBeTruthy();
    // placement="right" -> ArrowLeft widens drawer
    resizer?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await drawer.updateComplete;

    expect(events).toEqual([{ width: 464 }]);
    expect(drawer.style.getPropertyValue('--be-drawer-width')).toBe('464px');
  });
});
