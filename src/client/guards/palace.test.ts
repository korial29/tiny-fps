// The Dictator's guards where the caves are not (his palace, shared/palace/): their own chunk alone draws, moves and arms them as the
// caves do, all of it built while the match loads.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { built } from '../../../test/caves-warm';
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import { PALACE } from '../../shared/palace/level';
import { STILL } from '../../shared/physics';
import type { Choice, PlayerState } from '../../shared/types';
import { arms } from '../weapons/kit';
import { cavesKit, loadCavesKit } from '../caves/kit';
import { decor } from '../render/scenery/decor';
import { through, warmSteps } from '../render/shots';
import type { Pieces } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { castKin } from '../survival/crawler/kin';
import { KIND } from '../../shared/survival/crawler/data';
import { LODS } from './draw';
import { guardsKit } from './kit';
import { chief } from './led';
import { SCARS_GLSL } from './scars';
import { WOOL_GLSL } from './wool';

/** Their chief last (the user, 2026-12-31). */
const CHIEF = 16;
const WAVE = [11, 12, 13, 14, 15, CHIEF];
const { ticks } = ATTACKS[ATTACK.SWING];
const man = (id: number, more: Partial<PlayerState>): PlayerState => ({
  ...STILL,
  ...{ id, x: 2 * (id - 13), y: 0, z: 0, vy: 0, yaw: 0.3, pitch: 0, ground: true, ammo: -1 },
  ...{ halberd: true, blade: true, wield: true },
  ...more,
});
/** What each of the wave is at, `i` frames on: on guard, on the run, in each of the two attacks, falling dead. */
const wave = (i: number): PlayerState[] => [
  man(11, {}),
  man(12, { vz: -5, z: -i / 12 }),
  man(13, { cut: ATTACK.SWING, swing: Math.max(1, ticks - i) }),
  man(14, { cut: ATTACK.THRUST, swing: Math.max(1, ATTACKS[ATTACK.THRUST].ticks - i) }),
  man(15, i < 6 ? {} : { hp: 0, down: 240 - i, wield: false }),
  // He too dies there.
  man(CHIEF, i < 50 ? { vz: -1 } : { hp: 0, down: 290 - i, wield: false }),
];
/** All of it drawn, at every level and as the game does, the rigid pieces in the store. */
const fight = (frames = 75): number[] => {
  const book = new Map<number, Runner>();
  const looks = new Map<number, Choice>(WAVE.map(id => [id, { role: 0, rank: 5 }]));
  const all: number[] = [];
  for (let i = 0; i < frames; i++) {
    // He goes through his three special attacks (caves/chief/).
    const act = 1 + (Math.floor(i / 25) % 3);
    guardsKit.tellDuel!(
      { hp: 60, of: 120, act, t: 4 * (i % 25), low: false, rings: [], blades: [] },
      1 / 60,
    );
    animate(book, wave(i), 1 / 60, undefined, undefined, [], undefined, looks);
    for (const lod of i % 3 ? [] : LODS) {
      for (const r of book.values()) {
        const [out, list]: [number[], Pieces] = [[], []];
        soldier(out, r, [0.2, 0.4, 0.9], lod, false, true, list);
        list.forEach(({ t, q }) => out.push(...t, ...(q ?? [])));
        out.forEach(v => all.push(v));
      }
    }
  }
  guardsKit.tellDuel!(undefined, 0);
  return all;
};

describe('the guards in the palace', () => {
  let alone: number[];
  beforeAll(async () => {
    castKin(
      WAVE.map(id => ({ id, kind: KIND.GUARD, ...(id === CHIEF && { chief: true as const }) })),
    );
    const { lasers, shader } = await decor(PALACE);
    expect(lasers).toBe(guardsKit.lasers);
    expect(shader?.glsl).toEqual({ height: SCARS_GLSL, surface: WOOL_GLSL });
    warmSteps(undefined, false, PALACE).forEach(through);
    guardsKit.guard!.steps(!!PALACE.helmets, !!PALACE.armor, !PALACE.caves).forEach(through);
  }, 120_000);

  afterAll(() => arms.keepHands(0));

  it('come with their chief, and without the caves', () => {
    expect(cavesKit).toEqual({});
    expect(chief.face).toBeDefined();
  });

  it('build nothing in the frames they show', () => {
    expect(built('a wave', () => (alone = fight()))).toEqual([]);
    expect(alone.every(Number.isFinite)).toBe(true);
  });

  it('are the caves’ to the last float', async () => {
    await loadCavesKit();
    const there = fight();
    expect(there.length).toBe(alone.length);
    expect(there.findIndex((v, i) => !Object.is(v, alone[i]))).toBe(-1);
  }, 60_000);
});
