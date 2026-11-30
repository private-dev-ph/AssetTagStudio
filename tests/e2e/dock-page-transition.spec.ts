import { expect, test } from '@playwright/test';

for (const state of ['open', 'collapsed'] as const) {
  test(`the ${state} dock stays painted above a page fade`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 520 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/#/asset-labels');
    const toggle = page.getByRole('button', { name: 'Show tool dock' });
    const dock = page.getByRole('navigation', { name: 'Tool groups' });
    if (state === 'open') await toggle.click();
    const control = state === 'open' ? dock : toggle;
    await control.evaluate(async element => {
      await Promise.all(element.getAnimations().map(animation => animation.finished));
    });
    const icon = state === 'open' ? dock.getByRole('link', { name: 'Create' }).locator('svg') : toggle.locator('svg');
    const box = (await icon.boundingBox())!;
    const clip = { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.width), height: Math.ceil(box.height) };
    const before = await page.screenshot({ clip });
    await page.evaluate(() => {
      document.addEventListener('animationstart', function freezeWorkspace(event) {
        if (!event.animationName.startsWith('studio-tool-')) return;
        document.removeEventListener('animationstart', freezeWorkspace);
        for (const animation of document.getAnimations()) {
          if (animation instanceof CSSAnimation && animation.animationName.startsWith('studio-tool-')) {
            animation.pause();
            animation.currentTime = 120;
          }
        }
        document.documentElement.dataset.dockFadeSample = 'ready';
      });
    });
    await page.getByRole('navigation', { name: 'Studio tools' }).getByRole('link', { name: 'Cable labels' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-dock-fade-sample', 'ready');
    await expect(control).toBeVisible();
    expect((await page.screenshot({ clip })).equals(before)).toBe(true);
    await page.evaluate(() => document.getAnimations().forEach(animation => animation.play()));
    await expect(page.getByRole('heading', { name: 'Cable labels' })).toBeVisible();
    if (state === 'open') {
      await page.getByRole('button', { name: 'Go to Asset Labels' }).click();
      await expect(page.getByRole('heading', { name: 'Asset labels', exact: true })).toBeVisible();
      await expect(dock).toBeVisible();
    }
  });
}
