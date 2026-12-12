import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { crawl } from './crawl';
import { CRAWL } from './data/crawl';

describe('the arcs over the Tesla gun’s coils', () => {
  it('are none with no bolt out, more as it strains, and leap to the glove past CRAWL.jump', () => {
    expect(crawl(1, 0)).toEqual([]);
    const count = (k: number) => {
      let n = 0;
      for (let t = 0; t < 2; t += 1 / CRAWL.rate) {
        n += crawl(t, k).length / STRIDE;
      }
      return n;
    };
    expect(count(1)).toBeGreaterThan(0);
    expect(count(CRAWL.jump + 1)).toBeGreaterThan(count(1) * 1.3);
  });

  it('stay round the coils, ahead of the grip', () => {
    const v = crawl(0.5, 3);
    for (let i = 0; i < v.length; i += STRIDE) {
      expect(v[i + 2]).toBeLessThan(-0.15);
      expect(v[i + 2]).toBeGreaterThan(-0.5);
    }
  });
});
