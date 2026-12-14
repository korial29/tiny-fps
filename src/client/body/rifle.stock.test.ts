// The rifle reloaded in the own view without its stock going through the right arm or the chest.
import { beforeAll, describe, expect, it } from 'vitest';
import { RIFLE_RELOAD } from '../../shared/constants/guns';
import { MAPS } from '../../shared/maps';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { loadClasses } from '../classes/kit';
import { gapsOf } from '../soldier/stock.setup';
import type { Gaps } from '../soldier/stock.setup';
import { loadWeapons } from '../weapons/kit';
import { createBody } from './create';
import { DT, TEAM, eyeOf, man, watch } from './view.setup';

beforeAll(async () => {
  await loadClasses();
  await loadWeapons();
});

const world = build(MAPS.highline);
const armed: Partial<PlayerState> = { x: 16, y: 26, z: 236, rifled: true, rifle: 60, clip: 5 };
/** The butt is out of the shoulder, where the aim presses it, between these frames: later looking down, the rifle nearer the chest. */
const [OUT, BACK] = [14, 70];

/** The held range (ticks OUT to BACK) is measured every HELD-th tick, the rest every tick: drawing the body costs 20 to 40 ms a tick. Against every tick on the four cases (2026-12-14), the least gap of each asserted part in the held range moves by 1.7 mm at most (forearm 2, looking up: 8.2 to 9.9 mm, room 8.2 mm) and the upper arm by 1.0 mm (looking down: 4.2 to 5.2 mm, room 4.2 mm); the other ranges do not move. */
const HELD = 4;

/** The gaps of the ticks of the reload but those held as drawn for a look at `pitch`, the aim before it first; the ticks in between are updated, not drawn (`undefined`). */
const played = (pitch: number, woman: number): (Gaps | undefined)[] => {
  const body = createBody(world);
  body.wear(woman);
  const p = man(armed);
  watch(p, 90, body);
  const frame = (reload: number) => {
    body.update({ ...p, reload }, DT);
    const tick = RIFLE_RELOAD - reload;
    if (tick > OUT && tick < BACK && (tick - OUT) % HELD) {
      return undefined;
    }
    const out: number[] = [];
    body.draw(out, eyeOf(p), 0, pitch, 0, TEAM);
    return gapsOf(out, body.pose(eyeOf(p), 0, pitch)!);
  };
  return [0, ...Array.from({ length: RIFLE_RELOAD + 1 }, (_, i) => RIFLE_RELOAD - i)].map(frame);
};

describe("the rifle's stock over a reload in the own view (the user, 2026-12-13)", () => {
  it.each([
    ['level, the man', -0.05, 0],
    ['level, the woman', -0.05, 1],
    ['down', -0.7, 0],
    ['up', 0.6, 0],
  ])('stays out of the right arm and the chest: %s', (_, pitch, woman) => {
    const [aim, ...ticks] = played(pitch, woman);
    ticks.forEach((g, i) => {
      if (!g) {
        return;
      }
      const gap = (part: string) => g[part] ?? Infinity;
      expect(gap('chest'), `chest at ${i}`).toBeGreaterThan(0);
      // The left hand at the cell, beside the stock: a finger brushes it looking down, 1 mm.
      expect(gap('left hand'), `left hand at ${i}`).toBeGreaterThan(-0.0015);
      // The forearm past the grip's own contact, 7 cm from the wrist, in every frame: no deeper than the aim's.
      for (const part of ['forearm 3', 'forearm 4', 'forearm 5']) {
        const was = Math.min(aim![part] ?? 0, 0);
        expect(gap(part), `${part} at ${i}`).toBeGreaterThan(was - 0.006);
      }
      if (i >= OUT && i < BACK) {
        expect(gap('forearm 2'), `forearm 2 at ${i}`).toBeGreaterThan(0);
        expect(gap('shoulder and upper arm'), `upper arm at ${i}`).toBeGreaterThan(0);
      }
    });
  });
});
