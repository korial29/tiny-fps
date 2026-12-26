// The bots of Kazehime's fight (bot/boss/kaze.ts): her priests by their shrines, red kept in the eye and up the
// updrafts, and the way out of each of her blades and her lane.
import { describe, expect, it } from 'vitest';
import { player } from '../../../../test/snapshot';
import { ACT, PHASE } from '../../boss/data';
import type { Lair } from '../../boss/data';
import { DRAFT, GALE, HEIGHT, KAZE_LAIRS } from '../../boss/kaze/data';
import { gale } from '../../boss/kaze/gales';
import { forward } from '../../physics/maths';
import { KEY, MODE } from '../../types';
import type { Gale, PlayerState } from '../../types';
import { flat } from '../geometry';
import type { Seen } from '../types';
import { EYE_IN, PRIEST_FAR } from './data';
import { kazeDodge, kazeSpot, priestSpot, ride, shrineSpot } from './kaze';
import type { Goddess } from './kaze';

/** Her nave, moved so that the altar is the origin and its floor y 0. */
const lair: Lair = {
  ...KAZE_LAIRS.seraphfall,
  arena: [0, 0, 0, 0],
  bounds: [-20, -20, 20, 20],
};
const body = (x: number, z: number, over: Partial<PlayerState> = {}): PlayerState => ({
  ...player(0),
  ...{ x, y: 0, z, ground: true, mode: MODE.GROUND, down: 0, held: 0, swing: 0 },
  ...over,
});
const seen = (state: PlayerState, id = 2, team = 0): Seen =>
  ({ id, team, bot: true, state }) as Seen;
const wind = (over: Partial<Goddess['kaze']> = {}, act: number = ACT.FIGHT): Goddess => ({
  ...{ phase: PHASE.EYE, act, lair },
  kaze: { round: 3, shrines: [], gales: [], drafts: [], eye: { x: 0, z: 0, r: 9 }, ...over },
});
const BLADE = { ammo: 0, wield: true };
const her = seen(body(0, 0, { y: HEIGHT.eye, ground: false }), 1, 1);
const HOME: [number, number, number] = [0, 0, 17];

describe('the bots of Kazehime’s fight', () => {
  it('a priest goes at a red near his post, else keeps it', () => {
    const me = seen(body(0, 0), 5, 1);
    expect(priestSpot(me, [0, 0, 0], [seen(body(PRIEST_FAR + 1, 0))])).toEqual([0, 0, 0]);
    expect(priestSpot(me, [0, 0, 0], [seen(body(4, 0))])[0]).toBe(4);
  });

  it('red goes for the nearest priest or shrine, never one down', () => {
    const near = seen(body(3, 0, { down: 9 }), 6, 1);
    const far = seen(body(9, 0), 7, 1);
    expect(shrineSpot(seen(body(0, 0, BLADE)), [near, far])![0]).toBe(9);
    expect(shrineSpot(seen(body(0, 0)), [near])).toBeUndefined();
  });

  it('red stands inside the eye, its blades at an updraft while one is told or blows', () => {
    const me = seen(body(20, 0, { ammo: 9 }));
    const [x, , z] = kazeSpot(me, [me], her, wind(), HOME);
    expect(flat(x, z, 0, 0)).toBeLessThanOrEqual(9 - EYE_IN + 1e-6);
    const katana = seen(body(5, 0, BLADE));
    const drafts = [{ x: 3.2, z: 0, t: 10 }];
    expect(kazeSpot(katana, [katana], her, wind({ drafts }), HOME)).toEqual([3.2, 0, 0]);
    const gone = [{ x: 3.2, z: 0, t: DRAFT.wind + DRAFT.up }];
    expect(kazeSpot(katana, [katana], her, wind({ drafts: gone }), HOME)[0]).not.toBe(3.2);
  });

  it('a blade rides the wind up, then flies at her and strikes once in reach', () => {
    const b = wind({ drafts: [{ x: 3.2, z: 0, t: DRAFT.wind + 5 }] });
    const air = { ...BLADE, ground: false, mode: MODE.AIR };
    expect(ride(body(3.2, 0, { ...air, y: 1 }), her.state, b)!.keys).toBe(0);
    const up = ride(body(5, 0, { ...air, y: 4.5 }), her.state, b)!;
    expect(up.keys & KEY.FORWARD).toBeTruthy();
    const close = ride(body(2, 0, { ...air, y: 4.5 }), her.state, b)!;
    expect(close.keys & KEY.FIRE).toBeTruthy();
    expect(ride(body(3.2, 0, BLADE), her.state, b)).toBeUndefined();
  });

  /** What a red at (x, z) does about `g`, thrown from the middle. */
  const dodge = (g: Gale | undefined, x: number, z: number, b = wind()) => {
    const { way, keys } = kazeDodge(body(x, z), b, g ? [g] : [], true, () => true);
    return { keys, to: way === undefined ? undefined : forward(way) };
  };
  const thrown = (kind: number, yaw = Math.PI, t = 45): Gale => ({
    ...gale(kind, 0, 5, 0, yaw),
    t,
  });

  it('jumps the flat blade as it comes, steps aside of the upright ones, walks to the wheel’s door', () => {
    const jumps = Array.from({ length: 80 }, (_, k) =>
      dodge(thrown(GALE.FLAT, Math.PI, 42 + k), 0, 6),
    );
    expect(jumps.some(j => j.keys & KEY.JUMP)).toBe(true);
    expect(jumps[0].keys).toBe(0);
    for (const kind of [GALE.EDGE, GALE.FAN]) {
      expect(Math.abs(dodge(thrown(kind), 0.1, 6).to![0])).toBeCloseTo(1, 2);
    }
    expect(dodge(thrown(GALE.EDGE), 3, 6).to).toBeUndefined();
    expect(dodge(thrown(GALE.WHEEL), 0, 6).to).toBeUndefined();
    // The door is straight south, he a little east of it: west.
    expect(dodge(thrown(GALE.WHEEL), 5, 5).to![0]).toBeLessThan(0);
  });

  it('leaves the lane of her dive, and comes back into the eye', () => {
    const lane = { x: 0, z: -6, yaw: Math.PI, run: 15 };
    expect(Math.abs(dodge(undefined, 0.2, 3, wind({ lane }, ACT.DIVE_WIND)).to![0])).toBeCloseTo(
      1,
      5,
    );
    expect(dodge(undefined, 0, 12).to![1]).toBeCloseTo(-1, 5);
    expect(dodge(undefined, 0, 4).to).toBeUndefined();
  });
});
