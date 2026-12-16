import { describe, expect, it } from 'vitest';
import { NEIGHBOURS, PALACE, TERRITORIES } from '../../../src/client/conquest/data';
import { blob } from './terrain';
import { MOON, SERAPH_RIM, W } from './data';
import { areas, IDS, indexOf, links, NONE, territoryAt } from './territories';

const pair = (a: string, b: string) => [a, b].sort().join('|');

describe('conquest map territories', () => {
  const a = areas();

  it('draws the 12 territories and the palace, each a sizeable single piece', () => {
    expect(IDS).toEqual([...TERRITORIES.map(t => t.id), PALACE]);
    IDS.forEach((id, i) => {
      expect(a.sizes[i], id).toBeGreaterThan(1500);
      // One piece: a flood from its first pixel reaches all of it.
      const seen = new Set([a.cells[i][0]]);
      for (const k of seen) {
        for (const o of [k + 1, k - 1, k + W, k - W]) {
          if (a.at[o] == i && !seen.has(o)) {
            seen.add(o);
          }
        }
      }
      expect(seen.size, id).toBe(a.sizes[i]);
    });
  });

  it('shows exactly the conquest adjacency: shared borders, or links where none is shared', () => {
    const want = new Set(
      Object.entries(NEIGHBOURS).flatMap(([id, ns]) => ns.map(n => pair(id, n))),
    );
    const borders = new Set(a.borders.map(([x, y]) => pair(x, y)));
    const linked = new Set(links().map(l => pair(l.a, l.b)));
    for (const l of linked) {
      expect(borders.has(l), l).toBe(false);
    }
    expect(new Set([...borders, ...linked])).toEqual(want);
  });

  it('starts and ends each link in its two territories', () => {
    for (const l of links()) {
      expect(territoryAt(l.from.x, l.from.y)).toBe(l.ia);
      expect(territoryAt(l.to.x, l.to.y)).toBe(l.ib);
    }
  });

  it('puts each territory on its region and its anchor inside it', () => {
    const region = (id: string) => TERRITORIES.find(t => t.id == id)?.region;
    IDS.forEach((id, i) => {
      const p = a.anchors[i];
      expect(territoryAt(p.x, p.y), id).toBe(i);
      if (region(id) == 'tranquility') {
        expect(Math.hypot(p.x - MOON.x, p.y - MOON.y)).toBeLessThan(MOON.r);
      } else if (region(id) == 'seraphfall') {
        expect(blob(p.x, p.y, SERAPH_RIM, 6)).toBeLessThan(1);
      } else if (region(id) == 'highline') {
        expect(p.x).toBeLessThan(300);
      } else if (region(id) == 'landfall') {
        expect(p.x).toBeGreaterThan(290);
      }
    });
    expect(territoryAt(-1, 5)).toBe(NONE);
    expect(indexOf(PALACE)).toBe(12);
  });
});
