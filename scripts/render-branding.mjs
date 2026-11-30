import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/branding');
await mkdir(output, { recursive: true });

// The checked-in brand SVGs are the canonical sources so a fresh clone can
// regenerate the PNG derivatives without the original concept ZIP.
const markSource = await readFile(path.join(output, 'assettag-mark.svg'), 'utf8');
const wordmarkSource = await readFile(path.join(output, 'assettag-logo-horizontal.svg'), 'utf8');
const tagSource = await readFile(path.join(output, 'coarse-matrix-tag.svg'), 'utf8');
const checkSvgSource = (source, label) => {
  if (!source.startsWith('<svg') || /<(script|image|foreignObject)\b|\b(?:href|on\w+)\s*=/i.test(source)) {
    throw new Error(`Expected a self-contained ${label} SVG.`);
  }
};
checkSvgSource(markSource, 'mark');
checkSvgSource(wordmarkSource, 'wordmark');
checkSvgSource(tagSource, 'tag');
const modules = markSource.match(/<g id="modules" fill="currentColor">([\s\S]*?)<\/g>/)?.[1];
if (!modules) throw new Error('Could not find the canonical matrix mark paths.');
const lettering = wordmarkSource.match(/<g fill="var\(--ink\)">[\s\S]*?<\/g>\s*<g fill="var\(--muted\)">[\s\S]*?<\/g>/)?.[0];
const tagBody = tagSource
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<title[^>]*>[\s\S]*?<\/title>|<desc[^>]*>[\s\S]*?<\/desc>|<style>[\s\S]*?<\/style>/g, '')
  .trim();
if (!lettering) throw new Error('Could not find the outlined wordmark lettering paths.');

// Keep the old URL as a genuine currentColor source for inline embedding.
await writeFile(path.join(output, 'assettag-mark-currentcolor.svg'), markSource.replace(/^[ \t]*<style>[\s\S]*?<\/style>\r?\n/m, ''));
const fixedTheme = (color) => markSource.replace(/<style>[\s\S]*?<\/style>/, `<style>:root{color:${color}}</style>`);
await writeFile(path.join(output, 'assettag-mark-light.svg'), fixedTheme('#147d78'));
await writeFile(path.join(output, 'assettag-mark-dark.svg'), fixedTheme('#70c4b5'));

const socialCard = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img" aria-labelledby="title desc">
<title id="title">AssetTag Studio — spreadsheets in, labels out</title>
<desc id="desc">AssetTag Studio's Coarse Matrix wordmark. Create print-ready QR and barcode labels while inventory stays on your device.</desc>
<style>:root{color:#147d78;--ink:#20313b;--muted:#536a70}text{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}</style>
<defs><linearGradient id="wash" x2="1" y2="1"><stop stop-color="#f7f9f8"/><stop offset="1" stop-color="#e7f3f0"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#wash)"/><path d="M0 0H1200V8H0Z" fill="#147d78"/>
<text x="80" y="80" font-size="18" font-weight="700" letter-spacing="3" fill="#147d78">QR + CODE 128</text>
<text x="1120" y="80" text-anchor="end" font-size="20" fill="#536a70">tagstudio.zachcodes.dev</text>
<g transform="translate(126 119) scale(2.53)">${tagBody}<g transform="translate(24 2)">${lettering}</g></g>
<text x="130" y="365" font-size="36" font-weight="600" letter-spacing="-.6" fill="#147d78">Spreadsheets in. Labels out.</text>
<text x="132" y="417" font-size="24" fill="#536a70">Create print-ready QR and barcode labels.</text>
<text x="132" y="457" font-size="24" fill="#536a70">Your inventory stays on your device.</text>
<path d="M80 505H1120" stroke="#ccddd7"/>
<text x="80" y="556" font-size="21" fill="#536a70">CSV + Excel</text>
<text x="600" y="556" text-anchor="middle" font-size="21" fill="#536a70">Actual-size PDF sheets</text>
<text x="1120" y="556" text-anchor="end" font-size="21" fill="#536a70">No login. No uploads.</text>
</svg>`;
const logoTile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-labelledby="title desc">
<title id="title">AssetTag Studio</title><desc id="desc">White Coarse Matrix mark on a teal tile.</desc>
<rect width="512" height="512" rx="112" fill="#147d78"/><g transform="translate(62 72) scale(14)" fill="#fff">${modules}</g>
</svg>`;
const tagWordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 72" role="img" aria-labelledby="title desc">
<title id="title">AssetTag Studio</title><desc id="desc">The tilted Coarse Matrix hang tag followed by the outlined AssetTag Studio wordmark.</desc>
<style>:root{--ink:#20313b;--muted:#536a70;color:#147d78}@media(prefers-color-scheme:dark){:root{--ink:#e5eceb;--muted:#a9bbb4;color:#70c4b5}}</style>
${tagBody}<g transform="translate(24 2)">${lettering}</g></svg>`;
await writeFile(path.join(output, 'social-card.svg'), socialCard);
await writeFile(path.join(output, 'assettag-logo.svg'), logoTile);
await writeFile(path.join(output, 'assettag-logo-tag-horizontal.svg'), tagWordmark);

// The supplied ICO and raster icons are tracked at their public URLs. Only the
// social card and 512px portfolio tile are rendered from the canonical vectors.
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined, headless: true });
try {
  const page = await browser.newPage({ colorScheme: 'light' });
  for (const [svg, name, width, height] of [
    [socialCard, 'social-card.png', 1200, 630],
    [logoTile, 'assettag-logo.png', 512, 512],
  ]) {
    await page.setViewportSize({ width, height });
    await page.setContent(`<html><head><style>html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style></head><body>${svg}</body></html>`);
    await page.screenshot({ path: path.join(output, name), omitBackground: true });
  }
  console.log('Rendered the 1200×630 social card and 512×512 portfolio logo from local Coarse Matrix vectors.');
} finally {
  await browser.close();
}
