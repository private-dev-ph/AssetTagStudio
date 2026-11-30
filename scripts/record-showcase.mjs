import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const media = path.join(root, 'docs/media');
const base = new URL(process.env.SHOWCASE_URL || 'http://127.0.0.1:4173/');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) throw new Error('Serve the showcase build on loopback.');
const groups = {
  overview: 'captureOverview',
  'data-tools': 'captureDataTools',
  'workspace-tools': 'captureWorkspaceTools',
  'print-tools': 'capturePrintTools',
};
const [group = 'all', ...only] = process.argv.slice(2);
if (group !== 'all' && !Object.hasOwn(groups, group)) throw new Error('Unknown showcase group: ' + group);
const recorded = new Set();
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });

async function record(slug, scenario, { mobile = false, walkthrough = false } = {}) {
  if (only.length && !only.includes(slug)) return;
  if (!/^[a-z0-9-]+$/.test(slug) || recorded.has(slug)) throw new Error('Invalid or duplicate recording: ' + slug);
  const work = path.join(root, 'test-results/showcase', slug);
  const output = path.join(media, walkthrough ? 'walkthroughs' : 'features', slug + '.apng');
  await mkdir(work, { recursive: true });
  await mkdir(path.dirname(output), { recursive: true });
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
    colorScheme: 'light', locale: 'en-US', timezoneId: 'UTC' });
  console.log('Recording ' + slug);
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base.href);
    await expect(page.getByRole('button', { name: 'Try sample data' })).toBeVisible();
    await page.locator('.brand img').evaluate(image => image.decode());

    async function openTool(view) {
      const href = '#/' + view;
      if (new URL(page.url()).hash === href) return;
      if (view === 'favorites') {
        const shortcut = page.getByRole('navigation', { name: 'Favorite shortcuts' }).getByRole('link', { name: 'Favorites', exact: true });
        if (await shortcut.isVisible()) {
          await shortcut.click();
          return;
        }
      }
      const link = page.getByRole('navigation', { name: 'Studio tools' }).locator('a[href="' + href + '"]');
      if (mobile && !await link.isVisible()) {
        const toggle = page.getByRole('button', { name: 'Show tool dock' });
        if (await toggle.isVisible()) await toggle.click();
        const groupName = view === 'favorites' ? 'Favorites' : await link.locator('..').locator('p').innerText();
        await page.getByRole('navigation', { name: 'Tool groups' }).getByRole('link', { name: groupName, exact: true }).click();
      }
      if (new URL(page.url()).hash !== href) await link.click();
      await expect.poll(() => new URL(page.url()).hash).toBe(href);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    }

    async function loadSample(name = 'demo-assets.csv') {
      if (path.basename(name) !== name) throw new Error('Use a sample from public/examples.');
      await openTool('asset-labels');
      const sample = page.getByRole('button', { name: 'Try sample data' });
      if (name === 'demo-assets.csv' && await sample.isVisible()) await sample.click();
      else await page.getByLabel('Choose a CSV or Excel file').setInputFiles(path.join(root, 'public/examples', name));
      await expect(page.getByRole('heading', { name: 'Choose assets' })).toBeVisible();
      await expect(page.locator('.workspace-status')).toContainText('rows');
    }

    const cdp = await context.newCDPSession(page);
    const frames = [];
    let live = [];
    let lastTime = 0;
    cdp.on('Page.screencastFrame', event => {
      void cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
      const now = event.metadata.timestamp * 1000;
      if (frames.length && now - lastTime >= 75) {
        live.push(event.data);
        if (live.length > 30) live.splice(1, 1);
        lastTime = now;
      }
    });
    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
    async function save(bytes, hold, keyframe) {
      const filename = String(frames.length).padStart(3, '0') + '.png';
      await writeFile(path.join(work, filename), bytes);
      frames.push({ filename, hold, keyframe });
    }
    async function frame({ focus, hold = 1450 } = {}) {
      if (focus) {
        await focus.scrollIntoViewIfNeeded();
        await focus.evaluate(el => {
          const rect = el.getBoundingClientRect();
          if (rect.height >= innerHeight * .75) el.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
      }
      // Let the app finish its own route or dock animation before the reading pause.
      await page.waitForTimeout(400);
      const still = await page.screenshot({ caret: 'hide' });
      const changed = live;
      live = [];
      const count = Math.min(changed.length, 6);
      for (let i = 0; i < count; i++) {
        const at = Math.floor(i * changed.length / count);
        await save(Buffer.from(changed[at], 'base64'), 95, false);
      }
      await save(still, hold, true);
    }
    await scenario({ page, frame, openTool, loadSample, mobile });
    await cdp.send('Page.stopScreencast');
    await cdp.detach();
    if (errors.length) throw new Error(errors.join('\n'));
    if (frames.filter(item => item.keyframe).length < 3) throw new Error('Recording needs at least three demonstrated states: ' + slug);
    await writeFile(path.join(work, 'frames.json'), JSON.stringify(frames));
    execFileSync(process.env.SHOWCASE_PYTHON || 'python', [path.join(root, 'scripts/showcase/encode.py'), work, output, ...(walkthrough ? ['--video'] : [])], { stdio: 'inherit' });
    recorded.add(slug);
  } finally { await context.close(); }
}

try {
  for (const [name, entry] of Object.entries(groups)) {
    if (group !== 'all' && group !== name) continue;
    const scenarios = await import('./showcase/' + name + '.mjs');
    await scenarios[entry]({ record });
  }
  for (const slug of only) if (!recorded.has(slug)) throw new Error('No matching recording: ' + slug);
} finally { await browser.close(); }
