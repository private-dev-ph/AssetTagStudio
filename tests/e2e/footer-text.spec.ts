import { expect, test } from '@playwright/test';

test('footer fits whole sentences before shrinking and allows enlarged text to wrap', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('.site-footer');
  const privacy = footer.locator('.footer-privacy');
  const measure = () => privacy.evaluate(paragraph => {
    const style = getComputedStyle(paragraph);
    const lines = [...paragraph.children].map(span => span.getBoundingClientRect());
    return {
      fontSize: parseFloat(style.fontSize),
      sameRow: Math.abs(lines[0].top - lines[1].top) < 1,
      wholeSentences: lines.every(rect => rect.height <= parseFloat(style.lineHeight) + 1),
      overflow: paragraph.scrollWidth - paragraph.clientWidth,
    };
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(privacy.locator('span')).toHaveCount(2);
  expect(await measure()).toMatchObject({ sameRow: true, wholeSentences: true });

  await page.setViewportSize({ width: 320, height: 800 });
  expect(await measure()).toMatchObject({ fontSize: 12, sameRow: false, wholeSentences: true });

  const assertNarrowWidths = async () => {
    for (const width of [256, 240]) {
      await footer.evaluate((element, width) => { element.style.inlineSize = `${width}px`; }, width);
      const result = await measure();
      expect(result.fontSize).toBeLessThan(12);
      expect(result.fontSize).toBeGreaterThan(10);
      expect(result).toMatchObject({ sameRow: false, wholeSentences: true, overflow: 0 });
    }
    await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  };

  await assertNarrowWidths();

  for (const fontFamily of ['Arial, sans-serif', 'DejaVu Sans, sans-serif', 'system-ui, sans-serif']) {
    await privacy.evaluate((element, value) => { element.style.fontFamily = value; }, fontFamily);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await measure()).toMatchObject({ fontSize: 12, sameRow: false, wholeSentences: true, overflow: 0 });
    await assertNarrowWidths();
  }

  await privacy.evaluate(element => { element.style.removeProperty('font-family'); });
  await privacy.evaluate(element => { element.style.fontSize = '200%'; });
  expect(await measure()).toMatchObject({ sameRow: false, wholeSentences: false, overflow: 0 });

  await privacy.evaluate(element => { element.style.removeProperty('font-size'); });
  for (const [rootFontSize, minimum] of [['125%', 12.5], ['200%', 20]] as const) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, rootFontSize);
    await footer.evaluate(element => { element.style.inlineSize = '240px'; });
    const result = await measure();
    expect(result.fontSize).toBeGreaterThanOrEqual(minimum);
    expect(result.wholeSentences).toBe(false);
    expect(result.overflow).toBe(0);
    await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  }
  await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
});
