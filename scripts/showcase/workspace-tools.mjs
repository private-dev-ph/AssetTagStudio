import { expect } from '@playwright/test';

const firstLabel = page => page.locator('.special-label-previews img').first();
const firstPayload = page => page.locator('.tool-preview');

export async function captureWorkspaceTools({ record }) {
  await record('templates', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await openTool('templates');
    await expect(page.getByRole('heading', { name: 'Templates', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Built-in templates' })).toBeVisible();
    await frame();

    await page.getByRole('button', { name: 'Standard Asset Tag', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Needs mapping: Asset Name');
    await frame({ focus: page.getByLabel('Asset Name') });

    await page.getByLabel('Asset Name').selectOption('Name');
    await expect(page.getByText('All template fields are mapped.', { exact: true })).toBeVisible();
    await frame({ focus: page.getByRole('button', { name: 'Apply template' }) });

    await page.getByRole('button', { name: 'Apply template' }).click();
    await expect(page.getByRole('status')).toContainText('Standard Asset Tag applied to the current dataset.');
    await frame();

    await page.getByLabel('Template name').fill('Engineering asset tag');
    await page.getByRole('button', { name: 'Save current settings', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Template saved to your library.');
    await expect(page.getByRole('button', { name: 'Engineering asset tag', exact: true })).toBeVisible();
    await frame();

    const savedRow = page.getByRole('row', { name: /Engineering asset tag/ });
    await savedRow.getByRole('button', { name: 'Duplicate' }).click();
    await expect(page.getByRole('status')).toContainText('Engineering asset tag copy added to your library.');
    await expect(page.getByRole('button', { name: 'Engineering asset tag copy', exact: true })).toBeVisible();
    await frame({ focus: page.getByRole('button', { name: 'Engineering asset tag copy', exact: true }) });
  });

  await record('payload-builder', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await openTool('payload-builder');
    await expect(page.getByRole('heading', { name: /QR payload builder/i })).toBeVisible();
    await expect(firstPayload(page)).toContainText('AST-1001');
    await frame();

    await page.getByLabel('Payload preset').selectOption('url');
    await expect(firstPayload(page)).toContainText('https://inventory.example/assets/AST-1001');
    await frame({ focus: page.getByLabel('Payload preset') });

    await page.getByLabel('Payload builder template').fill('https://inventory.example/assets/{Asset ID}?location={Location}');
    await expect(firstPayload(page)).toContainText('https://inventory.example/assets/AST-1001?location=Floor%202%20%2F%20Desk%2018');
    await frame({ focus: firstPayload(page) });

    await page.getByRole('button', { name: 'Validate selected payloads' }).click();
    await expect(page.getByRole('status')).toContainText(/\d+ valid \/ \d+ selected\. 0 invalid\./, { timeout: 15000 });
    await frame();

    await page.getByRole('button', { name: 'Apply to label' }).click();
    await expect(page.getByText('Payload applied to the label.', { exact: true })).toBeVisible();
    await frame({ focus: page.getByRole('button', { name: 'Apply to label' }) });
  });

  await record('codes', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await openTool('codes');
    await expect(page.getByRole('heading', { name: 'QR and barcode labels' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Label preview' })).toBeVisible();
    await frame();

    await page.getByLabel('Code value').selectOption('Asset ID');
    await expect(firstLabel(page)).toBeVisible();
    await frame({ focus: page.getByLabel('Code value') });

    await page.getByLabel('Label width (mm)').fill('75');
    await expect(page.getByLabel('Label width (mm)')).toHaveValue('75');
    await frame({ focus: page.getByLabel('Label width (mm)') });

    await page.getByLabel('Code type').selectOption('code128');
    await expect(page.getByLabel('Code type')).toHaveValue('code128');
    await expect(firstLabel(page)).toBeVisible();
    await frame({ focus: page.getByLabel('Code type') });

    await page.getByLabel('Add QR / barcode').uncheck();
    await expect(page.getByLabel('Code type')).toHaveCount(0);
    await expect(firstLabel(page)).toBeVisible();
    await frame({ focus: page.getByLabel('Add QR / barcode') });

    await page.getByLabel('Add QR / barcode').check();
    await expect(page.getByLabel('Code type')).toHaveValue('code128');
    await expect(firstLabel(page)).toBeVisible();
    await frame({ focus: page.getByLabel('Code type') });

    await page.getByRole('button', { name: 'Apply layout to workspace' }).click();
    await expect(page.getByRole('status')).toContainText('Template applied. Create PDF after the workspace reflects this layout.');
    await frame();
  });
}
