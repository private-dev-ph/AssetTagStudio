import { expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { readFile } from 'node:fs/promises';

async function importToManifest({ page, frame, loadSample, openTool }) {
  await frame({ hold: 1300 });
  await loadSample();
  await expect(page.getByText('8 rows · 5 columns')).toBeVisible();
  await frame({ focus: page.locator('.table-heading'), hold: 1750 });
  const preview = page.locator('.single-preview img');
  await expect(preview).toBeVisible();
  const qr = await preview.getAttribute('src');
  const barcode = page.getByRole('button', { name: 'Code 128', exact: true });
  await barcode.click();
  await expect(preview).not.toHaveAttribute('src', qr);
  await frame({ focus: barcode });
  await expect(page.locator('.paper-label img')).toHaveCount(8);
  await frame({ focus: page.locator('.preview-heading'), hold: 1600 });
  await page.locator('.single-preview').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frame({ focus: page.locator('.single-preview'), hold: 1500 });
  await page.locator('.export-bar').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await frame({ focus: page.locator('.export-bar'), hold: 1400 });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const pdf = await PDFDocument.load(await readFile(await (await download).path()));
  expect(pdf.getPageCount()).toBe(1);
  const paper = pdf.getPage(0).getSize();
  expect(paper.width * 25.4 / 72).toBeCloseTo(210, 1);
  expect(paper.height * 25.4 / 72).toBeCloseTo(297, 1);
  await openTool('manifest');
  await expect(page.getByText(/8 physical labels/)).toBeVisible();
  await frame({ focus: page.getByRole('heading', { name: 'Print manifest' }), hold: 2000 });
}

export async function captureOverview({ record }) {
  await record('desktop', importToManifest, { walkthrough: true });
  await record('mobile', importToManifest, { walkthrough: true, mobile: true });

  await record('asset-labels', async ({ page, loadSample, frame }) => {
    await loadSample();
    const search = page.getByRole('textbox', { name: 'Search assets' });
    await frame({ focus: page.locator('.table-heading') });
    await page.getByRole('checkbox', { name: 'Select all matching assets' }).uncheck();
    await search.fill('Monitor');
    await expect(page.locator('tbody tr')).toHaveCount(2);
    await page.getByRole('checkbox', { name: 'Select all matching assets' }).check();
    await expect(page.getByText('2 selected', { exact: true })).toBeVisible();
    await frame({ focus: search, hold: 1800 });
    await search.fill('');
    await page.getByLabel('Paper size', { exact: true }).selectOption('Letter');
    await expect(page.locator('.paper-label img')).toHaveCount(2);
    await frame({ focus: page.getByLabel('Paper size', { exact: true }) });
    await frame({ focus: page.locator('.preview-heading'), hold: 1700 });
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await frame({ focus: page.locator('.single-preview') });
  });

  await record('favorites', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await openTool('favorites');
    await expect(page.getByRole('heading', { name: 'No favorite tools yet' })).toBeVisible();
    await frame();
    await openTool('asset-labels');
    const star = page.getByRole('button', { name: 'Favorite Asset labels', exact: true });
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    await frame({ focus: star });
    await openTool('data-health');
    await page.getByRole('button', { name: 'Favorite Data Health', exact: true }).click();
    await openTool('favorites');
    const hub = page.locator('.favorites-page');
    await expect(hub.getByRole('link', { name: 'Data health' })).toBeVisible();
    await frame({ hold: 1750 });
    await hub.getByRole('link', { name: 'Asset labels' }).click();
    const strip = page.getByRole('navigation', { name: 'Saved tools' });
    await expect(strip).toBeVisible();
    await frame({ focus: strip });
    await strip.getByRole('link', { name: 'Data health' }).click();
    await expect(page).toHaveURL(/#\/favorites\/data-health$/);
    await frame({ focus: strip });
  });

  await record('desktop-navigation', async ({ page, frame, loadSample, openTool }) => {
    await loadSample();
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await frame();
    for (const view of ['cable-labels', 'data-health', 'templates', 'code-inspector']) {
      await openTool(view);
      await expect(page.getByRole('navigation', { name: 'Studio tools' }).locator('a[aria-current="page"]'))
        .toHaveAttribute('href', '#/' + view);
      await frame();
    }
  });

  await record('navigation', async ({ page, frame, loadSample }) => {
    await loadSample();
    await page.evaluate(() => window.scrollTo(0, 0));
    await frame();
    const dock = page.getByRole('navigation', { name: 'Tool groups' });
    const toggle = page.getByRole('button', { name: 'Show tool dock' });
    if (await toggle.isVisible()) await toggle.click();
    await expect(dock).toBeVisible();
    await frame();
    await dock.getByRole('link', { name: 'Data', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Data Health', exact: true })).toBeVisible();
    await frame();
    const strip = page.getByRole('navigation', { name: 'Studio tools' });
    await strip.getByRole('link', { name: 'Serial tools', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Serial Tools', exact: true })).toBeVisible();
    await frame();
    await dock.getByRole('link', { name: 'Tools', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Code inspector', exact: true })).toBeVisible();
    await frame();
    await page.getByRole('heading', { name: 'Code inspector', exact: true }).click();
    await expect(toggle).toBeVisible();
    await frame();
  }, { mobile: true });
}
