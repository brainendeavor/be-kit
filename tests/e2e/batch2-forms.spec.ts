import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 2 Batch 2 — Form Controls & ElementInternals Interop', () => {
  test('participates natively in <form> validation, FormData submission, multi-select, and reset', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    const form = page.locator('#demo-form');
    const output = page.locator('#form-output');

    // Submitting empty required form should fail native validity check
    const isValidInitially = await form.evaluate((f: HTMLFormElement) => f.checkValidity());
    expect(isValidInitially).toBe(false);

    // Fill <be-input name="service">
    await page.locator('#form-service input').fill('spectra-gql');

    // Toggle password visibility on <be-input type="password" password-toggle>
    const tokenInput = page.locator('#form-token input');
    await expect(tokenInput).toHaveAttribute('type', 'password');
    await page.locator('#form-token').getByRole('button', { name: 'Show password' }).click();
    await expect(tokenInput).toHaveAttribute('type', 'text');

    // Select primary region with filterable <be-select>
    const regionSelect = page.locator('#form-region');
    await regionSelect.getByRole('combobox').click();
    await regionSelect.getByRole('searchbox', { name: 'Filter options' }).fill('frank');
    await regionSelect.getByRole('option', { name: /Frankfurt/i }).click();

    // Multi-select tags in <be-select multiple>
    const tagsSelect = page.locator('#form-tags');
    await tagsSelect.getByRole('combobox').click();
    await tagsSelect.getByRole('option', { name: 'Production' }).click();
    await tagsSelect.getByRole('option', { name: 'Edge' }).click();
    await page.keyboard.press('Escape');

    // Fill <be-textarea>
    await page.locator('#form-notes textarea').fill('Rollout v2.4');

    // Check required <be-checkbox>
    await page.locator('#form-confirm').click();

    // Submit via form-associated <be-button type="submit">
    await form.getByRole('button', { name: 'Submit Form' }).click();

    const submitted = JSON.parse((await output.textContent()) ?? '{}') as Record<string, unknown>;
    expect(submitted).toEqual({
      service: 'spectra-gql',
      apiToken: 'demo_tok_9481a2b',
      region: 'eu-central-1',
      tags: ['prod', 'edge'],
      notes: 'Rollout v2.4',
      confirm: 'yes',
      autoscale: 'enabled',
    });

    // Reset via form-associated <be-button type="reset">
    await form.getByRole('button', { name: 'Reset Form' }).click();
    await expect(page.locator('#form-service input')).toHaveValue('');
    await expect(page.locator('#form-notes textarea')).toHaveValue('');
    await expect(page.locator('#form-confirm')).not.toHaveAttribute('checked', '');
    await expect(page.locator('#form-autoscale')).toHaveAttribute('checked', '');
  });

  test('honors controlled-state preventDefault on <be-checkbox>, <be-switch>, and <be-select>', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    await page.evaluate(() => {
      document.querySelector('#form-confirm')!.addEventListener(
        'be-change',
        (e) => e.preventDefault(),
        { once: true },
      );
      document.querySelector('#form-autoscale')!.addEventListener(
        'be-change',
        (e) => e.preventDefault(),
        { once: true },
      );
      document.querySelector('#form-region')!.addEventListener(
        'be-change',
        (e) => e.preventDefault(),
        { once: true },
      );
    });

    await page.locator('#form-confirm').click();
    await expect(page.locator('#form-confirm')).not.toHaveAttribute('checked', '');

    await page.locator('#form-autoscale').click();
    await expect(page.locator('#form-autoscale')).toHaveAttribute('checked', '');

    const regionSelect = page.locator('#form-region');
    await regionSelect.getByRole('combobox').click();
    await regionSelect.getByRole('option', { name: /Oregon/i }).click();
    await expect(regionSelect.getByRole('combobox')).toContainText('Choose a region');
  });

  test('passes axe-core audit on all Batch 2 form controls in light and dark modes', async ({
    page,
  }) => {
    await page.goto('/playground.html');

    for (const mode of ['light', 'dark'] as const) {
      await page.selectOption('#mode-select', mode);
      await page.waitForTimeout(200);
      const results = await new AxeBuilder({ page }).include('#demo-form').analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe, `Form violations in ${mode} mode`).toEqual([]);
    }
  });
});
