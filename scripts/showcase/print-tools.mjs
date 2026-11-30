import { expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import Papa from 'papaparse';
import { readFile } from 'node:fs/promises';

async function inspectPdf(download, filename) {
  if (filename instanceof RegExp) expect(download.suggestedFilename()).toMatch(filename);
  else expect(download.suggestedFilename()).toBe(filename);
  const file = await download.path();
  expect(file, `${filename} download path`).toBeTruthy();
  const pdf = await PDFDocument.load(await readFile(file));
  expect(pdf.getPageCount()).toBeGreaterThan(0);
  return pdf;
}

async function downloadText(download) {
  const file = await download.path();
  expect(file, `${download.suggestedFilename()} download path`).toBeTruthy();
  return readFile(file, 'utf8');
}

async function waitForPreviews(page, count) {
  const previews = page.locator('.special-label-previews figure img');
  await expect(previews).toHaveCount(count, { timeout: 15_000 });
  await previews.evaluateAll(images => Promise.all(images.map(image => image.decode())));
}

export async function capturePrintTools({ record }) {
  await record('cable-labels', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('cable-labels.csv');
    await openTool('cable-labels');
    await expect(page.getByRole('heading', { name: 'Cable labels' })).toBeVisible();
    await frame();

    await page.getByLabel('Source endpoint').selectOption('source');
    await frame({ focus: page.getByLabel('Port') });
    await page.getByLabel('Port').selectOption('port');
    await page.getByLabel('Target endpoint').selectOption('target');
    await page.getByLabel('Label width (mm)').fill('120');
    await waitForPreviews(page, 4);
    await expect(page.getByLabel('Mirror for cable wrap')).toBeChecked();
    await frame({ focus: page.locator('.special-label-previews img').first() });

    await page.getByLabel('Add QR / barcode').check();
    await expect(page.getByLabel('Code type')).toHaveValue('qr');
    await waitForPreviews(page, 4);
    await frame({ focus: page.getByLabel('Code type') });

    await page.getByRole('button', { name: 'Apply layout to workspace' }).click();
    await expect(page.getByRole('status')).toContainText('Template applied');
    await frame({ focus: page.getByRole('button', { name: 'Create PDF' }) });

    const pdfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Create PDF' }).click();
    const pdf = await inspectPdf(await pdfPromise, /^asset-labels-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(pdf.getPageCount()).toBeGreaterThan(0);
    await expect(page.getByRole('status')).toContainText('4 physical labels exported');
    await frame({ focus: page.getByRole('status') });
  });

  await record('location-labels', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('location-labels.csv');
    await openTool('location-labels');
    await expect(page.getByRole('heading', { name: 'Location labels' })).toBeVisible();
    await frame();

    await page.getByLabel('Site / warehouse').selectOption('site');
    await page.getByLabel('Building').selectOption('building');
    await page.getByLabel('Floor').selectOption('floor');
    await page.getByLabel('Room').selectOption('room');
    await page.getByLabel('Label width (mm)').fill('120');
    await page.getByLabel('Label height (mm)').fill('100');
    await waitForPreviews(page, 4);
    await frame({ focus: page.getByLabel('Room') });

    await page.getByLabel('Rack').selectOption('rack');
    await page.getByLabel('Shelf').selectOption('shelf');
    await page.getByLabel('Bin').selectOption('bin');
    await waitForPreviews(page, 4);
    await expect(page.getByLabel('Add QR / barcode')).toBeChecked();
    await expect(page.locator('.special-label-previews figure img').first()).toHaveAttribute('alt', 'Label preview for 1');
    await frame({ focus: page.locator('.special-label-previews img').first() });

    await page.getByRole('button', { name: 'Apply layout to workspace' }).click();
    await expect(page.getByRole('status')).toContainText('Template applied');
    await frame({ focus: page.getByRole('button', { name: 'Create PDF' }) });

    const pdfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Create PDF' }).click();
    await inspectPdf(await pdfPromise, /^asset-labels-\d{4}-\d{2}-\d{2}\.pdf$/);
    await expect(page.getByRole('status')).toContainText('4 physical labels exported');
    await frame({ focus: page.getByRole('status') });
  });

  await record('calibration', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('demo-assets.csv');
    await openTool('calibration');
    await expect(page.getByRole('heading', { name: 'Printer calibration' })).toBeVisible();
    await frame();

    await page.getByLabel('Horizontal correction (mm)').fill('1.2');
    await page.getByLabel('Vertical correction (mm)').fill('-0.6');
    await expect(page.getByLabel('Horizontal correction (mm)')).toHaveValue('1.2');
    await expect(page.getByLabel('Vertical correction (mm)')).toHaveValue('-0.6');
    await frame({ focus: page.getByRole('button', { name: 'Download calibration PDF' }) });

    const pdfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download calibration PDF' }).click();
    await inspectPdf(await pdfPromise, 'printer-calibration.pdf');
    await frame({ focus: page.getByRole('button', { name: 'Download calibration PDF' }) });

    await page.getByRole('button', { name: 'Reset offsets' }).click();
    await expect(page.getByLabel('Horizontal correction (mm)')).toHaveValue('0');
    await expect(page.getByLabel('Vertical correction (mm)')).toHaveValue('0');
    await frame({ focus: page.getByRole('button', { name: 'Reset offsets' }) });
  });

  await record('printer-profiles', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('demo-assets.csv');
    await openTool('calibration');
    await expect(page.getByRole('heading', { name: 'Printer calibration' })).toBeVisible();
    await frame();

    await page.getByLabel('Horizontal correction (mm)').fill('1.2');
    await page.getByLabel('Vertical correction (mm)').fill('-0.6');
    await page.getByLabel('New profile name').fill('Warehouse Zebra');
    await frame({ focus: page.getByRole('button', { name: 'Save new profile' }) });

    await page.getByRole('button', { name: 'Save new profile' }).click();
    await expect(page.getByLabel('Active profile')).toHaveValue(/.+/);
    await expect(page.getByText('1.2 mm X · -0.6 mm Y')).toBeVisible();
    await frame({ focus: page.getByLabel('Active profile') });

    const profilePromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export profile' }).click();
    const profileDownload = await profilePromise;
    expect(profileDownload.suggestedFilename()).toBe('Warehouse-Zebra.printer.json');
    const profileFile = await profileDownload.path();
    expect(profileFile).toBeTruthy();
    const profile = JSON.parse(await readFile(profileFile, 'utf8'));
    expect(profile).toMatchObject({ name: 'Warehouse Zebra', offsetXMm: 1.2, offsetYMm: -0.6 });
    await frame({ focus: page.getByRole('button', { name: 'Export profile' }) });

    await page.getByLabel('Horizontal correction (mm)').fill('0.8');
    await page.getByLabel('Vertical correction (mm)').fill('0.3');
    await page.getByRole('button', { name: 'Update active profile' }).click();
    await expect(page.getByText('0.8 mm X · 0.3 mm Y')).toBeVisible();
    await frame({ focus: page.getByText('0.8 mm X · 0.3 mm Y') });

    await page.getByRole('button', { name: 'Delete profile' }).click();
    await expect(page.getByLabel('Active profile')).toHaveValue('');
    await frame({ focus: page.getByRole('button', { name: 'Save new profile' }) });
  });

  await record('manifest', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('demo-assets.csv');
    await openTool('manifest');
    await expect(page.getByRole('heading', { name: 'Print manifest' })).toBeVisible();
    await expect(page.getByText('No successful print job is available yet.')).toBeVisible();
    await frame();

    await openTool('asset-labels');
    await expect(page.getByRole('img', { name: /Rendered label for/ })).toBeVisible();
    const printPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download PDF/ }).click();
    const printDownload = await printPromise;
    expect(printDownload.suggestedFilename()).toMatch(/^asset-labels-\d{4}-\d{2}-\d{2}\.pdf$/);
    const printFile = await printDownload.path();
    expect(printFile).toBeTruthy();
    const printPdf = await PDFDocument.load(await readFile(printFile));
    expect(printPdf.getPageCount()).toBeGreaterThan(0);
    await frame({ focus: page.getByRole('button', { name: /Download PDF/ }) });

    await openTool('manifest');
    await expect(page.getByRole('button', { name: 'Download JSON and CSV' })).toBeEnabled();
    await expect(page.locator('.tool-card')).toContainText('8 physical labels');
    await frame({ focus: page.getByRole('button', { name: 'Download JSON and CSV' }) });

    const jsonPromise = page.waitForEvent('download', { predicate: download => download.suggestedFilename() === 'asset-print-manifest.json' });
    const csvPromise = page.waitForEvent('download', { predicate: download => download.suggestedFilename() === 'asset-print-manifest.csv' });
    await page.getByRole('button', { name: 'Download JSON and CSV' }).click();
    const [jsonDownload, csvDownload] = await Promise.all([jsonPromise, csvPromise]);
    const manifest = JSON.parse(await downloadText(jsonDownload));
    const csv = Papa.parse(await downloadText(csvDownload), { header: true, skipEmptyLines: true }).data;
    expect(manifest.records).toHaveLength(8);
    expect(csv).toHaveLength(8);
    expect(manifest.records.map(label => label.assetId)).toEqual(csv.map(row => row.asset_id));
    await expect(page.getByRole('status')).toContainText('Downloaded manifest for 8 labels');
    await frame({ focus: page.getByRole('status') });
  });

  await record('fieldlens', async ({ page, frame, loadSample, openTool }) => {
    await loadSample('demo-assets.csv');
    await openTool('fieldlens');
    await expect(page.getByRole('heading', { name: 'FieldLens export' })).toBeVisible();
    await frame();

    await page.getByLabel('Asset ID').selectOption('Asset ID');
    await page.getByLabel('Name').selectOption('Name');
    await frame({ focus: page.getByLabel('Asset type') });

    await page.getByLabel('Asset type').selectOption('Category');
    await page.getByLabel('Location').selectOption('Location');
    await frame({ focus: page.getByRole('button', { name: 'Create FieldLens PDF and CSV' }) });

    const pdfPromise = page.waitForEvent('download', { predicate: download => download.suggestedFilename() === 'fieldlens-labels.pdf' });
    const csvPromise = page.waitForEvent('download', { predicate: download => download.suggestedFilename() === 'fieldlens-assets.csv' });
    await page.getByRole('button', { name: 'Create FieldLens PDF and CSV' }).click();
    const [pdfDownload, csvDownload] = await Promise.all([pdfPromise, csvPromise]);
    await inspectPdf(pdfDownload, 'fieldlens-labels.pdf');
    const csv = Papa.parse(await downloadText(csvDownload), { header: true, skipEmptyLines: true }).data;
    expect(csv).toHaveLength(8);
    expect(csv[0]).toMatchObject({ asset_id: 'AST-1001', name: 'MacBook Pro 14', asset_type: 'Laptop', location: 'Floor 2 / Desk 18' });
    await expect(page.getByRole('status')).toContainText('Created a PDF and CSV for 8 assets');
    await frame({ focus: page.getByRole('status') });
  });
}
