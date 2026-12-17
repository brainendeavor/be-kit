import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MOBILE_VIEWPORTS = [
  { name: 'iPhone SE (375x812)', width: 375, height: 812 },
  { name: 'Compact mobile (320x568)', width: 320, height: 568 },
];

test.describe('Mobile Responsive Layout & Header Drawer', () => {
  for (const vp of MOBILE_VIEWPORTS) {
    test(`playground has no horizontal overflow and compact header at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/playground.html');

      await expect(page.getByRole('heading', { name: 'be-kit Playground' })).toBeVisible();

      const headerBox = await page.locator('.pg-header').boundingBox();
      expect(headerBox?.height ?? 999).toBeLessThanOrEqual(115);

      const showcaseOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(showcaseOverflow).toBeLessThanOrEqual(0);

      // Open the mobile navigation & theme drawer (<be-drawer>)
      await page.locator('#mobile-menu-btn').click();
      await expect(page.locator('#mobile-nav-drawer')).toHaveAttribute('open', '');
      await expect(page.locator('#theme-select')).toBeVisible();
      await expect(page.locator('#mode-select')).toBeVisible();
      await expect(page.locator('#density-select')).toBeVisible();

      // Change color mode from inside the drawer and close
      await page.selectOption('#mode-select', 'dark');
      await page.locator('#mobile-drawer-close-btn').click();
      await expect(page.locator('#mobile-nav-drawer')).not.toHaveAttribute('open', '');

      // Switch to Theme Studio and verify no horizontal overflow there either
      await page.getByRole('tab', { name: 'Theme Studio' }).click();
      await expect(page.getByRole('heading', { name: 'Theme Studio' })).toBeVisible();

      const studioOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(studioOverflow).toBeLessThanOrEqual(0);

      const results = await new AxeBuilder({ page }).analyze();
      expect(
        results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
      ).toEqual([]);
    });

    test(`landing page has no horizontal overflow and compact header at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      const headerBox = await page.locator('.pg-header').boundingBox();
      expect(headerBox?.height ?? 999).toBeLessThanOrEqual(68);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      // Verify mobile drawer opens and exposes controls
      await page.locator('#mobile-menu-btn').click();
      await expect(page.locator('#mobile-nav-drawer')).toHaveAttribute('open', '');
      await expect(page.locator('#landing-mode-select')).toBeVisible();
      await page.locator('#mobile-drawer-close-btn').click();
      await expect(page.locator('#mobile-nav-drawer')).not.toHaveAttribute('open', '');
    });
  }
});
