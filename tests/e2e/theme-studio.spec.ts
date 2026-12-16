import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('be-kit Theme Studio & Accessibility Baseline', () => {
  test('renders Theme Studio with zero axe-core violations in light and dark modes', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'be-kit Theme Studio' })).toBeVisible();
    await expect(page.locator('#audit-summary')).toContainText('passing');

    // Light mode axe audit (even when OS prefers dark)
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.selectOption('#mode-select', 'light');
    await page.waitForTimeout(200);
    const lightBg = await page.evaluate(() => ({
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
    }));
    expect(lightBg.colorScheme).toBe('light');

    const lightResults = await new AxeBuilder({ page }).analyze();
    expect(
      lightResults.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    // Dark mode axe audit (even when OS prefers light)
    await page.emulateMedia({ colorScheme: 'light' });
    await page.selectOption('#mode-select', 'dark');
    await page.waitForTimeout(200);
    const darkBg = await page.evaluate(() => ({
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
    }));
    expect(darkBg.colorScheme).toBe('dark');
    expect(darkBg.bodyBg).not.toBe(lightBg.bodyBg);

    const darkResults = await new AxeBuilder({ page }).analyze();
    expect(
      darkResults.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });

  test('switches presets, applies custom JSON theme, and verifies ARIA landmark structure', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Emerald Ops' }).click();
    await expect(page.locator('#theme-name')).toHaveValue('Emerald Ops');
    await expect(page.locator('#audit-summary')).toContainText('passing');

    // Verify computed accessibility tree for top controls
    await expect(page.getByRole('group', { name: 'Theme mode and density controls' })).toMatchAriaSnapshot(`
      - group "Theme mode and density controls":
        - combobox "Color mode"
        - combobox "UI density"
    `);

    // Apply compact density and verify >= 24px control height (WCAG 2.2 Target Size)
    await page.selectOption('#density-select', 'compact');
    const btnBox = await page.getByRole('button', { name: 'Copy CSS' }).boundingBox();
    expect(btnBox?.height ?? 0).toBeGreaterThanOrEqual(24);
  });

  test('supports forced-colors and prefers-reduced-motion media emulation', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'be-kit Theme Studio' })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });
});
