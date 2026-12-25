// The bots in the Dictator's fight (bot/boss/): his choice of a foe in the duel, his katana by distance (light cuts, arc, no lock), his step back, red's spots
// round him and round his shell, the way out of his told blows and between his balls of energy, the
// guards' posts, and the palace's ground, every spot reachable. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { BOLT_R, SPARE, WARN } from '../../boss/acts';
import { barrage, thrown } from '../../boss/attack';
import { LAIRS } from '../../boss/data';
import { BURST, burst, orbsOf, touches } from '../../boss/orbs';
import { CUTS } from '../../constants/blade';
import { RUN_SPEED, TICK_HZ } from '../../constants/core';
import { navOf, path } from '../../nav';
import type { Vec3 } from '../../nav';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { canStand, floorAt } from '../../physics/collision';
import { spawn } from '../../physics';
import { heightOf } from '../../physics/state';
import { CUT } from '../../types';
import type { Burst, PlayerState } from '../../types';
import { build } from '../../world';
import { FIRE, LEFT, RIGHT, SPECIAL } from '../constants';
import { flat, toward } from '../geometry';
import type { Seen } from '../types';
import {
  blade,
  duelFoe,
  duelKeys,
  groundOf,
  nemesisOn,
  postOf,
  retreatOf,
  ringSpot,
  strikeIn,
  waitSpot,
} from '.';
import {
  CUT_GAP,
  DODGE_WAY,
  DUEL_MAX,
  DUEL_MIN,
  DUEL_R,
  GROUNDS,
  MELEE_R,
  NEMESIS,
  NEMESIS_SHARE,
  ORB_AHEAD,
  RETREAT,
  STORM_WAIT,
} from './data';
import { boltDodge, lineDodge, orbDodge, orbJump } from './dodge';

const w = build(PALACE);
const ground = GROUNDS[PALACE_KEY];
const lair = LAIRS[PALACE_KEY];
/** A gun: a pistol loaded, no katana out. */
const GUN: Partial<PlayerState> = { ammo: 10, mag: 5, wield: false };
/** A player of `team` at (x, y, z), a bot unless said, a gun unless said. */
const at = (
  id: number,
  team: number,
  x: number,
  z: number,
  more: Partial<PlayerState> = {},
  y = 0,
): Seen => ({
  id,
  team,
  state: { ...spawn(team, w, id, team), x, y, z, yaw: 0, ...GUN, ...more },
  bot: true,
});

describe('the Dictator in the duel', () => {
  const him = at(1, 1, 0, 0, { yaw: 0 });

  it('duels the nearest red, but the one who aims at him, the low one and his nemesis count nearer', () => {
    const near = at(2, 0, 0, 4, { yaw: Math.PI / 2 });
    const far = at(3, 0, 0, 7, { yaw: Math.PI / 2 });
    expect(duelFoe(him, [near, far], false)?.id).toBe(2);
    // Aiming at him (yaw 0 faces -z: from z 7 toward the origin).
    const aims = { ...far, state: { ...far.state, yaw: toward(0, 7, 0, 0) } };
    expect(duelFoe(him, [near, aims], false)?.id).toBe(3);
    const low = { ...far, state: { ...far.state, hp: 2 } };
    expect(duelFoe(him, [near, low], false)?.id).toBe(2);
    expect(duelFoe(him, [near, { ...low, state: { ...low.state, z: 6 } }], false)?.id).toBe(3);
    // The person, far, in a nemesis window only.
    const person = { ...at(4, 0, 0, 4 + NEMESIS - 1), bot: false };
    expect(duelFoe(him, [near, person], false)?.id).toBe(2);
    expect(duelFoe(him, [near, person], true)?.id).toBe(4);
    expect(duelFoe(him, [{ ...near, state: { ...near.state, down: 30 } }], false)).toBeUndefined();
  });

  it('goes for the person in about NEMESIS_SHARE of the windows, the same for the same seed', () => {
    const windows = Array.from({ length: 400 }, (_, k) => nemesisOn(7, k * 8 * 60));
    const share = windows.filter(Boolean).length / windows.length;
    expect(share).toBeGreaterThan(NEMESIS_SHARE - 0.1);
    expect(share).toBeLessThan(NEMESIS_SHARE + 0.1);
    expect(Array.from({ length: 400 }, (_, k) => nemesisOn(7, k * 8 * 60))).toEqual(windows);
    expect(windows.some(on => !on)).toBe(true);
  });

  it('cuts lightly in reach, one side then the other, CUT_GAP apart, and never lunges nor dashes', () => {
    const b = blade();
    expect(duelKeys(b, 2, 0, 0, false, true, 0.5)).toBe(FIRE | LEFT);
    expect(duelKeys(b, 2, 0, CUT_GAP - 1, false, true, 0.5)).toBe(0);
    expect(duelKeys(b, 2, 0, CUT_GAP, false, true, 0.5)).toBe(FIRE | RIGHT);
    // No two of his cuts' strikes within the time he spares a red.
    expect(CUT_GAP).toBeGreaterThanOrEqual(SPARE);
    for (let d = 2.9; d < 14; d += 0.3) {
      expect(duelKeys(b, d, 0, 400, false, true, 0.5)).toBe(0);
    }
    // Now and then, the arc of energy at the ranged, one well over him too.
    expect(duelKeys(b, 8, 0, 400, false, true, 0.01)).toBe(SPECIAL);
    expect(duelKeys(b, 8, 0, 401, false, true, 0.01)).toBe(0);
    expect(duelKeys(blade(), 8, 2.5, 0, false, true, 0.01)).toBe(SPECIAL);
    // Nothing while he swings, before he is ready, or in reach of one well over or under him.
    expect(duelKeys(blade(), 2, 0, 0, true, true, 0.5)).toBe(0);
    expect(duelKeys(blade(), 2, 0, 0, false, false, 0.5)).toBe(0);
    expect(duelKeys(blade(), 2, 2.5, 0, false, true, 0.5)).toBe(0);
  });

  it('holds his cut where it would strike with his foe’s and lock blades', () => {
    // His first cut across from the left strikes CUTS[LEFT].strike ticks after it starts.
    const left = CUTS[CUT.LEFT].strike;
    expect(duelKeys(blade(), 2, 0, 0, false, true, 0.5, left)).toBe(0);
    expect(duelKeys(blade(), 2, 0, 0, false, true, 0.5, left + 20)).toBe(FIRE | LEFT);
    // His foe's cut: the ticks to its strike, none once it has struck.
    const q = at(2, 0, 0, 2, { wield: true, cut: CUT.SLASH, swing: CUTS[CUT.SLASH].ticks }).state;
    expect(strikeIn(q)).toBe(CUTS[CUT.SLASH].strike);
    expect(strikeIn({ ...q, swing: 1 })).toBeUndefined();
    expect(strikeIn({ ...q, swing: 0 })).toBeUndefined();
  });

  it('steps back from three reds about him, away from their middle; two do not make him', () => {
    const reds = [at(2, 0, 2, 0), at(3, 0, -2, 0), at(4, 0, 0, 2)];
    const back = retreatOf(him, reds)!;
    expect(back[2]).toBeLessThan(-RETREAT / 2);
    expect(Math.hypot(back[0], back[2])).toBeCloseTo(RETREAT);
    expect(retreatOf(him, reds.slice(0, 2))).toBeUndefined();
  });
});

describe('red round the Dictator', () => {
  const him = at(1, 1, 0, 0, { yaw: 0 });
  const home: Vec3 = [0, 0, 30];

  it('puts its blades behind him, apart, and its guns 6 to 15 m off, each at its own angle', () => {
    const blades = [2, 3].map(id => at(id, 0, 0, 5, { wield: true, ammo: -1 }));
    const guns = [4, 5].map(id => at(id, 0, 0, 20));
    const reds = [...blades, ...guns];
    const [a, b] = blades.map(o => ringSpot(o, reds, him, home));
    for (const s of [a, b]) {
      expect(flat(s[0], s[2], 0, 0)).toBeCloseTo(MELEE_R);
      // Behind him: he faces -z (yaw 0).
      expect(s[2]).toBeGreaterThan(0);
    }
    expect(flat(a[0], a[2], b[0], b[2])).toBeGreaterThan(1);
    const [c, d] = guns.map(o => ringSpot(o, reds, him, home));
    expect(flat(c[0], c[2], 0, 0)).toBeCloseTo(DUEL_R);
    expect(flat(c[0], c[2], d[0], d[2])).toBeGreaterThan(5);
    // On red's side of him.
    expect(c[2]).toBeGreaterThan(0);
    // Already within the band, a gun keeps its distance.
    const inBand = at(4, 0, 0, 12);
    const kept = ringSpot(inBand, [inBand], him, home);
    expect(flat(kept[0], kept[2], 0, 0)).toBeCloseTo(12);
    expect(DUEL_MIN).toBeLessThan(12);
    expect(DUEL_MAX).toBeGreaterThan(12);
  });

  it('leaves a bolt’s mark once it has seen it, by a way that is open', () => {
    const p = at(2, 0, 0, 5).state;
    const told = { x: 0.4, y: 0, z: 5, t: WARN };
    expect(boltDodge(p, [told], 20, () => true)).toBeUndefined();
    const seen = [{ ...told, t: WARN - 20 }];
    const yaw = boltDodge(p, seen, 20, () => true)!;
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
    expect(flat(fx * DODGE_WAY, 5 + fz * DODGE_WAY, 0.4, 5)).toBeGreaterThan(BOLT_R);
    expect(boltDodge(p, seen, 20, () => false)).toBeUndefined();
    expect(boltDodge(at(2, 0, 6, 5).state, seen, 20, () => true)).toBeUndefined();
  });

  it('steps out of a charge’s line and of a heavy blow’s, on its own side, not when clear of it', () => {
    // He faces +z (yaw π): his left is +x.
    const p = at(2, 0, 0.5, 10).state;
    const way = lineDodge(p, him.state, Math.PI, true)!;
    expect(-Math.sin(way)).toBeCloseTo(1);
    expect(-Math.sin(lineDodge({ ...p, x: -0.5 }, him.state, Math.PI, true)!)).toBeCloseTo(-1);
    expect(lineDodge({ ...p, x: 4 }, him.state, Math.PI, true)).toBeUndefined();
    expect(lineDodge(p, him.state, Math.PI, false)).toBeUndefined();
    expect(lineDodge({ ...p, z: 2 }, him.state, Math.PI, false)).toBeDefined();
  });

  it('its blades wait round the storm’s middle, on red’s side, apart', () => {
    const blades = [2, 3].map(id => at(id, 0, 0, 20, { wield: true, ammo: -1 }));
    const [a, b] = blades.map(o => waitSpot(o, blades, [0, 0, 0], home));
    expect(flat(a[0], a[2], 0, 0)).toBeCloseTo(STORM_WAIT);
    expect(a[2]).toBeGreaterThan(0);
    expect(flat(a[0], a[2], b[0], b[2])).toBeGreaterThan(1);
  });

  it('the xeno (no gun) counts as a blade', () => {
    const xeno = at(2, 0, 0, 5, { ammo: -1, rail: -1, rifle: -1, flak: -1, rockets: -1 });
    const s = ringSpot(xeno, [xeno], him, home);
    expect(flat(s[0], s[2], 0, 0)).toBeCloseTo(MELEE_R);
  });
});

describe('red round his shell', () => {
  /** Whether the way it takes from (0, z) keeps it clear of the balls of `b` over ORB_AHEAD. */
  const clear = (b: Burst, p: PlayerState, way: number | undefined): boolean => {
    const v = way === undefined ? 0 : RUN_SPEED / TICK_HZ;
    for (let t = 1; t <= ORB_AHEAD; t++) {
      const [x, z] = [p.x - Math.sin(way ?? 0) * v * t, p.z - Math.cos(way ?? 0) * v * t];
      if (
        orbsOf(b, b.t + t, lair.arena).some(
          o => o.s >= 1 && touches(o.x, o.y, o.z, x, p.y, z, heightOf(p)),
        )
      ) {
        return false;
      }
    }
    return true;
  };

  it('runs between his balls where standing would be hit, by a way that is open', () => {
    const p = at(2, 0, 0, lair.arena[2] + 9).state;
    const b = {
      ...thrown(barrage(), { at: 0, kind: BURST.FAN, k: 0, seed: 1, off: 0 }, lair.arena, p),
      t: 45,
    };
    expect(clear(b, p, undefined)).toBe(false);
    const way = orbDodge(p, [b], lair.arena, () => true);
    expect(way).toBeDefined();
    expect(clear(b, p, way)).toBe(true);
    expect(orbDodge(p, [b], lair.arena, () => false)).toBeUndefined();
    expect(orbDodge(p, [], lair.arena, () => true)).toBeUndefined();
  });

  it('jumps a wave as it comes to its feet, no other burst', () => {
    const p = at(2, 0, 0, lair.arena[2] + 9).state;
    const jumps = (kind: number) =>
      Array.from({ length: 160 }, (_, t) =>
        orbJump(p, [{ ...burst(kind, 0, 0, 1), t }], lair.arena),
      ).filter(Boolean).length;
    expect(jumps(BURST.WAVE)).toBeGreaterThan(0);
    expect(jumps(BURST.RING)).toBe(0);
  });
});

describe('the palace’s ground', () => {
  const nav = navOf(w);
  const stands = ([x, y, z]: readonly number[]) =>
    floorAt(w, x, z, y + 0.5) === y && canStand({ x, y, z } as never, w);
  const reaches = (from: readonly number[], to: Vec3) => {
    const last = path(nav, w, [from[0], from[1], from[2]], to).at(-1)!.to;
    return flat(last[0], last[2], to[0], to[2]) < 1 && Math.abs(last[1] - to[1]) < 0.5;
  };
  const red = PALACE.teams[0].spawns[0];
  const blue = PALACE.teams[1].spawns[0];

  it('stands every post over a floor, reachable from both teams’ spawns', () => {
    const spots = ground.lanes.flat();
    for (const s of spots) {
      expect(stands(s), `${s}`).toBe(true);
      expect(reaches(red, s), `red to ${s}`).toBe(true);
      expect(reaches(blue, s), `blue to ${s}`).toBe(true);
    }
  });

  it('gives each guard its lane by id, north to south, none past the last post', () => {
    expect(postOf(ground, 0, 0)).toEqual(ground.lanes[0][0]);
    expect(postOf(ground, 4, 1)).toEqual(ground.lanes[1][1]);
    expect(postOf(ground, 0, ground.lanes[0].length)).toBeUndefined();
    for (const lane of ground.lanes) {
      expect(lane[0][2]).toBeLessThan(lane.at(-1)![2]);
    }
  });

  it('gives one lane, his arena, on a map with no ground of its own', () => {
    const g = groundOf('highline', LAIRS.highline);
    expect(g.lanes[0][0]).toEqual(LAIRS.highline.arena.slice(0, 3));
    expect(groundOf(PALACE_KEY, lair)).toBe(ground);
  });
});
