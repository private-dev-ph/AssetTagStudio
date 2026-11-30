import { expect, test } from '@playwright/test';

test('starred pages sync between tabs, survive reload, and can be removed from the hub', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/favorites');
  const hub = page.locator('main');
  await expect(hub.getByRole('heading', { name: 'No favorite tools yet' })).toBeVisible();
  await expect(hub.locator('.favorite-button')).toHaveCount(0);
  const second = await context.newPage();
  await second.goto('/#/cable-labels');
  const star = second.getByRole('button', { name: 'Favorite Cable labels', exact: true });
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.focus();
  await second.keyboard.press('Space');
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  const saved = hub.getByRole('link', { name: 'Cable labels', exact: true });
  await expect(saved).toBeVisible();
  await expect(saved).toHaveAttribute('href', '#/favorites/cable-labels');
  await page.reload();
  await expect(saved).toBeVisible();
  const shortcut = page.getByRole('navigation', { name: 'Favorite shortcuts' }).getByRole('link', { name: 'Cable labels' });
  await expect(shortcut).toBeVisible();
  await expect(shortcut).toHaveAttribute('href', '#/favorites/cable-labels');
  await saved.click();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('button', { name: 'Favorite Cable labels', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  const remove = hub.getByRole('button', { name: 'Remove Cable labels from Favorites' });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(hub.getByRole('link', { name: 'Open Asset labels' })).toBeFocused();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('navigation', { name: 'Favorite shortcuts' })).toHaveCount(0);
  await second.close();
});

test('blocked storage keeps favorites usable for the current visit', async ({ page }) => {
  await page.addInitScript(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('asset-tag-studio.favorite.')) throw new DOMException('Storage unavailable', 'QuotaExceededError');
      return save.call(this, key, value);
    };
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/#/serial-tools');
  await page.getByRole('button', { name: 'Favorite Serial Tools', exact: true }).click();
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await page.getByRole('navigation', { name: 'Tool groups' }).getByRole('link', { name: 'Favorites', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('this tab');
  await expect(page.locator('main').getByRole('link', { name: 'Serial tools' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No favorite tools yet' })).toBeVisible();
});

test('the workspace fills a short page and the footer follows a long page', async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 1080 }, { width: 375, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/#/id-generator');
    await expect(page.getByRole('heading', { name: 'Asset ID Generator', exact: true })).toBeVisible();
    const edge = await page.locator('footer').evaluate(el => el.getBoundingClientRect().bottom);
    expect(Math.abs(viewport.height - edge)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  }
  await page.goto('/#/asset-labels');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await expect(page.getByRole('heading', { name: 'Choose assets' })).toBeVisible();
  const bounds = await page.evaluate(() => ({
    footer: document.querySelector('footer')!.getBoundingClientRect().top,
    workspace: document.querySelector('main')!.getBoundingClientRect().bottom,
  }));
  expect(bounds.footer).toBeGreaterThanOrEqual(bounds.workspace);
});

test('page changes fade the outgoing and incoming workspace and settle on the latest route', async ({ page }) => {
  await page.goto('/#/asset-labels');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.addEventListener('animationstart', e => {
      if (e.animationName.startsWith('studio-tool-')) document.documentElement.dataset[e.animationName.endsWith('in') ? 'fadeIn' : 'fadeOut'] = 'started';
    });
    location.hash = '/favorites';
  });
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-fade-in', 'started');
  await expect(page.locator('html')).toHaveAttribute('data-fade-out', 'started');
  await page.evaluate(() => {
    location.hash = '/data-health';
    requestAnimationFrame(() => { location.hash = '/calibration'; });
  });
  await expect(page.getByRole('heading', { name: 'Printer calibration' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { location.hash = '/favorites'; });
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  expect(await page.locator('.tool-view').evaluate(el => getComputedStyle(el).viewTransitionName)).toBe('none');
});

test('navigation falls back to a CSS fade when workspace snapshots are unavailable', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(document, 'startViewTransition', { value: undefined }); });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/asset-labels');
  await page.getByRole('navigation', { name: 'Studio tools' }).getByRole('link', { name: 'Favorites', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  expect(await page.locator('.tool-view').evaluate(el => getComputedStyle(el).animationName)).toBe('studio-tool-in');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('.tool-view').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
});
