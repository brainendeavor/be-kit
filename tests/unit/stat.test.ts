import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/stat/index.js';
import type { BeStat, BeStatLayout } from '../../src/components/stat/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-stat>', () => {
  it('defaults to stacked layout and exposes semantic CSS parts', async () => {
    const stat = document.createElement('be-stat') as BeStat;
    stat.label = 'Query P99 Latency';
    stat.value = '18.4';
    stat.unit = 'ms';
    stat.delta = '-12%';
    stat.trend = 'down';
    stat.tone = 'success';
    document.body.appendChild(stat);
    await stat.updateComplete;

    expect(stat.layout).toBe<BeStatLayout>('stacked');
    expect(stat.getAttribute('layout')).toBe('stacked');

    const root = stat.shadowRoot!;
    expect(root.querySelector('[part="base"]')).not.toBeNull();
    expect(root.querySelector('[part="label"]')?.textContent).toBe('Query P99 Latency');
    expect(root.querySelector('[part="value"]')?.textContent).toBe('18.4');
    expect(root.querySelector('[part="unit"]')?.textContent).toBe('ms');
    const delta = root.querySelector('[part="delta"]');
    expect(delta?.getAttribute('data-tone')).toBe('success');
    expect(delta?.textContent).toContain('-12%');
    expect(delta?.textContent).toContain('▼');
  });

  it('reflects layout="horizontal" attribute for compact single-row strips', async () => {
    const stat = document.createElement('be-stat') as BeStat;
    stat.label = 'Active Tokens';
    stat.value = '4';
    stat.unit = 'total';
    stat.layout = 'horizontal';
    document.body.appendChild(stat);
    await stat.updateComplete;

    expect(stat.layout).toBe<BeStatLayout>('horizontal');
    expect(stat.getAttribute('layout')).toBe('horizontal');
    expect(stat.shadowRoot?.querySelector('[part="delta"]')).toBeNull();
    expect(stat.shadowRoot?.querySelector('[part="unit"]')?.textContent).toBe('total');
  });

  it('reads layout attribute from HTML markup', async () => {
    document.body.innerHTML = `
      <be-stat layout="horizontal" label="Errors" value="0" delta="0%" trend="flat" tone="neutral"></be-stat>
    `;
    const stat = document.querySelector('be-stat') as BeStat;
    await stat.updateComplete;

    expect(stat.layout).toBe<BeStatLayout>('horizontal');
    expect(stat.shadowRoot?.querySelector('[part="delta"]')?.textContent).toContain('•');
  });
});
