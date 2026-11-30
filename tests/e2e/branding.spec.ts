import { expect, test } from '@playwright/test';

test('header wordmark fits a narrow screen and follows the selected app theme', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const home = page.getByRole('link', { name: 'AssetTag Studio home' });
  const logo = home.locator('img');
  await expect(logo).toHaveAttribute('src', '/branding/assettag-logo-tag-horizontal.svg');
  await logo.evaluate((image: HTMLImageElement) => image.decode());
  const toggle = page.getByRole('button', { name: 'Switch to dark theme' });
  await expect(logo).toHaveCSS('color-scheme', 'light');
  const [brandBounds, toggleBounds] = await Promise.all([home.boundingBox(), toggle.boundingBox()]);
  expect(brandBounds!.width).toBeGreaterThan(120);
  expect(brandBounds!.x + brandBounds!.width).toBeLessThanOrEqual(toggleBounds!.x);
  await toggle.click();
  await expect(logo).toHaveCSS('color-scheme', 'dark');
  await page.reload();
  await expect(logo).toHaveCSS('color-scheme', 'dark');
});

test('browser, touch and social metadata resolve to images of the advertised sizes', async ({ page, request }) => {
  await page.goto('/');
  const icons = await page.locator('link[rel="icon"],link[rel="apple-touch-icon"]').evaluateAll(
    (links: HTMLLinkElement[]) => links.map(link => ({ path: new URL(link.href).pathname, sizes: link.sizes.value })),
  );
  expect(icons).toEqual(expect.arrayContaining([
    { path: '/favicon.ico', sizes: '16x16 32x32 48x48' },
    { path: '/branding/favicon.svg', sizes: 'any' },
    { path: '/branding/favicon-16.png', sizes: '16x16' },
    { path: '/branding/favicon-32.png', sizes: '32x32' },
    { path: '/branding/apple-touch-icon.png', sizes: '180x180' },
  ]));
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', og!);
  for (const asset of [...icons, { path: new URL(og!).pathname, sizes: '1200x630' }]) {
    const response = await request.get(asset.path);
    expect(response.ok(), asset.path).toBeTruthy();
    const bytes = await response.body();
    if (asset.path.endsWith('.png')) {
      expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(asset.sizes);
    } else if (asset.path.endsWith('.svg')) {
      expect(bytes.toString()).toContain('<svg');
    } else {
      expect(bytes.readUInt32LE(0)).toBe(0x00010000);
    }
  }
});
