import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('be-kit Showcase, Theme Studio & Accessibility Baseline', () => {
  test('renders Component Showcase by default with zero axe-core violations in light and dark modes', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    await expect(page.getByRole('heading', { name: 'be-kit Playground' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Component Showcase' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('heading', { name: 'Shipped Themes' })).toBeVisible();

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

  test('switches shipped themes including Spectra Cut and Crimson Forge, and audits Theme Studio', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    // Click Spectra Cut card in Component Showcase
    await page.locator('#showcase-theme-grid').getByRole('button', { name: /Spectra Cut/i }).click();
    await expect(page.locator('#theme-select')).toHaveValue('spectra');

    const cutTokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        cornerShape: style.getPropertyValue('--be-corner-shape').trim(),
        radiusMd: style.getPropertyValue('--be-radius-md').trim(),
      };
    });
    expect(cutTokens.cornerShape).toBe('bevel');
    expect(cutTokens.radiusMd).toBe('1.125rem 0');

    // Switch to Theme Studio tab
    await page.getByRole('tab', { name: 'Theme Studio' }).click();
    await expect(page.getByRole('heading', { name: 'Theme Studio' })).toBeVisible();
    await expect(page.locator('#theme-name')).toHaveValue('Spectra Cut');
    await expect(page.locator('#radius-select')).toHaveValue('cut-lg');
    await expect(page.locator('#audit-summary')).toContainText('passing');

    // Switch to Crimson Forge preset inside Theme Studio
    await page.locator('#view-studio').getByRole('button', { name: 'Crimson Forge' }).click();
    await expect(page.locator('#theme-name')).toHaveValue('Crimson Forge');
    await expect(page.locator('#radius-select')).toHaveValue('sm');
    await expect(page.locator('#audit-summary')).toContainText('passing');

    // Manually select Cut — XL (Bold) radius
    await page.selectOption('#radius-select', 'cut-xl');
    await expect(page.locator('#theme-select')).toHaveValue('custom');

    // Verify computed accessibility tree for top controls
    await expect(page.getByRole('group', { name: 'Theme mode and density controls' })).toMatchAriaSnapshot(`
      - group "Theme mode and density controls":
        - combobox "Theme preset"
        - combobox "Color mode"
        - combobox "UI density"
    `);

    // Apply compact density and verify >= 24px control height (WCAG 2.2 Target Size)
    await page.selectOption('#density-select', 'compact');
    const btnBox = await page.getByRole('button', { name: 'Copy CSS' }).boundingBox();
    expect(btnBox?.height ?? 0).toBeGreaterThanOrEqual(24);

    // Zero axe violations in Theme Studio
    const studioResults = await new AxeBuilder({ page }).analyze();
    expect(
      studioResults.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });

  test('supports forced-colors and prefers-reduced-motion media emulation', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await page.goto('/playground.html');

    await expect(page.getByRole('heading', { name: 'be-kit Playground' })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });
});
