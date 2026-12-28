import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../src/shared/kit';
import { decode } from '../../art';
import { recolour } from '../recolour';
import { STORY_KEYS } from '../story/keys';
import { loadStory } from '../story/load';
import { createActors } from './actors';
import { actingOf } from './fighters';
import { LOOP, NIGHT } from './night';

const FACTIONS = [
  ['briefing-infiltration', ROLE.MARINE, ROLE.HUNTER],
  ['briefing-infiltration-krigare', ROLE.HUNTER, ROLE.MARINE],
  ['briefing-infiltration-hyoko', ROLE.NINJA, ROLE.HUNTER],
] as const;

/** Right of every fighter: where the searchlight's pool may go. */
const CLEAR = 320;

describe('the infiltration’s night in motion (the user, 2026-12-28)', () => {
  it('brings every figure round together', () => {
    for (const { who, play } of NIGHT) {
      expect([who, play!.frames.reduce((a, b) => a + b, 0)]).toEqual([who, LOOP]);
      expect(play!.poses).toHaveLength(play!.frames.length);
    }
  });

  it('slides the beam from one place to the next, never further', () => {
    const { poses } = NIGHT.find(a => a.who == 'beam')!.play!;
    poses.forEach((p, i) =>
      expect(Math.abs(p - poses[(i + 1) % poses.length])).toBeLessThanOrEqual(1),
    );
  });

  it.each(FACTIONS)('loops with no jump, no light on the fighter: %s', async (name, own, rival) => {
    const art = await loadStory(name);
    const [w] = art.size;
    const cels = await art.actors!();
    const acts = actingOf(name)!;
    expect(acts).toEqual(NIGHT);
    for (const { who, play } of acts) {
      expect(Math.max(...play!.poses)).toBe(cels.figures[who].poses.length - 1);
    }
    for (const [x] of cels.figures.beam.poses) {
      expect(x).toBeGreaterThan(CLEAR);
    }
    const [x, , cw] = cels.figures.fighter.poses[1];
    expect(x + cw).toBeLessThan(CLEAR);
    const pick = recolour(art.pick, own, rival);
    const still = decode(pick, STORY_KEYS);
    const figures = createActors(still, w, [pick[0], STORY_KEYS], cels, acts);
    const at = (n: number) => {
      const out = still.slice();
      figures.clear(out);
      figures.step(n, out);
      return Buffer.from(out);
    };
    expect(at(LOOP).equals(at(0))).toBe(true);
    expect(at(LOOP / 2).equals(at(0))).toBe(false);
    // The first frame is the still picture, a hair of light in the air apart.
    const first = at(0);
    let moved = 0;
    for (let i = 0; i < first.length; i++) {
      moved = Math.max(moved, Math.abs(first[i] - still[i]));
    }
    expect(moved).toBeLessThan(56);
  });
});
