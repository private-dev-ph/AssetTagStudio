import { expect, test } from '@playwright/test';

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
