import { expect, test } from '@playwright/test';

test('pressing the current dock item preserves its badge and keyboard focus ring', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/favorites');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  const link = dock.getByRole('link', { name: 'Favorites', exact: true });
  const indicator = dock.locator('.dock-indicator');
  await link.hover();
  await dock.evaluate(async panel => { await Promise.all(panel.getAnimations().map(a => a.finished)); });
  const clip = (await indicator.boundingBox())!;
  const before = await page.screenshot({ clip });
  await page.mouse.down();
  await link.evaluate(async element => { await Promise.all(element.getAnimations().map(a => a.finished)); });
  expect((await page.screenshot({ clip })).equals(before)).toBe(true);
  await page.mouse.up();
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'true');
  await expect(page).toHaveURL(/#\/favorites$/);
  expect((await page.screenshot({ clip })).equals(before)).toBe(true);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(link).toBeFocused();
  await expect(indicator).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(link).toBeFocused();
  await expect(indicator).toHaveCSS('outline-style', 'solid');
});

for (const viewport of [{ width: 320, height: 640 }, { width: 393, height: 852 }, { width: 844, height: 390 }]) {
  test(`the active dock icon lifts with its highlight at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/favorites');
    if (viewport.width === 320) await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.getByRole('button', { name: 'Show tool dock' }).click();
    const dock = page.getByRole('navigation', { name: 'Tool groups' });
    for (const link of await dock.getByRole('link').all()) {
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'true');
      const geometry = await dock.evaluate(nav => {
        const dot = nav.querySelector('.dock-dot')!.getBoundingClientRect();
        const label = nav.querySelector('a[aria-current] span')!.getBoundingClientRect();
        const active = nav.querySelector('a[aria-current] svg')!.getBoundingClientRect();
        const idle = nav.querySelector('a:not([aria-current]) svg')!.getBoundingClientRect();
        const tray = nav.getBoundingClientRect();
        const crest = nav.querySelector('.dock-crest-edge')!.getBoundingClientRect();
        const style = getComputedStyle(nav);
        return {
          lift: (idle.y + idle.height / 2) - (active.y + active.height / 2),
          offsetX: (dot.x + dot.width / 2) - (active.x + active.width / 2),
          offsetY: (dot.y + dot.height / 2) - (active.y + active.height / 2),
          labelGap: label.top - dot.bottom,
          iconPadding: (dot.width - active.width) / 2,
          seamOffset: crest.bottom - (tray.top + parseFloat(style.borderTopWidth) / 2),
          flatEdgeClearance: Math.min(crest.left - tray.left - parseFloat(style.borderTopLeftRadius),
            tray.right - parseFloat(style.borderTopRightRadius) - crest.right),
        };
      });
      expect(geometry.lift).toBeCloseTo(8, 0);
      expect(Math.abs(geometry.offsetX)).toBeLessThan(1);
      expect(Math.abs(geometry.offsetY)).toBeLessThan(1);
      expect(geometry.labelGap).toBeGreaterThanOrEqual(1);
      expect(geometry.iconPadding).toBeGreaterThanOrEqual(5.9);
      expect(Math.abs(geometry.seamOffset)).toBeLessThan(.75);
      expect(geometry.flatEdgeClearance).toBeGreaterThanOrEqual(-.5);
    }
  });
}

test('the dock stretches on a long jump and settles around the selected icon', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/favorites');
  await page.getByRole('button', { name: 'Show tool dock' }).click();
  const dock = page.getByRole('navigation', { name: 'Tool groups' });
  const motion = await dock.evaluate(nav => new Promise<{ width: number; height: number } | null>(resolve => {
    const dot = nav.querySelector('.dock-dot')!;
    const changed = new MutationObserver(() => {
      changed.disconnect();
      const animation = dot.getAnimations()[0];
      if (!animation) return resolve(null);
      animation.pause();
      animation.currentTime = Number(animation.effect!.getTiming().duration) * .4;
      const scale = new DOMMatrixReadOnly(getComputedStyle(dot).transform);
      animation.play();
      resolve({ width: scale.a, height: scale.d });
    });
    changed.observe(nav, { attributes: true, attributeFilter: ['data-active'] });
    nav.querySelector<HTMLAnchorElement>('a:last-child')!.click();
  }));
  expect(motion?.width).toBeGreaterThan(1.2);
  expect(motion?.height).toBeLessThan(.9);
  await expect(dock.getByRole('link', { name: 'Tools' })).toHaveAttribute('aria-current', 'true');
  const centerError = () => dock.evaluate(nav => {
    const dot = nav.querySelector('.dock-dot')!.getBoundingClientRect();
    const icon = nav.querySelector('a[aria-current] svg')!.getBoundingClientRect();
    return Math.max(Math.abs(icon.x + icon.width / 2 - dot.x - dot.width / 2),
      Math.abs(icon.y + icon.height / 2 - dot.y - dot.height / 2));
  });
  await expect.poll(centerError).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await dock.getByRole('link', { name: 'Favorites' }).click();
  await expect(dock).toHaveAttribute('data-active', 'Favorites');
  expect(await dock.locator('.dock-dot').evaluate(dot => dot.getAnimations().length)).toBe(0);
  expect(await centerError()).toBeLessThan(2);
});
