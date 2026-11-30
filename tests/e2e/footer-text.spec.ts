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
  await expect.poll(measure).toMatchObject({ fontSize: 12, sameRow: true, wholeSentences: true, overflow: 0 });

  await page.setViewportSize({ width: 320, height: 800 });
  await expect.poll(measure).toMatchObject({ fontSize: 12, sameRow: false, wholeSentences: true, overflow: 0 });

  const assertNarrowWidths = async () => {
    for (const width of [256, 240]) {
      await footer.evaluate((element, width) => { element.style.inlineSize = `${width}px`; }, width);
      await expect.poll(measure).toMatchObject({ sameRow: false, wholeSentences: true, overflow: 0 });
      const result = await measure();
      expect(result.fontSize).toBeLessThanOrEqual(12);
      expect(result.fontSize).toBeGreaterThan(10);
    }
    await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  };

  await assertNarrowWidths();

  for (const fontFamily of ['Arial, sans-serif', 'DejaVu Sans, sans-serif', 'system-ui, sans-serif']) {
    await privacy.evaluate((element, value) => { element.style.fontFamily = value; }, fontFamily);
    await page.setViewportSize({ width: 320, height: 800 });
    await expect.poll(measure).toMatchObject({ fontSize: 12, sameRow: false, wholeSentences: true, overflow: 0 });
    await assertNarrowWidths();
  }

  // Give the wider text just enough room at 11px. This exercises shrinking on any system font.
  const widthForEleven = await privacy.evaluate(paragraph => {
    paragraph.style.letterSpacing = '2px';
    const sample = paragraph.lastElementChild!.cloneNode(true) as HTMLElement;
    sample.style.cssText = 'position:absolute; visibility:hidden; inline-size:max-content; white-space:nowrap; font-size:11px';
    paragraph.append(sample);
    const gutters = paragraph.parentElement!.getBoundingClientRect().width - paragraph.getBoundingClientRect().width;
    const width = Math.ceil(sample.getBoundingClientRect().width + gutters);
    sample.remove();
    return width;
  });
  await footer.evaluate((element, width) => { element.style.inlineSize = width + 'px'; }, widthForEleven);
  await expect.poll(async () => (await measure()).fontSize).toBeCloseTo(11, 0);
  await expect.poll(measure).toMatchObject({ sameRow: false, wholeSentences: true, overflow: 0 });

  await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  await privacy.evaluate(element => { element.style.removeProperty('font-family'); });
  await privacy.evaluate(element => { element.style.removeProperty('letter-spacing'); });
  await privacy.evaluate(element => { element.style.fontSize = '200%'; });
  await expect.poll(measure).toMatchObject({ sameRow: false, wholeSentences: false, overflow: 0 });

  await privacy.evaluate(element => { element.style.removeProperty('font-size'); });
  for (const [rootFontSize, minimum] of [['125%', 12.5], ['200%', 20]] as const) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, rootFontSize);
    await footer.evaluate(element => { element.style.inlineSize = '240px'; });
    await expect.poll(async () => (await measure()).fontSize).toBeGreaterThanOrEqual(minimum);
    await expect.poll(measure).toMatchObject({ overflow: 0 });
    const result = await measure();
    expect(result.fontSize).toBeGreaterThanOrEqual(minimum);
    expect(result.overflow).toBe(0);
    if (rootFontSize === '200%') expect(result.wholeSentences).toBe(false);
    await footer.evaluate(element => { element.style.removeProperty('inline-size'); });
  }
  await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
});
