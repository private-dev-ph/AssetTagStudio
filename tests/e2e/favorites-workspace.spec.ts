import { expect, test, type Page } from '@playwright/test';

const savedTools = ['asset-labels', 'cable-labels', 'data-health', 'serial-tools'];

async function seedFavorites(page: Page) {
  await page.addInitScript((tools: string[]) => {
    for (const tool of tools) localStorage.setItem(`asset-tag-studio.favorite.v1.${tool}`, '1');
  }, savedTools);
}

test('favorite deep links render the real tool, preserve shared workspace state, and survive history and reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFavorites(page);
  await page.goto('/#/favorites/asset-labels');

  await expect(page).toHaveURL(/#\/favorites\/asset-labels$/);
  await expect(page.getByRole('heading', { name: 'Asset labels', exact: true })).toBeVisible();
  const saved = page.getByRole('navigation', { name: 'Saved tools' });
  await expect(saved.getByRole('link', { name: 'Asset labels' })).toHaveAttribute('aria-current', 'page');
  await expect(saved.getByRole('link', { name: 'Cable labels' })).toHaveAttribute('href', '#/favorites/cable-labels');

  await page.getByRole('button', { name: 'Try sample data' }).click();
  await expect(page.getByRole('heading', { name: 'Choose assets' })).toBeVisible();
  await expect(page.locator('.workspace-status')).toContainText('rows');

  await saved.getByRole('link', { name: 'Cable labels' }).click();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  await expect(page.locator('.workspace-status')).toContainText('rows');

  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await expect(dock.getByRole('link', { name: 'Favorites', exact: true })).toHaveAttribute('aria-current', 'true');

  await page.goBack();
  await expect(page).toHaveURL(/#\/favorites\/asset-labels$/);
  await expect(page.getByRole('heading', { name: 'Asset labels', exact: true })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('navigation', { name: 'Saved tools' }).getByRole('link', { name: 'Cable labels' })).toHaveAttribute('aria-current', 'page');
});

test('dock group selection exits the favorites branch and sibling saved tools stay within it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFavorites(page);
  await page.goto('/#/favorites/data-health');

  const saved = page.getByRole('navigation', { name: 'Saved tools' });
  await saved.getByRole('link', { name: 'Serial tools' }).click();
  await expect(page).toHaveURL(/#\/favorites\/serial-tools$/);
  await expect(page.getByRole('heading', { name: 'Serial Tools', exact: true })).toBeVisible();

  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await dock.getByRole('link', { name: 'Create', exact: true }).click();
  await expect(page).toHaveURL(/#\/asset-labels$/);
  await expect(page.getByRole('heading', { name: 'Asset labels', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Saved tools' })).toHaveCount(0);
  await expect(dock.getByRole('link', { name: 'Create', exact: true })).toHaveAttribute('aria-current', 'true');
});

test('desktop favorite shortcuts open nested tool routes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seedFavorites(page);
  await page.goto('/#/asset-labels');

  const shortcuts = page.getByRole('navigation', { name: 'Favorite shortcuts' });
  const cable = shortcuts.getByRole('link', { name: 'Cable labels', exact: true });
  await expect(cable).toHaveAttribute('href', '#/favorites/cable-labels');
  await cable.click();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Saved tools' })).toBeVisible();
});

test('unstarring an open favorite and cross-tab removal return to the hub, including stale routes', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seedFavorites(page);
  await page.goto('/#/favorites/cable-labels');

  await page.evaluate(() => {
    window.addEventListener('hashchange', event => {
      if (new URL(event.newURL).hash === '#/favorites') sessionStorage.setItem('test.favorite-hub-redirected', '1');
    }, { once: true });
  });
  await page.getByRole('button', { name: 'Favorite Cable labels', exact: true }).click();
  await page.waitForFunction(() => sessionStorage.getItem('test.favorite-hub-redirected') === '1');
  await expect(page).toHaveURL(/#\/favorites$/);
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  // Re-enter the now-stale nested link after the redirect event, while the
  // animated route may still be committing the hub.
  await page.evaluate(() => { window.location.hash = '/favorites/cable-labels'; });
  await expect(page).toHaveURL(/#\/favorites$/);
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();

  await page.evaluate(() => localStorage.setItem('asset-tag-studio.favorite.v1.cable-labels', '1'));
  await page.reload();
  await page.evaluate(() => { window.location.hash = '/favorites/cable-labels'; });
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();

  const secondTab = await context.newPage();
  await secondTab.goto('/#/favorites');
  await secondTab.getByRole('button', { name: 'Remove Cable labels from Favorites' }).click();
  await expect(page).toHaveURL(/#\/favorites$/);
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  await page.evaluate(() => { window.location.hash = '/favorites/not-a-tool'; });
  await expect(page).toHaveURL(/#\/favorites$/);
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  await secondTab.close();
});

test('desktop sidebar switches from a saved tool route to its canonical route and Back restores scope', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seedFavorites(page);
  await page.goto('/#/favorites/cable-labels');

  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  const savedToolsNav = page.getByRole('navigation', { name: 'Saved tools' });
  const shortcuts = page.getByRole('navigation', { name: 'Favorite shortcuts' });
  const sidebar = page.getByRole('navigation', { name: 'Studio tools' });
  await expect(savedToolsNav.getByRole('link', { name: 'Cable labels' })).toHaveAttribute('aria-current', 'page');
  await expect(shortcuts.getByRole('link', { name: 'Cable labels', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(sidebar.getByRole('link', { name: 'Cable labels', exact: true })).not.toHaveAttribute('aria-current', 'page');

  await sidebar.getByRole('link', { name: 'Cable labels', exact: true }).click();
  await expect(page).toHaveURL(/#\/cable-labels$/);
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Saved tools' })).toHaveCount(0);
  await expect(shortcuts.getByRole('link', { name: 'Cable labels', exact: true })).not.toHaveAttribute('aria-current', 'page');
  await expect(sidebar.getByRole('link', { name: 'Cable labels', exact: true })).toHaveAttribute('aria-current', 'page');

  await page.goBack();
  await expect(page).toHaveURL(/#\/favorites\/cable-labels$/);
  await expect(page.getByRole('heading', { name: 'Cable labels', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Saved tools' }).getByRole('link', { name: 'Cable labels' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Studio tools' }).getByRole('link', { name: 'Cable labels', exact: true })).not.toHaveAttribute('aria-current', 'page');
});
