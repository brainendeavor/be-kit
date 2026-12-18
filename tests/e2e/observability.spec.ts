import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 3.5 — Developer & Observability Pack', () => {
  test('opens <be-command-palette>, filters fuzzily, and executes via keyboard', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    await page.locator('#open-palette-btn').click();
    const search = page.getByRole('combobox', { name: 'Search commands' });
    await expect(search).toBeFocused();

    await search.fill('csv');
    await expect(page.getByRole('option', { name: /Export Table as CSV/i })).toBeVisible();
    await page.keyboard.press('Enter');

    await expect(page.locator('#obs-status')).toContainText('command=export-csv');
  });

  test('resizes <be-split-pane> via keyboard and interacts with <be-code-block> and <be-waterfall>', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const divider = page.locator('#demo-split').getByRole('separator');
    await divider.focus();
    await expect(divider).toHaveAttribute('aria-valuenow', '48');

    await page.keyboard.press('ArrowRight');
    await expect(divider).toHaveAttribute('aria-valuenow', '53');

    // Toggle word wrap & click copy in <be-code-block>
    const codeBlock = page.locator('#demo-code');
    const wrapBtn = codeBlock.getByRole('button', { name: 'Wrap' });
    await wrapBtn.click();
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
    await codeBlock.getByRole('button', { name: /Copy to clipboard/i }).click();
    await expect(codeBlock.getByRole('button', { name: 'Copied' })).toBeVisible();

    // Click span in <be-waterfall>
    await page.locator('#demo-waterfall').getByRole('button', { name: /pg\.query/i }).click();
    await expect(page.locator('#obs-status')).toContainText('span=sp-3');
  });

  test('auto-pauses <be-log-viewer> on upward scroll and restores via Resume tail pill', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const logViewer = page.locator('#demo-logs');
    const viewport = logViewer.locator('.viewport');

    // Ensure initial tail scrolled down, then scroll upward to trigger auto-pause
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await viewport.evaluate((el) => {
      el.scrollTop = 0;
    });
    const resumePill = logViewer.getByRole('button', { name: 'Resume tail' });
    await expect(resumePill).toBeVisible();

    // Click Resume tail -> hides pill and scrolls to bottom
    await resumePill.click();
    await expect(resumePill).toBeHidden();

    // Filter by error level
    await logViewer.getByLabel('Log severity filter').selectOption('error');
    await expect(logViewer.locator('.lvl').first()).toHaveText('error');
  });

  test('renders <be-page-header> and copies from <be-kv-list> / <be-kv-item>', async ({ page }) => {
    await page.goto('/playground.html');

    const header = page.locator('#demo-page-header');
    await expect(header.locator('[part="heading"]')).toHaveText('Query Inspector');
    await expect(header.locator('[part="subtitle"]')).toContainText('Live execution telemetry');
    await expect(header.locator('[slot="prefix"]')).toHaveText('SQL');
    await expect(header.locator('[slot="actions"]')).toContainText('Inspect Plan');

    const kvList = page.locator('#demo-kv-list');
    const traceItem = kvList.locator('be-kv-item').first();
    await expect(traceItem.locator('[part="label"]')).toHaveText('Trace ID');
    await expect(traceItem.locator('[part="value"]')).toHaveText('tr_94f81a2b00c1');

    const copyBtn = traceItem.locator('[part="copy-button"]');
    await copyBtn.click();
    await expect(copyBtn).toHaveAttribute('data-copied', 'true');
  });

  test('resizes panels with <be-resize-handle> and queries JSON with <be-json-viewer>', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    // <be-resize-handle> keyboard + double-click reset on left boundary
    const leftPane = page.locator('#demo-pane-left');
    const leftHandle = page.locator('#demo-resize-left').getByRole('separator');
    const initialWidth = await leftPane.evaluate((el) => Math.round(el.getBoundingClientRect().width));
    expect(initialWidth).toBe(180);

    await leftHandle.focus();
    await page.keyboard.press('ArrowRight');
    const widened = await leftPane.evaluate((el) => Math.round(el.getBoundingClientRect().width));
    expect(widened).toBeGreaterThan(initialWidth);

    await leftHandle.dblclick();
    const resetWidth = await leftPane.evaluate((el) => Math.round(el.getBoundingClientRect().width));
    expect(resetWidth).toBe(180);

    // <be-json-viewer> Option 1B toolbar + jq-lite filtering & Raw/Tree toggle
    const viewer = page.locator('#demo-json-viewer');
    await expect(viewer.locator('[part="mode-switch"]')).toBeVisible();
    await expect(viewer.locator('[part="tree"] [part="tree-actions"]')).toBeVisible();

    const queryInput = viewer.locator('[part="query-input"]');
    await queryInput.fill('.spans[] | select(.ms > 20) | .name');
    await expect(viewer.locator('[part="body"]')).toContainText('http.request');
    await expect(viewer.locator('[part="body"]')).toContainText('pg.query');
    await expect(viewer.locator('[part="body"]')).not.toContainText('cache.set');

    // Switch to Raw mode -> tree-actions disappears with tree
    await viewer.getByRole('button', { name: 'Raw' }).click();
    await expect(viewer.locator('[part="raw"]')).toBeVisible();
    await expect(viewer.locator('[part="tree-actions"]')).toHaveCount(0);
    await expect(viewer.locator('[part="raw"] .tok-string').first()).toBeVisible();
  });

  test('cascades nested <be-frame> collapse/expand and selects nodes in <be-flow>', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const rootFrame = page.locator('#demo-frame-root');
    const podFrame = page.locator('#demo-frame-pod');
    await expect(podFrame).toHaveAttribute('open', '');

    await rootFrame.getByRole('button', { name: 'Collapse nested' }).click();
    await expect(podFrame).not.toHaveAttribute('open', '');

    await rootFrame.getByRole('button', { name: 'Expand nested' }).click();
    await expect(podFrame).toHaveAttribute('open', '');

    const flow = page.locator('#demo-flow');
    await flow.locator('[part="node"][data-node-id="pg"]').click();
    await expect(page.locator('#obs-status')).toContainText('flow-node=pg');
    await expect(flow.locator('[part="node"][data-node-id="pg"]')).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  test('passes axe-core audit on Observability Pack in light and dark modes', async ({ page }) => {
    await page.goto('/playground.html');

    for (const mode of ['light', 'dark'] as const) {
      await page.selectOption('#mode-select', mode);
      await page.waitForTimeout(200);
      const results = await new AxeBuilder({ page })
        .include('section[aria-labelledby="phase35-heading"]')
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe, `Observability violations in ${mode} mode`).toEqual([]);
    }
  });
});
