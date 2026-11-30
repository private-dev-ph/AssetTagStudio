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

  for (const width of [256, 240]) {
    await footer.evaluate((element, width) => { element.style.inlineSize = `${width}px`; }, width);
    const result = await measure();
    expect(result.fontSize).toBeLessThan(12);
    expect(result.fontSize).toBeGreaterThan(10);
    expect(result).toMatchObject({ sameRow: false, wholeSentences: true, overflow: 0 });
  }

  await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  await privacy.evaluate(element => { element.style.fontSize = '200%'; });
  expect(await measure()).toMatchObject({ sameRow: false, wholeSentences: false, overflow: 0 });
});
