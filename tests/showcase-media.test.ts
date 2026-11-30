import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NAVIGATION } from '../src/studio/workspace';

const media = join(process.cwd(), 'docs/media');
const tools = NAVIGATION.flatMap(group => group.items.map(item => item.view));
const features = [...tools, 'printer-profiles', 'desktop-navigation', 'navigation'];

function inspectAnimation(filename: string) {
  const file = readFileSync(filename);
  expect(file.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  let declaredFrames = 0;
  let frames = 0;
  let duration = 0;
  let hasEnd = false;
  for (let offset = 8; offset < file.length;) {
    const length = file.readUInt32BE(offset);
    const end = offset + 12 + length;
    expect(end).toBeLessThanOrEqual(file.length);
    const type = file.toString('ascii', offset + 4, offset + 8);
    const start = offset + 8;
    if (type === 'acTL') {
      declaredFrames = file.readUInt32BE(start);
      expect(file.readUInt32BE(start + 4)).toBe(0);
    }
    if (type === 'fcTL') {
      frames++;
      duration += file.readUInt16BE(start + 20) / (file.readUInt16BE(start + 22) || 100);
    }
    if (type === 'IEND') hasEnd = end === file.length;
    offset = end;
  }
  expect(hasEnd).toBe(true);
  expect(frames).toBe(declaredFrames);
  expect(frames).toBeGreaterThanOrEqual(3);
  expect(duration).toBeGreaterThan(2);
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
}

describe('recorded showcase media', () => {
  it.each(features)('ships a real animation for %s', slug => {
    const size = inspectAnimation(join(media, 'features', slug + '.apng'));
    expect(size).toEqual(slug === 'navigation' ? [390, 844] : [1280, 800]);
  });

  it.each(['desktop', 'mobile'])('includes the %s workflow in the README and portfolio', device => {
    const stem = 'docs/media/walkthroughs/' + device;
    const size = inspectAnimation(stem + '.apng');
    expect(size).toEqual(device === 'desktop' ? [1280, 800] : [390, 844]);
    const poster = readFileSync(stem + '-poster.png');
    expect([poster.readUInt32BE(16), poster.readUInt32BE(20)]).toEqual(size);
    expect(readFileSync(stem + '.mp4').toString('ascii', 4, 8)).toBe('ftyp');
    const readme = readFileSync('README.md', 'utf8');
    for (const ext of ['.apng', '.mp4', '-poster.png']) expect(readme).toContain(stem + ext);
    const showcase = JSON.parse(readFileSync('portfolio-showcase.json', 'utf8'));
    const images = showcase.sections.flatMap((section: { images?: { src: string, alt: string }[] }) => section.images ?? []);
    expect(images).toContainEqual(expect.objectContaining({ src: stem + '.apng', alt: expect.any(String) }));
  });
});
