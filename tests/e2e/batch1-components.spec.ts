import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 2 Batch 1 — Icons, App Shell & Display', () => {
  test('supports keyboard roving tabindex & controlled-state preventDefault on <be-tabs>', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const overviewTab = page.getByRole('tab', { name: /Overview & Alerts/i });
    const shellTab = page.getByRole('tab', { name: /App Shell/i });
    const emptyTab = page.getByRole('tab', { name: /Empty & Loading/i });

    await expect(overviewTab).toHaveAttribute('aria-selected', 'true');
    await overviewTab.focus();

    // ArrowRight moves focus and activates next tab (auto activation)
    await page.keyboard.press('ArrowRight');
    await expect(shellTab).toBeFocused();
    await expect(shellTab).toHaveAttribute('aria-selected', 'true');

    // End jumps to last tab
    await page.keyboard.press('End');
    await expect(emptyTab).toBeFocused();
    await expect(emptyTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'No matching traces' })).toBeVisible();

    // Controlled-state Flux check: preventDefault() blocks internal state mutation
    await page.evaluate(() => {
      const tabs = document.querySelector('#demo-tabs')!;
      tabs.addEventListener(
        'be-tab-change',
        (e) => {
          e.preventDefault();
        },
        { once: true },
      );
    });
    await overviewTab.click();
    await expect(emptyTab).toHaveAttribute('aria-selected', 'true');
  });

  test('toggles <be-app-shell> rail collapse and selects <be-nav-item>', async ({ page }) => {
    await page.goto('/playground.html');

    await page.getByRole('tab', { name: /App Shell/i }).click();

    const shell = page.locator('#demo-shell');
    const toggleBtn = shell.getByRole('button', { name: 'Collapse navigation' });
    await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    await toggleBtn.click();
    await expect(shell).toHaveAttribute('collapsed', '');
    await expect(shell.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    // Nav item selection updates status text
    await shell.getByRole('button', { name: /Live Logs/i }).click();
    await expect(page.locator('#shell-status')).toContainText('logs');
  });

  test('supports collapsible <be-nav-group> accordion, cancelable be-toggle, and <be-app-shell main-fill>', async ({
    page,
  }) => {
    await page.goto('/playground.html');
    await page.getByRole('tab', { name: /App Shell/i }).click();

    const group = page.locator('#demo-nav-group-obs');
    const trigger = group.getByRole('button', { name: /Observability/i });
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(group.locator('[slot="heading-end"]')).toContainText('OK');

    // Controlled-state preventDefault blocks collapsing
    await page.evaluate(() => {
      document.querySelector('#demo-nav-group-obs')!.addEventListener(
        'be-toggle',
        (e) => e.preventDefault(),
        { once: true },
      );
    });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Unblocked toggle collapses group
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(group).not.toHaveAttribute('open', '');

    // Toggle main-fill on <be-app-shell> and verify flex + overflow: hidden
    const mainStyles = await page.locator('#demo-shell').evaluate((el) => {
      el.setAttribute('main-fill', '');
      const main = el.shadowRoot!.querySelector<HTMLElement>('[part="main"]')!;
      const cs = getComputedStyle(main);
      return { display: cs.display, flexDirection: cs.flexDirection, overflow: cs.overflow };
    });
    expect(mainStyles).toEqual({
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    });
  });

  test('dismisses <be-alert> and honors cancelable be-dismiss', async ({ page }) => {
    await page.goto('/playground.html');

    const alert = page.locator('#demo-alert');
    await expect(alert).toBeVisible();

    // First block dismiss via preventDefault (controlled-state check)
    await page.evaluate(() => {
      document.querySelector('#demo-alert')!.addEventListener(
        'be-dismiss',
        (e) => e.preventDefault(),
        { once: true },
      );
    });
    await alert.getByRole('button', { name: 'Dismiss alert' }).click();
    await expect(alert).toBeVisible();

    // Now allow dismiss
    await alert.getByRole('button', { name: 'Dismiss alert' }).click();
    await expect(alert).toBeHidden();
  });

  test('passes axe-core audit on all Batch 1 panels in light and dark modes', async ({ page }) => {
    await page.goto('/playground.html');

    for (const mode of ['light', 'dark'] as const) {
      await page.selectOption('#mode-select', mode);

      for (const tabName of [/Overview & Alerts/i, /App Shell/i, /Empty & Loading/i]) {
        await page.getByRole('tab', { name: tabName }).click();
        const results = await new AxeBuilder({ page }).analyze();
        const severe = results.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(severe, `Violations in ${mode} mode on ${tabName}`).toEqual([]);
      }
    }
  });
});
