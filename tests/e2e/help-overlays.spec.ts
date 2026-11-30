import { expect, test, type Locator } from '@playwright/test';

type HintSide = 'left' | 'right' | 'vertical';

async function hintGeometry(trigger: Locator, panel: Locator) {
  const panelId = await panel.getAttribute('id');
  return trigger.evaluate((anchor, id) => {
    const popup = document.getElementById(id)!;
    const a = anchor.getBoundingClientRect();
    const p = popup.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const side: HintSide = p.left >= a.right ? 'right' : p.right <= a.left ? 'left' : 'vertical';
    const overlap = Math.max(0, Math.min(a.bottom, p.bottom) - Math.max(a.top, p.top));
    const gap = side === 'right' ? p.left - a.right : side === 'left' ? a.left - p.right : Math.min(Math.abs(p.top - a.bottom), Math.abs(a.top - p.bottom));
    return {
      side, gap, overlap,
      left: p.left, right: p.right, top: p.top, bottom: p.bottom,
      anchor: { centerY: a.top + a.height / 2 },
      viewport: { width: viewportWidth, height: viewportHeight },
    };
  }, panelId!);
}

function expectHorizontalPlacement(geometry: Awaited<ReturnType<typeof hintGeometry>>, side: Exclude<HintSide, 'vertical'>) {
  expect(geometry.side).toBe(side);
  expect(['left', 'right']).toContain(geometry.side);
  expect(geometry.gap).toBeGreaterThanOrEqual(7);
  expect(geometry.gap).toBeLessThanOrEqual(9);
  expect(geometry.overlap).toBeGreaterThan(0);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.viewport.width);
  expect(geometry.top).toBeGreaterThanOrEqual(0);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewport.height);
}

test('page help previews on focus and hover, pins on click, and dismisses on Escape or outside click', async ({ page }) => {
  await page.goto('/#/asset-labels');
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  const panelId = await trigger.getAttribute('aria-controls');
  const panel = page.locator(`[id="${panelId}"]`);

  await trigger.focus();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await panel.evaluate((element: HTMLElement) => { element.tabIndex = -1; element.focus(); });
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();

  await trigger.evaluate((element: HTMLElement) => element.blur());
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');

  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.locator('h1').click({ position: { x: 2, y: 2 } });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveAttribute('aria-hidden', 'true');
});

test('page and contextual hints choose a readable side with a gap and vertical overlap', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/#/asset-labels');
    const heading = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
    const headingPanel = page.locator(`[id="${await heading.getAttribute('aria-controls')}"]`);
    const before = await page.locator('.workspace').boundingBox();
    await heading.focus();
    await expect(headingPanel).toBeVisible();
    const pageGeometry = await hintGeometry(heading, headingPanel);
    expectHorizontalPlacement(pageGeometry, viewport.width < 1100 ? 'left' : 'right');
    const during = await page.locator('.workspace').boundingBox();
    expect(during?.height).toBe(before?.height);
    await page.keyboard.press('Escape');

    await page.goto('/#/calibration');
    const contextual = page.getByRole('button', { name: 'Printer profile details' });
    const contextualPanel = page.locator(`[id="${await contextual.getAttribute('aria-controls')}"]`);
    await contextual.hover();
    await expect(contextual).toHaveAttribute('aria-expanded', 'true');
    const triggerBox = (await contextual.boundingBox())!;
    await page.mouse.move(triggerBox.x + triggerBox.width / 2, triggerBox.y + triggerBox.height / 2);
    const contextualGeometry = await hintGeometry(contextual, contextualPanel);
    expectHorizontalPlacement(contextualGeometry, 'right');
    const panelBox = (await contextualPanel.boundingBox())!;
    const panelTargetX = contextualGeometry.side === 'left' ? panelBox.x + panelBox.width - 8 : panelBox.x + 8;
    const panelTargetY = Math.max(panelBox.y + 8, Math.min(contextualGeometry.anchor.centerY, panelBox.y + panelBox.height - 8));
    await page.mouse.move(panelTargetX, panelTargetY, { steps: 8 });
    await expect(contextual).toHaveAttribute('aria-expanded', 'true');
    await contextual.click();
    await expect(contextual).toHaveAttribute('aria-expanded', 'true');
    await page.locator('h1').click({ position: { x: 2, y: 2 } });
    await expect(contextual).toHaveAttribute('aria-expanded', 'false');
  }
});

test('a narrow side slot fits normal hint text and enlarged text gets a full-width fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/#/calibration');
  const trigger = page.getByRole('button', { name: 'Printer profile details' });
  const panel = page.locator(`[id="${await trigger.getAttribute('aria-controls')}"]`);
  await trigger.scrollIntoViewIfNeeded();
  // Leave 100px for the panel after the 8px gap and 12px viewport gutter.
  await trigger.evaluate(button => {
    button.style.width = `${document.documentElement.clientWidth - button.getBoundingClientRect().left - 120}px`;
  });
  await trigger.focus();
  await expect(panel).toBeVisible();
  await expect(async () => expectHorizontalPlacement(await hintGeometry(trigger, panel), 'right')).toPass();
  await page.keyboard.press('Escape');
  await panel.locator('.hint-panel-copy').evaluate(copy => { copy.style.fontSize = '24px'; });
  await trigger.click();
  await expect(panel).toBeVisible();
  const fallback = await hintGeometry(trigger, panel);
  expect(fallback.side).toBe('vertical');
  expect(fallback.left).toBeGreaterThanOrEqual(0);
  expect(fallback.right).toBeLessThanOrEqual(fallback.viewport.width);
  expect(fallback.top).toBeGreaterThanOrEqual(0);
  expect(fallback.bottom).toBeLessThanOrEqual(fallback.viewport.height);
});

test('pinned page hints reposition through resize and scroll, then close when their anchor leaves view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 812 });
  await page.goto('/#/asset-labels');
  await page.getByRole('button', { name: 'Try sample data', exact: true }).click();
  await expect(page.getByText('demo-assets.csv', { exact: true })).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  const panel = page.locator(`[id="${await trigger.getAttribute('aria-controls')}"]`);
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await page.setViewportSize({ width: 320, height: 420 });
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toBeInViewport();
  expectHorizontalPlacement(await hintGeometry(trigger, panel), 'left');

  await page.evaluate(() => window.scrollBy(0, 24));
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toBeInViewport();
  expectHorizontalPlacement(await hintGeometry(trigger, panel), 'left');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(trigger).not.toBeInViewport();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveAttribute('aria-hidden', 'true');
});

test('touch taps open and dismiss the page help without hover', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/#/asset-labels');
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  const box = (await trigger.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await context.close();
});

test('selecting help text preserves the preview until an explicit dismissal', async ({ page }) => {
  await page.goto('/#/asset-labels');
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  const panel = page.locator(`[id="${await trigger.getAttribute('aria-controls')}"]`);
  await trigger.hover();
  await expect(panel).toBeVisible();
  await panel.evaluate(element => {
    const text = element.querySelector('.hint-panel-copy')?.firstChild;
    if (!text) throw new Error('Help copy is missing.');
    const range = document.createRange();
    range.selectNodeContents(text);
    document.getSelection()?.addRange(range);
  });
  await page.mouse.move(2, 2);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.locator('h1').click({ position: { x: 2, y: 2 } });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('selecting unrelated page text does not pin a hovered help preview', async ({ page }) => {
  await page.goto('/#/asset-labels');
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.welcome-card p').evaluate(element => {
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(element);
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  await page.mouse.move(2, 2);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false', { timeout: 1000 });
});

test('overlay opacity reverses smoothly and reduced motion removes the transition', async ({ page }) => {
  await page.goto('/#/asset-labels');
  const trigger = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
  const panel = page.locator(`[id="${await trigger.getAttribute('aria-controls')}"]`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await trigger.click();
  const transition = await panel.evaluate(element => getComputedStyle(element).transitionDuration);
  expect(transition.split(',').some(value => Number.parseFloat(value) > 0)).toBe(true);
  await trigger.click();
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await panel.evaluate(element => getComputedStyle(element).transitionDuration)).toBe('0s');
});
