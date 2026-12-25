import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/sparkline/index.js';
import type { BeSparkline } from '../../src/components/sparkline/index.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<be-sparkline>', () => {
  it('renders a line sparkline with area fill and accessible label by default', async () => {
    const el = document.createElement('be-sparkline') as BeSparkline;
    el.values = [12, 24, 18, 36, 30];
    el.label = 'CPU utilization';
    document.body.appendChild(el);
    await el.updateComplete;

    const root = el.shadowRoot!;
    const svgEl = root.querySelector('svg[part="svg"]');
    expect(svgEl?.getAttribute('role')).toBe('img');
    expect(svgEl?.getAttribute('aria-label')).toBe('CPU utilization');
    expect(root.querySelector('polyline[part="line"]')).not.toBeNull();
    expect(root.querySelector('polygon[part="area"]')).not.toBeNull();
    expect(root.querySelector('circle[part="last-dot"]')).toBeNull();
  });

  it('supports show-last-dot, reference-value, and explicit min/max bounds', async () => {
    const el = document.createElement('be-sparkline') as BeSparkline;
    el.values = [20, 40, 60];
    el.min = 0;
    el.max = 100;
    el.referenceValue = 50;
    el.showLastDot = true;
    el.fill = false;
    document.body.appendChild(el);
    await el.updateComplete;

    const root = el.shadowRoot!;
    expect(root.querySelector('polygon[part="area"]')).toBeNull();
    const ref = root.querySelector('line[part="reference"]');
    expect(ref).not.toBeNull();
    // 50 is midpoint of [0, 100] -> y = 16.0 for default height 32
    expect(ref?.getAttribute('y1')).toBe('16.0');
    const dot = root.querySelector('circle[part="last-dot"]');
    expect(dot).not.toBeNull();
    expect(dot?.getAttribute('cx')).toBe('138.0');
  });

  it('renders bar variant with one rect per datum', async () => {
    const el = document.createElement('be-sparkline') as BeSparkline;
    el.variant = 'bar';
    el.values = [10, 40, 25, 80, 60];
    document.body.appendChild(el);
    await el.updateComplete;

    expect(el.getAttribute('variant')).toBe('bar');
    const bars = el.shadowRoot!.querySelectorAll('rect[part="bar"]');
    expect(bars.length).toBe(5);
    expect(el.shadowRoot!.querySelector('polyline[part="line"]')).toBeNull();
  });

  it('renders win-loss variant with semantic positive/negative fills and baseline', async () => {
    const el = document.createElement('be-sparkline') as BeSparkline;
    el.variant = 'win-loss';
    el.values = [10, -20, 0, 15];
    document.body.appendChild(el);
    await el.updateComplete;

    const root = el.shadowRoot!;
    const bars = root.querySelectorAll('rect[part="bar"]');
    expect(bars.length).toBe(4);
    expect(bars[0]?.getAttribute('fill')).toContain('--be-status-success');
    expect(bars[1]?.getAttribute('fill')).toContain('--be-status-danger');
    expect(bars[2]?.getAttribute('fill')).toContain('--be-border-strong');
    expect(bars[3]?.getAttribute('fill')).toContain('--be-status-success');
    expect(root.querySelector('line[part="reference"]')).not.toBeNull();
  });

  it('handles empty and single-point series gracefully and reflects inline attribute', async () => {
    const el = document.createElement('be-sparkline') as BeSparkline;
    el.inline = true;
    el.values = [];
    document.body.appendChild(el);
    await el.updateComplete;

    expect(el.hasAttribute('inline')).toBe(true);
    expect(el.shadowRoot!.querySelector('svg')?.children.length).toBe(0);

    el.values = [42];
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('circle[part="last-dot"]')).not.toBeNull();
  });
});
