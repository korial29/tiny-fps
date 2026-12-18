import { describe, expect, it } from 'vitest';
import { NEUTRAL } from '../../../src/client/conquest/data';
import { begin } from '../../../src/client/conquest/state';
import type { Change } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { REPLAY, W } from './data';
import {
  hurriedStart,
  lengthOf,
  ordered,
  ownersBefore,
  plan,
  progress,
  sourcesOf,
  spreadOf,
} from './replay';
import { areas, indexOf, links } from './territories';

const T = ROLE.MARINE;
const N = ROLE.NINJA;
const K = ROLE.HUNTER;

// A turn: the player takes Salt Flats, Hyōkō takes Dust Basin from Krigare, raiders take Gutter Mile.
const LOG: Change[] = [
  { territory: 'dust-basin', from: NEUTRAL, to: N, cause: 'expand' },
  { territory: 'salt-flats', from: K, to: T, cause: 'attack' },
  { territory: 'gutter-mile', from: T, to: NEUTRAL, cause: 'raid' },
];
const after = (() => {
  const o = { ...begin(T, 3, 1).owners };
  for (const c of LOG) {
    o[c.territory] = c.to;
  }
  o['silent-ridge'] = N;
  return o;
})();

describe('conquest map replay', () => {
  const a = areas();

  it('undoes a turn to the owners before it', () => {
    const before = ownersBefore(after, LOG);
    expect(before['salt-flats']).toBe(K);
    expect(before['dust-basin']).toBe(NEUTRAL);
    expect(before['gutter-mile']).toBe(T);
  });

  it("plays the player's changes first, then the rivals' in order", () => {
    expect(ordered(LOG, T).map(c => c.territory)).toEqual([
      'salt-flats',
      'dust-basin',
      'gutter-mile',
    ]);
  });

  it('ends a hurried replay at once: every step done on the next frame', () => {
    const steps = plan(a, LOG, after, T);
    const now = 12_345;
    const t = (now - hurriedStart(steps, now)) / 1000;
    expect(t).toBeGreaterThan(lengthOf(steps));
    for (const s of steps) {
      expect(progress(s, t)).toEqual({ arrow: 1, spread: 1 });
    }
  });

  it('times the changes one after another, an arrow only for enemies', () => {
    const steps = plan(a, LOG, after, T);
    expect(steps.map(s => s.change.territory)).toEqual(['salt-flats', 'dust-basin', 'gutter-mile']);
    let last = -1;
    for (const s of steps) {
      expect(s.start).toBeGreaterThan(last);
      expect(s.spread).toBeGreaterThan(s.start);
      expect(s.end - s.spread).toBeCloseTo(REPLAY.spread);
      last = s.end;
    }
    expect(lengthOf(steps)).toBeCloseTo(last + REPLAY.hold);
    const [mine, rival, raid] = steps;
    expect(mine.arrow).toBeUndefined();
    // Salt Flats is taken from Antenna Row, the player's, across their border.
    expect(mine.attackers[0]).toBe(indexOf('antenna-row'));
    // Hyōkō reaches Dust Basin from Silent Ridge, its own: an arrow between their anchors.
    expect(rival.attackers).toEqual([indexOf('silent-ridge')]);
    expect(rival.arrow).toEqual({
      from: a.anchors[indexOf('silent-ridge')],
      to: a.anchors[rival.index],
    });
    // Raiders come from the wild.
    expect(raid.attackers).toEqual([]);
    expect(raid.arrow?.to).toEqual(a.anchors[raid.index]);
    expect(raid.before['salt-flats']).toBe(T);
  });

  it('tells how far a step has gone', () => {
    const [s] = plan(a, LOG, after, T);
    expect(progress(s, s.start - 1)).toEqual({ arrow: 0, spread: 0 });
    expect(progress(s, (s.spread + s.end) / 2).spread).toBeCloseTo(0.5);
    expect(progress(s, s.end + 1)).toEqual({ arrow: 1, spread: 1 });
  });

  it('spreads a colour from the border with the attacker over the whole territory', () => {
    const i = indexOf('salt-flats');
    const from = sourcesOf(a, i, [indexOf('antenna-row')]);
    expect(from.length).toBeGreaterThan(5);
    // The sources lie on Salt Flats' west side, towards Antenna Row.
    const x = from.reduce((s, k) => s + (k % W), 0) / from.length;
    expect(x).toBeLessThan(a.anchors[i].x);
    const { dist, max } = spreadOf(a, i, from);
    expect(max).toBeGreaterThan(20);
    for (const k of a.cells[i]) {
      expect(dist[k]).toBeGreaterThanOrEqual(0);
    }
    from.forEach(k => expect(dist[k]).toBe(0));
  });

  it('spreads from the link across space, or from all round when no one is next to it', () => {
    const basin = indexOf('dust-basin');
    const link = links().find(l => l.b == 'dust-basin')!;
    expect(sourcesOf(a, basin, [indexOf('wreck-point')])).toEqual([link.to.y * W + link.to.x]);
    const all = sourcesOf(a, basin, []);
    expect(all.length).toBe(a.cells[basin].filter(k => a.edge[k]).length);
  });
});
