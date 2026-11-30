import { expect, test, type Page } from '@playwright/test';

const savedTools = ['asset-labels', 'cable-labels', 'codes', 'data-health'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript((tools: string[]) => {
    for (const tool of tools) localStorage.setItem(`asset-tag-studio.favorite.v1.${tool}`, '1');
  }, savedTools);
});

async function armTransition(page: Page, selector: string, propertyName: string, pseudoElement = '::before') {
  await page.evaluate(({ selector, propertyName, pseudoElement }) => {
    const owner = document.querySelector<HTMLElement>(selector)!;
    const animationPseudoElement = pseudoElement || null;
    const listen = (rawEvent: Event) => {
      const event = rawEvent as TransitionEvent;
      if (event.target === owner && event.pseudoElement === pseudoElement && event.propertyName === propertyName) {
        owner.removeEventListener('transitionrun', listen);
        const running = document.getAnimations().find(candidate => {
          const effect = candidate.effect as KeyframeEffect | null;
          return effect?.target === owner && effect.pseudoElement === animationPseudoElement && candidate instanceof CSSTransition && candidate.transitionProperty === propertyName;
        });
        if (!running) return;
        running.pause();
        running.currentTime = Number(running.effect!.getTiming().duration) / 2;
        document.documentElement.dataset.navTransitionStarted = 'true';
      }
    };
    delete document.documentElement.dataset.navTransitionStarted;
    owner.addEventListener('transitionrun', listen);
  }, { selector, propertyName, pseudoElement });
}

async function expectNavigationTransition(page: Page) {
  await expect.poll(() => page.locator('html').getAttribute('data-nav-transition-started'), { timeout: 3000 }).toBe('true');
}

async function dockIndicatorGeometry(page: Page) {
  return page.locator('.dock-indicator').evaluate(element => {
    const rect = element.getBoundingClientRect();
    const circle = element.querySelector<SVGCircleElement>('.dock-dot')!;
    const crest = element.querySelector('.dock-crest');
    return {
      left: rect.left,
      center: rect.left + rect.width / 2,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      circleRadius: Number(circle.getAttribute('r')),
      hasCrest: Boolean(crest),
    };
  });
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
    const left = ownerRect.left + Number.parseFloat(marker.left || '0') + transform.m41;
    const top = selector === '.tool-directory'
      ? ownerRect.top + transform.m42
      : ownerRect.top + Number.parseFloat(marker.top || '0') + transform.m42;
    return { left, top, width, height, color: marker.backgroundColor, border: marker.borderTopColor,
      referenceCenter: referenceRect.left + referenceRect.width / 2, radius: marker.borderRadius };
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
  await armTransition(page, '.tool-directory', 'transform');
  await directory.getByRole('link', { name: 'Cable labels' }).click();
  await expect(directory.locator("a[href='#/cable-labels']")).toHaveAttribute('aria-current', 'page');
  await expectNavigationTransition(page);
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
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await expect(dock.getByRole('link')).toHaveCount(5);
  const startDock = await dockIndicatorGeometry(page);
  await armTransition(page, '.dock-indicator', 'left', '');
  await dock.getByRole('link', { name: 'Data' }).click();
  await expect(page).toHaveURL(/#\/data-health$/);
  await expectNavigationTransition(page);
  const midDock = await dockIndicatorGeometry(page);
  const targetDockLink = await dock.locator("a[href='#/data-health']").boundingBox();
  expect(midDock.center).toBeGreaterThan(startDock.center + 12);
  expect(midDock.center).toBeLessThan(targetDockLink!.x + targetDockLink!.width / 2);
  const dockLayer = await page.locator('.group-dock').evaluate(owner => ({
    linkBackground: getComputedStyle(owner.querySelector('a[aria-current]')!).backgroundColor,
    activeIconY: owner.querySelector('a[aria-current] svg')!.getBoundingClientRect().y,
    inactiveIconY: owner.querySelector('a:not([aria-current]) svg')!.getBoundingClientRect().y,
  }));
  expect(dockLayer.linkBackground).toBe('rgba(0, 0, 0, 0)');
  expect(dockLayer.activeIconY).toBeLessThan(dockLayer.inactiveIconY - 5);
  expect(midDock.circleRadius).toBeGreaterThanOrEqual(20);
  expect(midDock.hasCrest).toBe(true);

  const strip = page.locator('.tool-nav-group[data-current="true"]');
  const startStrip = await markerGeometry(page, '.tool-nav-group[data-current="true"]', 'a');
  await armTransition(page, '.tool-nav-group[data-current="true"]', 'transform');
  await strip.getByRole('link', { name: 'Asset ID generator' }).click();
  await expect(page).toHaveURL(/#\/id-generator$/);
  await expectNavigationTransition(page);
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
  await page.getByRole('button', { name: /tool dock/i }).click();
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
  const mobileDock = page.getByRole('button', { name: 'Show tool dock' });
  await mobileDock.click();
  await expect(page.getByRole('navigation', { name: 'Tool groups' }).locator("a[href='#/favorites']")).toHaveAttribute('aria-current', 'true');

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole('navigation', { name: 'Favorite shortcuts' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Favorite shortcuts' }).locator("a[href='#/favorites']")).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Studio tools' }).locator("a[href='#/favorites']")).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Favorite shortcuts' }).locator("a[href='#/favorites/codes']").click();
  await expect(page).toHaveURL(/#\/favorites\/codes$/);
});

test('reduced motion disables dock, strip, and desktop sidebar glides', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/asset-labels');

  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await dock.getByRole('link', { name: 'Data' }).click();
  await expect(page).toHaveURL(/#\/data-health$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dock-indicator')!).transitionDuration)).toBe('0s');
  expect(await page.evaluate(() => [...document.getAnimations()].filter(animation => {
    const effect = animation.effect as KeyframeEffect | null;
    return effect?.target === document.querySelector('.dock-indicator');
  }).length)).toBe(0);

  await page.getByRole('link', { name: 'Asset ID generator' }).click();
  await expect(page).toHaveURL(/#\/id-generator$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tool-nav-group[data-current="true"]')!, '::before').transitionDuration)).toBe('0s');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('nav[aria-label="Studio tools"]').getByRole('link', { name: 'Cable labels' }).click();
  await expect(page).toHaveURL(/#\/cable-labels$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.tool-directory')!, '::before').transitionDuration)).toBe('0s');
});

test('mobile tool dock starts collapsed, reveals on scroll, and dismisses by keyboard or outside click', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/asset-labels');

  const toggle = page.getByRole('button', { name: 'Show tool dock' });
  const tab = page.locator('.dock-tab');
  const dock = page.locator('.group-dock');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(dock).toHaveAttribute('inert', '');
  await expect(dock).toBeHidden();

  // The collapsed tab must not intercept real workspace controls beneath it.
  await page.getByRole('button', { name: 'Try sample data', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose assets' })).toBeVisible();

  const toggleBox = await toggle.boundingBox();
  expect(toggleBox).not.toBeNull();
  const floatingDock = page.locator('.floating-tool-dock');
  expect(await floatingDock.evaluate(element => getComputedStyle(element).position)).toBe('fixed');
  expect(toggleBox!.x).toBeGreaterThanOrEqual(0);
  expect(toggleBox!.x + toggleBox!.width).toBeLessThanOrEqual(390);
  expect(toggleBox!.y + toggleBox!.height).toBeLessThanOrEqual(844);

  await page.evaluate(() => window.scrollBy(0, 24));
  await expect(page.getByRole('button', { name: 'Hide tool dock' })).toHaveAttribute('aria-expanded', 'true');
  await expect(dock).not.toHaveAttribute('inert', '');
  await expect(dock).toBeVisible();
  const dockBox = await dock.boundingBox();
  expect(dockBox!.x).toBeGreaterThanOrEqual(0);
  expect(dockBox!.x + dockBox!.width).toBeLessThanOrEqual(390);
  expect(dockBox!.y + dockBox!.height).toBeLessThanOrEqual(844);
  const anchoredGeometry = {
    tab: await tab.boundingBox(),
    tray: await dock.boundingBox(),
  };
  await page.evaluate(() => window.scrollBy(0, 40));
  await expect(page.getByRole('button', { name: 'Hide tool dock' })).toBeVisible();
  const scrolledGeometry = {
    tab: await page.getByRole('button', { name: 'Hide tool dock' }).boundingBox(),
    tray: await dock.boundingBox(),
  };
  expect(scrolledGeometry.tab!.x).toBeCloseTo(anchoredGeometry.tab!.x, 0);
  expect(scrolledGeometry.tab!.y).toBeCloseTo(anchoredGeometry.tab!.y, 0);
  expect(scrolledGeometry.tray!.x).toBeCloseTo(anchoredGeometry.tray!.x, 0);
  expect(scrolledGeometry.tray!.y).toBeCloseTo(anchoredGeometry.tray!.y, 0);

  await dock.getByRole('link', { name: 'Data' }).click();
  await expect(page).toHaveURL(/#\/data-health$/);
  await expect(page.getByRole('button', { name: 'Hide tool dock' })).toHaveAttribute('aria-expanded', 'true');
  await expect(dock).toBeVisible();

  const favorite = page.getByRole('button', { name: 'Favorite Data Health', exact: true });
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Show tool dock' })).toHaveAttribute('aria-expanded', 'false');

  await page.getByRole('button', { name: 'Show tool dock' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Show tool dock' })).toHaveAttribute('aria-expanded', 'false');
  await expect(dock).toHaveAttribute('inert', '');
  const keyboardToggle = page.getByRole('button', { name: 'Show tool dock' });
  await keyboardToggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Hide tool dock' })).toHaveAttribute('aria-expanded', 'true');
  await expect(dock).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(keyboardToggle).toHaveAttribute('aria-expanded', 'false');
  await keyboardToggle.click();
  await expect(dock).toBeVisible();
  await page.locator('main').click({ position: { x: 1, y: 1 } });
  await expect(keyboardToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(dock).toHaveAttribute('inert', '');
});

test('tool dock toggle follows the mobile breakpoint and desktop navigation stays unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1099, height: 800 });
  await page.goto('/#/asset-labels');
  await expect(page.getByRole('button', { name: 'Show tool dock' })).toBeVisible();
  await expect(page.locator('.group-dock')).toHaveAttribute('inert', '');

  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.getByRole('button', { name: /tool dock/i })).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Studio tools' }).getByRole('link', { name: 'Asset labels' })).toBeVisible();
});
