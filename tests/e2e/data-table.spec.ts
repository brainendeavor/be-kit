import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 3 — Killer <be-data-table>', () => {
  test('virtualizes 100,000 rows with constant DOM node count while scrolling', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const table = page.locator('#demo-table');
    await page.locator('#table-mode-100k').click();
    await expect(table).toContainText('100,000 rows');

    const viewport = table.locator('.viewport');
    const initialRenderedCount = await table.locator('.body-row').count();
    expect(initialRenderedCount).toBeGreaterThan(5);
    expect(initialRenderedCount).toBeLessThan(60);

    // Scroll deep into the 100k dataset
    await viewport.evaluate((el) => {
      el.scrollTop = 2_000_000;
    });
    await page.waitForTimeout(100);

    const scrolledRenderedCount = await table.locator('.body-row').count();
    expect(scrolledRenderedCount).toBeGreaterThan(5);
    expect(scrolledRenderedCount).toBeLessThan(60);
    // Verify rendered rows actually updated past req-000001
    await expect(table.locator('.body-row').first()).not.toContainText('req-000001');
  });

  test('supports sorting, filtering, expandable sub-rows, selection, and streaming scroll stability', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const table = page.locator('#demo-table');

    // Sort by P99 (ms)
    const p99Header = table.getByRole('button', { name: 'P99 (ms)' });
    await p99Header.click();
    await expect(table.locator('[role="columnheader"]', { hasText: 'P99 (ms)' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );

    // Filter by region select
    await table.getByLabel('Filter Region').selectOption('eu-central-1');
    await expect(table.locator('.chip', { hasText: 'eu-central-1' })).toBeVisible();

    // Clear filter chip
    await table.getByRole('button', { name: 'Clear filter Region' }).click();
    await expect(table.locator('.chip')).toHaveCount(0);

    // Expand first sub-row
    await table.locator('.expand-btn').first().click();
    await expect(table.locator('.sub-row').first()).toContainText('Trace payload');

    // Select first row & click row for activeRowId
    await table.locator('.body-row input[type="checkbox"]').first().check();
    await expect(table.locator('.bulk-bar')).toContainText('1 selected');
    await table.locator('.body-row').first().click();
    await expect(page.locator('#table-status')).toContainText('Active row:');

    // Simulate live streaming tick while preserving selection & active row
    const viewport = table.locator('.viewport');
    await viewport.evaluate((el) => {
      el.scrollTop = 240;
    });
    await page.locator('#table-stream-tick').click();
    await page.waitForTimeout(50);

    const scrollAfter = await viewport.evaluate((el) => el.scrollTop);
    expect(scrollAfter).toBe(240);
    await expect(table.locator('.bulk-bar')).toContainText('1 selected');
  });

  test('supports server-side pagination events and CSV / lazy Excel downloads', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const table = page.locator('#demo-table');

    // CSV download
    const csvDownloadPromise = page.waitForEvent('download');
    await table.getByRole('button', { name: 'Export CSV' }).click();
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toBe('be-kit-telemetry.csv');

    // Lazy-loaded Excel (.xlsx) download
    const xlsxDownloadPromise = page.waitForEvent('download');
    await table.getByRole('button', { name: 'Export Excel' }).click();
    const xlsxDownload = await xlsxDownloadPromise;
    expect(xlsxDownload.suggestedFilename()).toBe('be-kit-telemetry.xlsx');

    // Server mode pagination
    await page.locator('#table-mode-server').click();
    await expect(table).toContainText('Page 1 of 50');
    await table.getByRole('button', { name: 'Next' }).click();
    await expect(table).toContainText('Page 2 of 50');
    await expect(table.locator('.body-row').first()).toContainText('srv-00021');
  });

  test('supports fill mode, grow columns, active row accent bar, parts, and compact density row height sync', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/playground.html');

    const table = page.locator('#demo-table');

    // Verify exposed CSS parts
    await expect(table.locator('[part="toolbar"]')).toBeVisible();
    await expect(table.locator('[part="viewport"]')).toBeVisible();
    await expect(table.locator('[part="header"]')).toBeVisible();
    await expect(table.locator('[part="row"]').first()).toBeVisible();

    // Verify grow column ("Service", initial width 150) expands beyond 150px on wide viewport
    const serviceHeaderWidth = await table
      .locator('[role="columnheader"]', { hasText: 'Service' })
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(serviceHeaderWidth).toBeGreaterThan(160);

    // Click first row -> verify aria-current="true", data-active="true", and inset box-shadow
    const firstRow = table.locator('[part="row"]').first();
    await firstRow.click();
    await expect(firstRow).toHaveAttribute('data-active', 'true');
    await expect(firstRow).toHaveAttribute('aria-current', 'true');
    const activeShadow = await firstRow.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(activeShadow).toContain('inset');

    // Verify compact density syncs virtualizer height from 40px/row to 32px/row
    const comfortableHeight = await table
      .locator('.tbody')
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).height));
    await page.selectOption('#density-select', 'compact');
    await expect
      .poll(async () =>
        table.locator('.tbody').evaluate((el) => Number.parseFloat(getComputedStyle(el).height)),
      )
      .toBeLessThan(comfortableHeight);
    const compactHeight = await table
      .locator('.tbody')
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).height));
    expect(Math.round(compactHeight / comfortableHeight * 100)).toBe(80);

    // Verify fill attribute switches viewport from fixed height to flex-fill
    const fillViewportFlex = await table.evaluate((el) => {
      el.setAttribute('fill', '');
      const vp = el.shadowRoot!.querySelector<HTMLElement>('[part="viewport"]')!;
      const cs = getComputedStyle(vp);
      return { flexGrow: cs.flexGrow, minHeight: cs.minHeight };
    });
    expect(fillViewportFlex).toEqual({ flexGrow: '1', minHeight: '0px' });

    // Verify striped zebra rows + Shift+Click range selection + indeterminate select-all
    await expect(table).toHaveAttribute('striped', '');
    const checkboxes = table.locator('.body-row input[type="checkbox"]');
    const selectAll = table.locator('.thead input[type="checkbox"]');
    await checkboxes.nth(0).click();
    expect(await selectAll.evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(true);
    await checkboxes.nth(2).click({ modifiers: ['Shift'] });
    await expect(table.locator('.bulk-bar')).toContainText('3 selected');
  });

  test('passes axe-core audit on <be-data-table> in light and dark modes', async ({ page }) => {
    await page.goto('/playground.html');

    for (const mode of ['light', 'dark'] as const) {
      await page.selectOption('#mode-select', mode);
      await page.waitForTimeout(180);
      const results = await new AxeBuilder({ page }).include('#demo-table').analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe, `Table violations in ${mode} mode`).toEqual([]);
    }
  });
});
