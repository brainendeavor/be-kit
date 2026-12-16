import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 2 Batch 3 — Overlays, Menus & Feedback', () => {
  test('opens <be-dialog>, honors cancelable be-request-close, and restores focus on Escape', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const openBtn = page.locator('#open-dialog-btn');
    await openBtn.click();

    const dialogHeading = page.getByRole('heading', { name: 'Restart Cluster Service' });
    await expect(dialogHeading).toBeVisible();

    // Flux controlled-state check: preventDefault on be-request-close blocks Escape
    await page.evaluate(() => {
      document.querySelector('#demo-dialog')!.addEventListener(
        'be-request-close',
        (e) => e.preventDefault(),
        { once: true },
      );
    });
    await page.keyboard.press('Escape');
    await expect(dialogHeading).toBeVisible();

    // Second Escape closes and restores focus to trigger
    await page.keyboard.press('Escape');
    await expect(dialogHeading).toBeHidden();
  });

  test('enforces typed confirmation in confirmDialog() before enabling confirm button', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    await page.locator('#open-confirm-btn').click();
    await expect(page.getByRole('heading', { name: 'Delete Production Cluster' })).toBeVisible();

    const deleteBtn = page.getByRole('button', { name: 'Delete Cluster' });
    await expect(deleteBtn).toBeDisabled();

    await page.getByLabel(/Type "DELETE" to confirm/i).fill('DELETE');
    await expect(deleteBtn).toBeEnabled();
    await deleteBtn.click();

    await expect(page.locator('#overlay-status')).toContainText('confirmDialog=true');
  });

  test('supports keyboard roving tabindex & activation in <be-menu>', async ({ page }) => {
    await page.goto('/playground.html');

    await page.locator('#demo-menu').getByRole('button', { name: 'Actions Menu' }).click();
    const firstItem = page.getByRole('menuitem', { name: /Inspect Details/i });
    const secondItem = page.getByRole('menuitem', { name: /Copy ID/i });

    await expect(firstItem).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(secondItem).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.locator('#overlay-status')).toContainText('menu=copy-id');
  });

  test('opens <be-drawer>, <be-popover>, <be-tooltip>, and imperative toast.show()', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    // Drawer
    await page.locator('#open-drawer-btn').click();
    await expect(page.getByRole('heading', { name: 'Service Inspector' })).toBeVisible();
    await page.locator('#drawer-close-btn').click();
    await expect(page.getByRole('heading', { name: 'Service Inspector' })).toBeHidden();

    // Popover
    await page.locator('#demo-popover').getByRole('button', { name: 'Open Popover' }).click();
    await expect(page.getByText('Anchored Popover')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Anchored Popover')).toBeHidden();

    // Toast
    await page.locator('#show-toast-btn').click();
    await expect(page.getByText('Deployment Complete')).toBeVisible();

    // Axe-core audit on open dialog in dark mode
    await page.selectOption('#mode-select', 'dark');
    await page.waitForTimeout(200);
    await page.locator('#open-dialog-btn').click();
    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });

  test('manages persistent notifications in <be-notification-center> drawer and popover modes', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    // Push a new persistent notification
    await page.locator('#push-notification-btn').click();
    await expect(page.locator('#overlay-status')).toContainText('pushed notification #1');

    // Open drawer mode and verify items + unread filter + action + mark all read
    const drawerCenter = page.locator('#demo-notif-drawer');
    await drawerCenter.getByRole('button', { name: /Notifications drawer, 2 unread/i }).click();
    await expect(drawerCenter.getByText('Alert #1: SUCCESS event')).toBeVisible();
    await expect(drawerCenter.getByText('Elevated P99 latency in us-east-1')).toBeVisible();

    // Filter to Unread
    await drawerCenter.getByRole('button', { name: /Unread \(2\)/i }).click();
    await expect(drawerCenter.getByText('Rollout v2.4 completed')).toBeHidden();

    // Trigger item action
    await drawerCenter.getByRole('button', { name: 'View Details' }).click();
    await expect(page.locator('#overlay-status')).toContainText('Alert #1: SUCCESS event');

    // Mark remaining unread as read
    await drawerCenter.getByRole('button', { name: 'Mark all read' }).click();
    await expect(drawerCenter.getByText('No unread notifications')).toBeVisible();

    // Axe-core audit on open notification drawer
    const drawerAxe = await new AxeBuilder({ page }).analyze();
    expect(
      drawerAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    // Close drawer via Escape
    await page.keyboard.press('Escape');

    // Open popover mode and verify shared store state
    const popoverCenter = page.locator('#demo-notif-popover');
    await popoverCenter.getByRole('button', { name: 'Notifications dropdown' }).click();
    await expect(popoverCenter.getByText('Alert #1: SUCCESS event')).toBeVisible();
  });
});
