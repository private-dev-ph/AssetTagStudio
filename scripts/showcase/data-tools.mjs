import { expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sampleFixture = (name) => path.join(root, 'docs', 'test-data', 'generated', 'files', name);

async function replaceWithSampleFixture(page, name) {
  await page.getByLabel('Choose a CSV or Excel file').setInputFiles(sampleFixture(name));
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}

export async function captureDataTools({ record }) {
  await record('data-health', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await replaceWithSampleFixture(page, 'identifier-warnings.csv');
    await openTool('data-health');
    await expect(page.getByRole('heading', { name: 'Data Health' })).toBeVisible();
    await page.getByLabel('Identifier column').selectOption('asset_id');
    await expect(page.getByText(/3 rows share identifier “DUP-001”/)).toBeVisible();
    await expect(page.getByText(/blank identifier/)).toBeVisible();
    await expect(page.getByText(/leading or trailing whitespace/).first()).toBeVisible();
    await frame({ focus: page.locator('.health-findings'), hold: 1200 });

    await page.getByLabel('Fix', { exact: true }).selectOption('trim');
    await page.getByRole('button', { name: 'Preview fix' }).click();
    await expect(page.getByText(/Trim cell whitespace \(1 change\)/)).toBeVisible();
    await frame({ focus: page.locator('.tool-preview'), hold: 1200 });
    await page.getByRole('button', { name: 'Apply fix' }).click();
    await expect(page.getByText(/leading or trailing whitespace/)).toHaveCount(0);
    await expect(page.getByText(/blank identifier/)).toBeVisible();
    await frame({ focus: page.locator('.health-findings'), hold: 1200 });

    await openTool('asset-labels');
    await replaceWithSampleFixture(page, 'empty-column-warning.csv');
    await openTool('data-health');
    await page.getByLabel('Identifier column').selectOption('asset_id');
    await expect(page.getByText(/Column “unused” is empty/)).toBeVisible();
    await page.getByLabel('Fix', { exact: true }).selectOption('empty-columns');
    await page.getByRole('button', { name: 'Preview fix' }).click();
    await expect(page.getByText(/Remove empty columns \(1 change\)/)).toBeVisible();
    await frame({ focus: page.locator('.tool-preview'), hold: 1200 });
    await page.getByRole('button', { name: 'Apply fix' }).click();
    await expect(page.getByLabel('Identifier column')).toHaveValue('asset_id');
    await frame({ focus: page.locator('.health-findings'), hold: 1200 });
    await openTool('asset-labels');
    await expect(page.getByRole('columnheader', { name: 'asset_id' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'name' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'unused' })).toHaveCount(0);
    await frame({ focus: page.locator('.table-panel'), hold: 1200 });
  });

  await record('id-generator', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('id-generator.csv');
    await openTool('id-generator');
    await expect(page.getByRole('heading', { name: 'Asset ID Generator' })).toBeVisible();
    await expect(page.getByText(/3 selected · 3 eligible · 3 blank/)).toBeVisible();
    await frame({ focus: page.locator('.tool-card'), hold: 1200 });

    await page.getByLabel('Prefix', { exact: true }).fill('EQ-');
    await page.getByLabel('Start sequence', { exact: true }).fill('41');
    await page.getByLabel('Zero padding', { exact: true }).fill('3');
    await page.getByRole('button', { name: 'Preview IDs' }).click();
    await expect(page.getByText(/3 ID\(s\) · 0 collision\(s\)/)).toBeVisible();
    await expect(page.getByRole('cell', { name: 'EQ-041', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'EQ-043', exact: true })).toBeVisible();
    await frame({ focus: page.locator('.tool-preview'), hold: 1200 });

    await page.getByRole('button', { name: 'Apply IDs' }).click();
    await expect(page.getByText(/Applied 3 ID\(s\).*Next sequence is 44/)).toBeVisible();
    await frame({ focus: page.locator('.tool-card'), hold: 1200 });

    await openTool('asset-labels');
    await expect(page.getByRole('cell', { name: 'EQ-041', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'EQ-042', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'EQ-043', exact: true })).toBeVisible();
    await frame({ focus: page.locator('.table-panel'), hold: 1200 });
  });

  await record('serial-tools', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await replaceWithSampleFixture(page, 'identifier-warnings.csv');
    await openTool('serial-tools');
    await expect(page.getByRole('heading', { name: 'Serial Tools' })).toBeVisible();
    await expect(page.getByLabel('Serial column')).toHaveValue('serial');
    await frame({ focus: page.locator('.tool-card'), hold: 1200 });

    await page.getByRole('combobox').nth(1).selectOption('extract');
    await page.getByLabel('Strip leading prefix').fill('SER-');
    await page.getByRole('textbox', { name: 'Validation pattern', exact: true }).fill('^[0-9]{4}$');
    await page.getByRole('button', { name: 'Preview serials' }).click();
    await expect(page.getByText(/5 row\(s\) · 5 invalid/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply serial changes' })).toBeDisabled();
    await frame({ focus: page.locator('.tool-preview'), hold: 1200 });

    await page.getByRole('textbox', { name: 'Validation pattern', exact: true }).fill('^[0-9]{3}$');
    await page.getByRole('button', { name: 'Preview serials' }).click();
    await expect(page.getByText(/5 row\(s\) · 0 invalid/)).toBeVisible();
    await expect(page.getByRole('cell', { name: '001', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: '005', exact: true })).toBeVisible();
    await frame({ focus: page.locator('.tool-preview'), hold: 1200 });

    await page.getByRole('button', { name: 'Apply serial changes' }).click();
    await expect(page.getByText(/Applied 5 serial row\(s\)/)).toBeVisible();
    await frame({ focus: page.locator('.tool-card'), hold: 1200 });
    await openTool('asset-labels');
    await expect(page.getByRole('cell', { name: '001', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: '005', exact: true })).toBeVisible();
    await frame({ focus: page.locator('.table-panel'), hold: 1200 });
  });

  await record('code-inspector', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await openTool('code-inspector');
    await expect(page.getByRole('heading', { name: 'Code inspector' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Inspect current label' })).toBeEnabled();
    await frame({ focus: page.locator('.tool-grid'), hold: 1200 });

    await page.getByRole('button', { name: 'Inspect current label' }).click();
    await expect(page.locator('pre.tool-preview')).toHaveText('AST-1001', { timeout: 15000 });
    await expect(page.locator('dd').first()).toHaveText('QR CODE');
    await expect(page.locator('dd').nth(3)).toHaveText('1');
    await frame({ focus: page.locator('.tool-grid .tool-card').nth(1), hold: 1200 });

    await openTool('asset-labels');
    const currentLabel = page.getByRole('img', { name: /Rendered label for/ });
    const qrSource = await currentLabel.getAttribute('src');
    await page.getByRole('button', { name: 'Code 128', exact: true }).click();
    await expect.poll(() => currentLabel.getAttribute('src')).not.toBe(qrSource);
    await openTool('code-inspector');
    await page.getByRole('button', { name: 'Inspect current label' }).click();
    await expect(page.locator('pre.tool-preview')).toHaveText('AST-1001', { timeout: 15000 });
    await expect(page.locator('dd').first()).toHaveText('CODE 128');
    await frame({ focus: page.locator('.tool-grid .tool-card').nth(1), hold: 1200 });

    const url = 'https://inventory.example.invalid/assets/AST-1001';
    await page.getByLabel('Inspector content').fill(url);
    await page.getByRole('button', { name: 'Analyze pasted content' }).click();
    await expect(page.locator('pre.tool-preview')).toHaveText(url);
    await expect(page.locator('dd').nth(2)).toHaveText('https');
    await expect(page.getByText(/never opened/i)).toBeVisible();
    await frame({ focus: page.locator('.tool-grid .tool-card').nth(1), hold: 1200 });
  });
}
