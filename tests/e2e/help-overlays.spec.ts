import { expect, test } from '@playwright/test';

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

test('page and contextual overlays fit the viewport, cross the pointer gap, and do not move layout', async ({ page }) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/#/asset-labels');
    const heading = page.getByRole('button', { name: 'Help for Asset labels', exact: true });
    const headingPanel = page.locator(`[id="${await heading.getAttribute('aria-controls')}"]`);
    const before = await page.locator('.workspace').boundingBox();
    await heading.click();
    await expect(headingPanel).toBeVisible();
    const geometry = await headingPanel.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, height: rect.height };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.top).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(viewport.width);
    expect(geometry.bottom).toBeLessThanOrEqual(viewport.height);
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
    const panelBox = (await contextualPanel.boundingBox())!;
    await page.mouse.move(panelBox.x + Math.min(10, panelBox.width / 2), panelBox.y + 10, { steps: 6 });
    await expect(contextual).toHaveAttribute('aria-expanded', 'true');
    await contextual.click();
    await expect(contextual).toHaveAttribute('aria-expanded', 'true');
    await page.locator('h1').click({ position: { x: 2, y: 2 } });
    await expect(contextual).toHaveAttribute('aria-expanded', 'false');
  }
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
