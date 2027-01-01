import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const demo = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(demo, 'index.html'), 'utf8');
const cards = [...html.matchAll(/src="(\.\/maps\/[^"]+)"/g)].map(m => m[1]);

describe('map selection cards', () => {
  it('lists the four maps, the landing and the insurgent city', () => {
    expect(cards).toHaveLength(6);
  });
  it.each(cards)('%s is a PNG on disk (pixel art, no JPEG blur)', src => {
    expect(src.endsWith('.png')).toBe(true);
    expect(existsSync(join(demo, src))).toBe(true);
  });
});
