import { expect, test, type Page } from '@playwright/test';

const savedTools = ['asset-labels', 'cable-labels', 'codes', 'data-health'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript((tools: string[]) => {
    for (const tool of tools) localStorage.setItem(`asset-tag-studio.favorite.v1.${tool}`, '1');
  }, savedTools);
});

async function armPseudoTransition(page: Page, selector: string, propertyName: string, pseudo = '::before') {
  await page.evaluate(({ selector, propertyName, pseudo }) => {
    const owner = document.querySelector<HTMLElement>(selector)!;
    const listen = (rawEvent: Event) => {
      const event = rawEvent as TransitionEvent;
      if (event.target === owner && event.pseudoElement === pseudo && event.propertyName === propertyName) {
        owner.removeEventListener('transitionrun', listen);
        const running = document.getAnimations().find(candidate => {
          const effect = candidate.effect as KeyframeEffect | null;
          return effect?.target === owner && effect.pseudoElement === pseudo && candidate instanceof CSSTransition && candidate.transitionProperty === propertyName;
        });
        if (!running) return;
        running.pause();
        running.currentTime = Number(running.effect!.getTiming().duration) / 2;
        document.documentElement.dataset.navTransitionStarted = 'true';
      }
    };
    delete document.documentElement.dataset.navTransitionStarted;
    owner.addEventListener('transitionrun', listen);
  }, { selector, propertyName, pseudo });
}

async function expectPseudoTransition(page: Page) {
  await expect.poll(() => page.locator('html').getAttribute('data-nav-transition-started'), { timeout: 3000 }).toBe('true');
}

async function markerGeometry(page: Page, selector: string, referenceSelector: string, pseudo = '::before') {
  return page.evaluate(({ selector, referenceSelector, pseudo }) => {
    const owner = document.querySelector<HTMLElement>(selector)!;
    const reference = owner.querySelector<HTMLElement>(referenceSelector)!;
    const ownerRect = owner.getBoundingClientRect();
    const referenceRect = reference.getBoundingClientRect();
    const marker = getComputedStyle(owner, pseudo);
    const transform = new DOMMatrixReadOnly(marker.transform === 'none' ? undefined : marker.transform);
    const width = Number.parseFloat(marker.width);
    const height = Number.parseFloat(marker.height);
    const left = referenceRect.left + transform.m41;
    const top = selector === '.tool-directory'
      ? ownerRect.top + transform.m42
      : ownerRect.top + Number.parseFloat(marker.top || '0');
    return { left, top, width, height, color: marker.backgroundColor, border: marker.borderTopColor };
  }, { selector, referenceSelector, pseudo });
}

test('desktop sidebar highlight glides between tool links and shortcuts lead with the hub', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/asset-labels');

  const shortcuts = page.getByRole('navigation', { name: 'Favorite shortcuts' });
  await expect(shortcuts.getByRole('link').first()).toHaveAttribute('href', '#/favorites');
  await expect(shortcuts.getByRole('link')).toHaveCount(4);
  await expect(shortcuts).toBeVisible();
  await expect(page.locator('nav[aria-label="Studio tools"] a')).toHaveCount(13);

  const directory = page.locator('nav[aria-label="Studio tools"]');
  const previous = await markerGeometry(page, '.tool-directory', "a[href='#/asset-labels']");
  await armPseudoTransition(page, '.tool-directory', 'transform');
  await directory.getByRole('link', { name: 'Cable labels' }).click();
  await expect(directory.locator("a[href='#/cable-labels']")).toHaveAttribute('aria-current', 'page');
  await expectPseudoTransition(page);
  const middle = await markerGeometry(page, '.tool-directory', "a[href='#/cable-labels']");
  const next = await directory.locator("a[href='#/cable-labels']").boundingBox();
  expect(middle.top).toBeGreaterThan(previous.top + 4);
  expect(middle.top).toBeLessThan(next!.y + 8);

  const layer = await directory.locator("a[href='#/cable-labels']").evaluate(link => ({
    linkZ: getComputedStyle(link).zIndex,
    markerZ: getComputedStyle(link.closest('.tool-directory')!, '::before').zIndex,
    markerColor: getComputedStyle(link.closest('.tool-directory')!, '::before').backgroundColor,
    textColor: getComputedStyle(link.querySelector('span')!).color,
  }));
  expect(Number(layer.linkZ)).toBeGreaterThan(Number(layer.markerZ));
  expect(layer.markerColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(layer.textColor).not.toBe(layer.markerColor);
});

test('mobile dock and tool strip highlights glide, stay visible, and track resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/asset-labels');

  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  await expect(dock.getByRole('link')).toHaveCount(5);
  const startDock = await markerGeometry(page, '.group-dock', 'a');
  await armPseudoTransition(page, '.group-dock', 'transform');
  await dock.getByRole('link', { name: 'Data' }).click();
  await expect(page).toHaveURL(/#\/data-health$/);
  await expectPseudoTransition(page);
  const midDock = await markerGeometry(page, '.group-dock', 'a');
  expect(midDock.left).toBeGreaterThan(startDock.left + 12);
  const endDockLink = await dock.locator("a[href='#/data-health']").boundingBox();
  expect(midDock.left).toBeLessThan(endDockLink!.x + 2);
  const dockLayer = await page.locator('.group-dock').evaluate(owner => ({
    color: getComputedStyle(owner, '::before').backgroundColor,
    linkBackground: getComputedStyle(owner.querySelector('a[aria-current]')!).backgroundColor,
  }));
  expect(dockLayer.color).not.toBe('rgba(0, 0, 0, 0)');
  expect(dockLayer.linkBackground).toBe('rgba(0, 0, 0, 0)');

  const strip = page.locator('.tool-nav-group[data-current="true"]');
  const startStrip = await markerGeometry(page, '.tool-nav-group[data-current="true"]', 'a');
  await armPseudoTransition(page, '.tool-nav-group[data-current="true"]', 'transform');
  await strip.getByRole('link', { name: 'Asset ID generator' }).click();
  await expect(page).toHaveURL(/#\/id-generator$/);
  await expectPseudoTransition(page);
  const midStrip = await markerGeometry(page, '.tool-nav-group[data-current="true"]', 'a');
  const targetStripLink = page.locator('.tool-nav-group[data-current="true"] a[aria-current="page"]');
  const targetBox = await targetStripLink.boundingBox();
  expect(midStrip.left).toBeGreaterThan(startStrip.left + 4);
  expect(midStrip.left).toBeLessThan(targetBox!.x + 2);
  const stripLayer = await page.locator('.tool-nav-group[data-current="true"]').evaluate(owner => ({
    marker: getComputedStyle(owner, '::before'),
    link: getComputedStyle(owner.querySelector('a[aria-current]')!),
  }));
  expect(stripLayer.marker.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(Number(stripLayer.link.zIndex)).toBeGreaterThan(Number(stripLayer.marker.zIndex));

  await page.setViewportSize({ width: 320, height: 420 });
  await expect(dock).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const link of await dock.getByRole('link').all()) {
    const box = await link.boundingBox();
    expect(box!.width).toBeGreaterThan(35);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test('Favorites hub hides the mobile one-item strip and exposes all saved routes after resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/favorites');

  await expect(page.locator('.tool-nav-favorites')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  await expect(page.locator('.favorites-page a[href^="#/"]')).toHaveCount(4);
  await expect(page.getByRole('navigation', { name: 'Tool groups' }).locator("a[href='#/favorites']")).toHaveAttribute('aria-current', 'true');

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole('navigation', { name: 'Favorite shortcuts' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Favorite shortcuts' }).locator("a[href='#/favorites']")).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Studio tools' }).locator("a[href='#/favorites']")).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Favorite shortcuts' }).locator("a[href='#/codes']").click();
  await expect(page).toHaveURL(/#\/codes$/);
});

test('reduced motion disables dock, strip, and desktop sidebar glides', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/asset-labels');

  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  await dock.getByRole('link', { name: 'Data' }).click();
  await expect(page).toHaveURL(/#\/data-health$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.group-dock')!, '::before').transitionDuration)).toBe('0s');
  expect(await page.evaluate(() => [...document.getAnimations()].filter(animation => {
    const effect = animation.effect as KeyframeEffect | null;
    return effect?.target === document.querySelector('.group-dock') && effect.pseudoElement === '::before';
  }).length)).toBe(0);

  await page.getByRole('link', { name: 'Asset ID generator' }).click();
  await expect(page).toHaveURL(/#\/id-generator$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tool-nav-group[data-current="true"]')!, '::before').transitionDuration)).toBe('0s');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('nav[aria-label="Studio tools"]').getByRole('link', { name: 'Cable labels' }).click();
  await expect(page).toHaveURL(/#\/cable-labels$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tool-directory')!, '::before').transitionDuration)).toBe('0s');
});
