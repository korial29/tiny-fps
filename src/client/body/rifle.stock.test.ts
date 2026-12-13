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

/** The gaps of each tick of the reload as drawn for a look at `pitch`, the aim before it first. */
const played = (pitch: number, woman: number): Gaps[] => {
  const body = createBody(world);
  body.wear(woman);
  const p = man(armed);
  watch(p, 90, body);
  const frame = (reload: number) => {
    body.update({ ...p, reload }, DT);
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
      const gap = (part: string) => g[part] ?? Infinity;
      expect(gap('chest'), `chest at ${i}`).toBeGreaterThan(0);
      // The left hand at the cell, beside the stock: its fingers brush it at most.
      expect(gap('left hand'), `left hand at ${i}`).toBeGreaterThan(-0.01);
      // The forearm past the grip's own contact, 7 cm from the wrist, in every frame: no deeper than the aim's.
      for (const part of ['forearm 3', 'forearm 4', 'forearm 5']) {
        const was = Math.min(aim[part] ?? 0, 0);
        expect(gap(part), `${part} at ${i}`).toBeGreaterThan(was - 0.006);
      }
      if (i >= OUT && i < BACK) {
        expect(gap('forearm 2'), `forearm 2 at ${i}`).toBeGreaterThan(0);
        expect(gap('shoulder and upper arm'), `upper arm at ${i}`).toBeGreaterThan(
          pitch < -0.5 ? -0.01 : 0,
        );
      }
    });
  });
});
