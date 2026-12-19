import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../src/components/app-shell/index.js';
import '../../src/components/popover/index.js';
import '../../src/components/dialog/index.js';
import '../../src/components/segmented-control/index.js';
import '../../src/components/accordion/index.js';
import '../../src/components/breadcrumbs/index.js';
import '../../src/components/slider/index.js';
import '../../src/components/radio-group/index.js';
import '../../src/components/combobox/index.js';
import '../../src/components/stepper/index.js';
import '../../src/components/file-upload/index.js';

import type { BeAppShell } from '../../src/components/app-shell/index.js';
import type { BePopover } from '../../src/components/popover/index.js';
import type { BeDialog } from '../../src/components/dialog/index.js';
import type { BeSegmentedControl } from '../../src/components/segmented-control/index.js';
import type { BeAccordion, BeDisclosure } from '../../src/components/accordion/index.js';
import type { BeSlider } from '../../src/components/slider/index.js';
import type { BeRadioGroup } from '../../src/components/radio-group/index.js';
import type { BeCombobox, BeComboboxChangeDetail } from '../../src/components/combobox/index.js';
import type { BeStepper } from '../../src/components/stepper/index.js';
import type { BeFileUpload, BeFilesChangeDetail } from '../../src/components/file-upload/index.js';

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('Phase 2 layout & overlay upgrades', () => {
  it('<be-app-shell hide-sidebar> omits sidebar and toggle button', async () => {
    const shell = document.createElement('be-app-shell') as BeAppShell;
    shell.hideSidebar = true;
    document.body.appendChild(shell);
    await shell.updateComplete;

    expect(shell.shadowRoot?.querySelector('aside.sidebar')).toBeNull();
    expect(shell.shadowRoot?.querySelector('button.toggle')).toBeNull();
  });

  it('<be-popover trigger="hover"> opens on hover, closes after delay, and pins on click', async () => {
    vi.useFakeTimers();
    const pop = document.createElement('be-popover') as BePopover;
    pop.trigger = 'hover';
    pop.hoverDelay = 50;
    pop.closeDelay = 100;
    pop.innerHTML = '<button slot="trigger">Info</button><div>Details</div>';
    document.body.appendChild(pop);
    await pop.updateComplete;

    const triggerWrap = pop.shadowRoot?.querySelector<HTMLElement>('.trigger-wrap');
    triggerWrap?.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(60);
    expect(pop.open).toBe(true);

    triggerWrap?.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(110);
    expect(pop.open).toBe(false);

    // Click pins it open
    triggerWrap?.click();
    expect(pop.open).toBe(true);
    triggerWrap?.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(200);
    expect(pop.open).toBe(true);
  });

  it('<be-dialog size="xl" maximizable> toggles maximized state', async () => {
    const dlg = document.createElement('be-dialog') as BeDialog;
    dlg.heading = 'Dossier';
    dlg.size = 'xl';
    dlg.maximizable = true;
    dlg.open = true;
    document.body.appendChild(dlg);
    await dlg.updateComplete;

    const maxBtn = dlg.shadowRoot?.querySelector<HTMLButtonElement>(
      'button[aria-label="Maximize dialog"]',
    );
    expect(maxBtn).toBeTruthy();
    maxBtn?.click();
    await dlg.updateComplete;
    expect(dlg.maximized).toBe(true);
  });
});

describe('Phase 2b & Phase 3 new primitives', () => {
  it('<be-segmented-control> supports click and arrow-key selection', async () => {
    const sc = document.createElement('be-segmented-control') as BeSegmentedControl;
    sc.value = 'all';
    sc.innerHTML = `
      <be-segment value="all" count="12">All</be-segment>
      <be-segment value="draft" count="3">Draft</be-segment>
    `;
    document.body.appendChild(sc);
    await sc.updateComplete;

    const base = sc.shadowRoot?.querySelector<HTMLElement>('.base');
    base?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await sc.updateComplete;
    expect(sc.value).toBe('draft');
  });

  it('<be-accordion> coordinates single-open and expandAll/collapseAll', async () => {
    const acc = document.createElement('be-accordion') as BeAccordion;
    acc.multiple = false;
    acc.innerHTML = `
      <be-disclosure heading="First" open>Body 1</be-disclosure>
      <be-disclosure heading="Second">Body 2</be-disclosure>
    `;
    document.body.appendChild(acc);
    await acc.updateComplete;

    const [d1, d2] = Array.from(acc.querySelectorAll<BeDisclosure>('be-disclosure'));
    await d1!.updateComplete;
    await d2!.updateComplete;

    d2!.shadowRoot?.querySelector<HTMLButtonElement>('button.trigger')?.click();
    await d1!.updateComplete;
    await d2!.updateComplete;
    expect(d2!.open).toBe(true);
    expect(d1!.open).toBe(false);

    acc.expandAll();
    expect(d1!.open).toBe(true);
    expect(d2!.open).toBe(true);

    acc.collapseAll();
    expect(d1!.open).toBe(false);
    expect(d2!.open).toBe(false);
  });

  it('<be-breadcrumbs> renders accessible nav landmark and current page', async () => {
    const bc = document.createElement('be-breadcrumbs');
    bc.innerHTML = `
      <be-breadcrumb-item href="/admin">Collections</be-breadcrumb-item>
      <be-breadcrumb-item current>Posts</be-breadcrumb-item>
    `;
    document.body.appendChild(bc);
    const items = Array.from(bc.querySelectorAll('be-breadcrumb-item'));
    await Promise.all(items.map((i) => (i as unknown as { updateComplete: Promise<boolean> }).updateComplete));

    expect(bc.shadowRoot?.querySelector('nav[aria-label="Breadcrumb"]')).toBeTruthy();
    expect(items[0]?.shadowRoot?.querySelector('a')?.getAttribute('href')).toBe('/admin');
    expect(items[1]?.shadowRoot?.querySelector('[aria-current="page"]')).toBeTruthy();
  });

  it('<be-slider> updates value and emits be-input / be-change', async () => {
    const slider = document.createElement('be-slider') as BeSlider;
    slider.label = 'Rigor';
    slider.min = 1;
    slider.max = 5;
    slider.step = 0.5;
    slider.value = 3;
    document.body.appendChild(slider);
    await slider.updateComplete;

    let changedVal = 0;
    slider.addEventListener('be-change', (e) => {
      changedVal = (e as CustomEvent<{ value: number }>).detail.value;
    });

    const input = slider.shadowRoot?.querySelector<HTMLInputElement>('input[type="range"]')!;
    input.value = '4.5';
    input.dispatchEvent(new Event('change'));
    await slider.updateComplete;
    expect(slider.value).toBe(4.5);
    expect(changedVal).toBe(4.5);
  });

  it('<be-radio-group variant="card"> selects via click and ArrowDown', async () => {
    const rg = document.createElement('be-radio-group') as BeRadioGroup;
    rg.label = 'Editor Format';
    rg.variant = 'card';
    rg.value = 'markdown';
    rg.innerHTML = `
      <be-radio value="markdown" description="Light markdown">Markdown</be-radio>
      <be-radio value="richtext" description="WYSIWYG">Rich Text</be-radio>
    `;
    document.body.appendChild(rg);
    await rg.updateComplete;

    const group = rg.shadowRoot?.querySelector<HTMLElement>('.group');
    group?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await rg.updateComplete;
    expect(rg.value).toBe('richtext');
  });

  it('<be-combobox multiple> filters options, selects chips, and removes chips', async () => {
    const cb = document.createElement('be-combobox') as BeCombobox;
    cb.multiple = true;
    cb.options = ['Seed', 'Series A', 'Series B'];
    const events: BeComboboxChangeDetail[] = [];
    cb.addEventListener('be-change', (e) => {
      events.push((e as CustomEvent<BeComboboxChangeDetail>).detail);
    });
    document.body.appendChild(cb);
    await cb.updateComplete;

    const input = cb.shadowRoot?.querySelector<HTMLInputElement>('input')!;
    input.dispatchEvent(new Event('focus'));
    await cb.updateComplete;

    const opts = cb.shadowRoot?.querySelectorAll<HTMLButtonElement>('.option');
    expect(opts?.length).toBe(3);
    opts?.[0]?.click();
    await cb.updateComplete;
    expect(cb.values).toEqual(['Seed']);
    expect(cb.shadowRoot?.querySelectorAll('.chip').length).toBe(1);

    // Backspace pops last chip when query is empty
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    await cb.updateComplete;
    expect(cb.values).toEqual([]);
    expect(events.at(-1)?.values).toEqual([]);
  });

  it('<be-stepper> enforces linear mode and emits be-step-change', async () => {
    const stepper = document.createElement('be-stepper') as BeStepper;
    stepper.active = 1;
    stepper.linear = true;
    stepper.innerHTML = `
      <be-step value="bull" label="Bull"></be-step>
      <be-step value="bear" label="Bear"></be-step>
      <be-step value="verdict" label="Verdict"></be-step>
    `;
    document.body.appendChild(stepper);
    await stepper.updateComplete;

    const steps = Array.from(stepper.querySelectorAll('be-step'));
    // Clicking step 2 (ahead) is blocked in linear mode
    steps[2]?.click();
    await stepper.updateComplete;
    expect(stepper.active).toBe(1);

    // Clicking step 0 (previous) succeeds
    steps[0]?.click();
    await stepper.updateComplete;
    expect(stepper.active).toBe(0);
  });

  it('<be-file-upload> validates maxSize and emits be-files-change', async () => {
    const fu = document.createElement('be-file-upload') as BeFileUpload;
    fu.maxSize = 10;
    fu.multiple = true;
    const events: BeFilesChangeDetail[] = [];
    fu.addEventListener('be-files-change', (e) => {
      events.push((e as CustomEvent<BeFilesChangeDetail>).detail);
    });
    document.body.appendChild(fu);
    await fu.updateComplete;

    const small = new File(['hello'], 'small.txt', { type: 'text/plain' });
    const big = new File(['0123456789abcdef'], 'big.txt', { type: 'text/plain' });

    const dropzone = fu.shadowRoot?.querySelector<HTMLButtonElement>('.dropzone')!;
    const dropEvent = new Event('drop') as unknown as DragEvent;
    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { files: [small, big] },
    });
    dropzone.dispatchEvent(dropEvent);
    await fu.updateComplete;

    expect(events.length).toBe(1);
    expect(events[0]?.files.map((f) => f.name)).toEqual(['small.txt']);
    expect(events[0]?.rejected.map((r) => r.file.name)).toEqual(['big.txt']);
  });
});
