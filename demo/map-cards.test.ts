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

// The cards hold on the screen because they carry the picture and the name only.
describe('map selection layout', () => {
  const labels = [...html.matchAll(/<label class="map">([\s\S]*?)<\/label>/g)].map(m => m[1]);
  it('gives each card a name and no words of lore', () => {
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(label).toContain('<strong>');
      expect(label).not.toMatch(/<(p|em)[\s>]/);
    }
  });
  it("shows the chosen map's tag and lore in one panel", () => {
    expect(html.match(/id="map-info"/g)).toHaveLength(1);
    expect(html).toMatch(/id="map-info"[^>]*><em><\/em><span><\/span><\/p>/);
  });
});
