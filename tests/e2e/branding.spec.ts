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

test('tab icons show the themed hang-tag and image metadata resolves at the advertised sizes', async ({ page, request }) => {
  await page.goto('/');
  const icons = await page.locator('link[rel="icon"],link[rel="apple-touch-icon"]').evaluateAll(
    (links: HTMLLinkElement[]) => links.map(link => {
      const url = new URL(link.href);
      return { path: url.pathname, query: url.search, sizes: link.sizes.value };
    }),
  );
  expect(icons).toEqual([
    { path: '/favicon.ico', query: '?v=matrix-tag', sizes: '16x16 32x32 48x48' },
    { path: '/branding/favicon-16.png', query: '?v=matrix-tag', sizes: '16x16' },
    { path: '/branding/favicon-32.png', query: '?v=matrix-tag', sizes: '32x32' },
    { path: '/branding/favicon.svg', query: '?v=matrix-tag', sizes: 'any' },
    { path: '/branding/apple-touch-icon.png', query: '', sizes: '180x180' },
  ]);
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', og!);
  const pngFallbacks = new Map<string, Buffer>();
  for (const asset of [...icons, { path: new URL(og!).pathname, query: '', sizes: '1200x630' }]) {
    const response = await request.get(`${asset.path}${asset.query}`);
    expect(response.ok(), asset.path).toBeTruthy();
    const bytes = await response.body();
    if (asset.path.endsWith('.png')) {
      pngFallbacks.set(asset.path, bytes);
      expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(asset.sizes);
    } else if (asset.path.endsWith('.svg')) {
      expect(bytes.toString()).toContain('<svg');
    } else {
      expect(bytes.readUInt32LE(0)).toBe(0x00010000);
    }
  }

  // Inspect rendered artwork, so the old opaque square tile fails even with valid headers.
  const sample = async (url: string, colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme });
    return page.evaluate(async ({ src, colorScheme }: { src: string; colorScheme: 'light' | 'dark' }) => {
      const image = new Image();
      image.src = src;
      image.style.colorScheme = document.documentElement.style.colorScheme = colorScheme;
      document.body.append(image);
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0, 32, 32);
      image.remove();
      const rgba = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data];
      return { edge: rgba(1, 16), body: rgba(12, 15), eyelet: rgba(8, 13) };
    }, { src: url, colorScheme });
  };

  const light = await sample('/branding/favicon.svg?v=matrix-tag', 'light');
  const dark = await sample('/branding/favicon.svg?v=matrix-tag', 'dark');
  const png = await sample('/branding/favicon-32.png?v=matrix-tag', 'light');
  expect(light.edge[3]).toBe(0);
  expect(light.body.slice(0, 3)).toEqual([20, 125, 120]);
  expect(light.eyelet[3]).toBe(0);
  expect(dark.body.slice(0, 3)).toEqual([112, 196, 181]);
  expect(png.edge[3]).toBe(0);
  expect(png.body.slice(0, 3)).toEqual([20, 125, 120]);
  expect(png.eyelet[3]).toBe(0);

  const ico = await request.get('/favicon.ico?v=matrix-tag');
  const icoBytes = await ico.body();
  expect(icoBytes.readUInt16LE(0)).toBe(0);
  expect(icoBytes.readUInt16LE(2)).toBe(1);
  const frameCount = icoBytes.readUInt16LE(4);
  const frames = Array.from({ length: frameCount }, (_, index) => {
    const offset = 6 + index * 16;
    return {
      width: icoBytes[offset] || 256,
      height: icoBytes[offset + 1] || 256,
      length: icoBytes.readUInt32LE(offset + 8),
      dataOffset: icoBytes.readUInt32LE(offset + 12),
    };
  });
  expect(frames.map(frame => `${frame.width}x${frame.height}`).sort()).toEqual(['16x16', '32x32', '48x48']);
  for (const [size, path] of [[16, '/branding/favicon-16.png'], [32, '/branding/favicon-32.png']] as const) {
    const frame = frames.find(item => item.width === size)!;
    const data = icoBytes.subarray(frame.dataOffset, frame.dataOffset + frame.length);
    expect(data.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(data.equals(pngFallbacks.get(path)!)).toBeTruthy();
  }
});
