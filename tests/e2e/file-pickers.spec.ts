import { expect, test } from '@playwright/test';

test('spreadsheet picker keeps the welcome artwork and supports keyboard and same-file retries', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.import-art')).toBeVisible();
  await expect(page.getByText('CSV, XLSX or XLS · up to 10 MiB')).toBeVisible();

  const choose = page.getByRole('button', { name: 'Choose a file', exact: true });
  await choose.focus();
  const fileChooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  const chooser = await fileChooser;
  const csv = { name: 'picker.csv', mimeType: 'text/csv', buffer: Buffer.from('Asset ID,Name\nPICK-1,Keyboard import\n') };
  await chooser.setFiles(csv);
  await expect(page.getByText('1 rows · 2 columns')).toBeVisible();

  const input = page.getByLabel('Choose a CSV or Excel file');
  await expect(input).toHaveAttribute('accept', '.csv,.xlsx,.xls');
  await expect(input).toHaveValue('');
  await page.getByRole('button', { name: 'Replace file', exact: true }).click();
  await input.setInputFiles(csv);
  await expect(page.getByText('Keyboard import')).toBeVisible();
  await expect(input).toHaveValue('');
});

test('Asset Labels centers the file action and its full mobile hit target opens the native picker', async ({ page }) => {
  const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
  await page.setViewportSize(viewports[0]);
  await page.goto('/#/asset-labels');

  for (const [index, viewport] of viewports.entries()) {
    if (index > 0) {
      await page.setViewportSize(viewport);
      await page.reload();
    }

    const choose = page.getByRole('button', { name: 'Choose a file', exact: true });
    const geometry = await choose.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      const picker = button.closest('.file-picker')!.getBoundingClientRect();
      return {
        buttonWidth: bounds.width,
        buttonCenter: bounds.left + bounds.width / 2,
        pickerCenter: picker.left + picker.width / 2,
        justifyContent: getComputedStyle(button).justifyContent,
      };
    });
    expect(geometry.justifyContent).toBe('center');
    expect(Math.abs(geometry.buttonCenter - geometry.pickerCenter)).toBeLessThanOrEqual(1);

    if (viewport.width <= 480) {
      const sample = await page.getByRole('button', { name: 'Try sample data', exact: true }).boundingBox();
      expect(sample).not.toBeNull();
      expect(Math.abs(geometry.buttonWidth - sample!.width)).toBeLessThanOrEqual(1);
    }

    const chooserPromise = page.waitForEvent('filechooser');
    await choose.click({ position: { x: geometry.buttonWidth - 2, y: 22 } });
    const chooser = await chooserPromise;
    await chooser.setFiles({
      name: `centered-${viewport.width}.csv`,
      mimeType: 'text/csv',
      buffer: Buffer.from('Asset ID,Name\nCENTER-1,Hit target\n'),
    });
    await expect(page.getByText('1 rows · 2 columns')).toBeVisible();
  }
});

test('template and printer imports keep their format hints and validation errors', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Asset labels', exact: true }).click();
  await page.getByRole('button', { name: 'Try sample data' }).click();

  await page.getByRole('link', { name: 'Templates', exact: true }).click();
  await expect(page.getByText('JSON template · up to 128 KiB')).toBeVisible();
  const templateInput = page.getByLabel('Import template JSON file');
  await expect(templateInput).toHaveAttribute('accept', '.json,.assettag.json,application/json');
  const templateTarget = page.locator('.file-picker--drop');
  await templateTarget.evaluate(element => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['{}'], 'template.json', { type: 'application/json' }));
    element.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
  });
  await expect(templateTarget).toHaveClass(/is-dragging/);
  await templateTarget.evaluate(element => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['{'], 'broken.assettag.json', { type: 'application/json' }));
    element.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
  });
  await expect(page.getByRole('alert')).toContainText(/valid json/i);

  await page.getByRole('link', { name: 'Printer setup', exact: true }).click();
  await expect(page.getByText('Printer profile JSON · up to 10,000 bytes')).toBeVisible();
  const profileInput = page.getByLabel('Import printer profile JSON file');
  await expect(profileInput).toHaveAttribute('accept', 'application/json,.json');
  await page.getByRole('button', { name: 'Import profile' }).click();
  await profileInput.setInputFiles({ name: 'broken-profile.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await expect(page.getByRole('alert')).toBeVisible();
});

test('inspector image picker is named, focused, themed, and stays within a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.goto('/#/code-inspector');

  const chooseImage = page.getByRole('button', { name: 'Choose image', exact: true });
  await expect(chooseImage).toBeVisible();
  await expect(page.getByText('PNG or JPEG · up to 10 MiB and 8 megapixels')).toBeVisible();
  await chooseImage.focus();
  await expect(chooseImage).toHaveCSS('outline-style', 'solid');
  const imageInput = page.getByLabel('Code image');
  await expect(imageInput).toHaveAttribute('accept', 'image/png,image/jpeg,.png,.jpg,.jpeg');
  await imageInput.setInputFiles({ name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(chooseImage).toBeVisible();
});
