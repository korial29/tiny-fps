// The bots in the Dictator's fight (bot/boss/): his choice of a foe in the duel and of a target in
// his bunker, his katana by distance (light cuts, arc, no lock), his step back, red's spots
// round him and round his bunker, the way out of his told blows, the guards' posts, and the palace's ground, every spot reachable
// and the flanks in sight of his bunker seat. PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { BOLT_R, SPARE, WARN } from '../../boss/acts';
import { LAIRS } from '../../boss/data';
import { CUTS } from '../../constants/blade';
import { navOf, path } from '../../nav';
import type { Vec3 } from '../../nav';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { canStand, floorAt } from '../../physics/collision';
import { spawn } from '../../physics';
import { CUT } from '../../types';
import type { PlayerState } from '../../types';
import { build, hidden } from '../../world';
import { FIRE, LEFT, RIGHT, SPECIAL } from '../constants';
import { flat, toward } from '../geometry';
import type { Seen } from '../types';
import {
  blade,
  clusterPull,
  coverOf,
  duelFoe,
  duelKeys,
  flanksOf,
  groundOf,
  nemesisOn,
  postOf,
  retreatOf,
  ringSpot,
  stormOf,
  strikeIn,
  waitSpot,
} from '.';
import {
  CLUSTER,
  CUT_GAP,
  DODGE_WAY,
  DUEL_MAX,
  DUEL_MIN,
  DUEL_R,
  GROUNDS,
  MELEE_R,
  NEMESIS,
  NEMESIS_SHARE,
  RETREAT,
  SLIT,
  STORM_WAIT,
} from './data';
import { boltDodge, lineDodge } from './dodge';

const w = build(PALACE);
const ground = GROUNDS[PALACE_KEY];
const lair = LAIRS[PALACE_KEY];
const seat: Vec3 = [lair.bunker[0], lair.bunker[1], lair.bunker[2]];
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

describe('the bunker', () => {
  const him = at(1, 1, seat[0], seat[2]);

  it('deals its flanks to red’s guns, one each, the doors and the roof before the slit', () => {
    // Two guns before the east door: one takes it, the other the nearest other flank, not the slit.
    const reds = [at(2, 0, 11, -20), at(3, 0, 12, -20)];
    const spots = flanksOf(reds, ground);
    expect(spots.get(2)).toEqual([10, 0, -28]);
    expect(spots.get(3)).not.toEqual(spots.get(2));
    const slit = ground.flanks.filter(f => f.cost === SLIT).map(f => f.at);
    expect(slit).not.toContainEqual(spots.get(3));
    // Six guns take all six spots, the slit's angles last.
    const six = [2, 3, 4, 5, 6, 7].map(id => at(id, 0, 0, -10));
    expect(new Set([...flanksOf(six, ground).values()].map(String)).size).toBe(6);
    // The same in every head: the order of the list changes nothing.
    expect(flanksOf([...reds].reverse(), ground)).toEqual(spots);
    // A blade takes no flank.
    expect(flanksOf([at(2, 0, 11, -20, { wield: true })], ground).size).toBe(0);
  });

  it('sends a blade through the nearest door to him, and the xeno down the hatch', () => {
    const out = at(2, 0, 12, -15, { wield: true });
    expect(stormOf(out, seat, him, ground)).toEqual([10, 0, -28]);
    const door = at(2, 0, 10, -28, { wield: true });
    const inside = stormOf(door, seat, him, ground);
    expect(inside[0]).toBeGreaterThan(0);
    expect(inside[0]).toBeLessThan(5);
    const within = at(2, 0, 3, -28, { wield: true });
    expect(stormOf(within, seat, him, ground)).toEqual([seat[0], seat[1], seat[2]]);
    const xeno = at(3, 0, 12, -15, { ammo: -1 });
    expect(stormOf(xeno, seat, him, ground, true)).toEqual([2.2, 4.4, -27]);
    const roof = at(3, 0, 2.2, -27, { ammo: -1 }, 4.4);
    expect(stormOf(roof, seat, him, ground, true)).toEqual([seat[0], seat[1], seat[2]]);
  });

  it('counts the reds bunched within CLUSTER_R of one nearer for his rockets', () => {
    const reds = [at(2, 0, 0, -10), at(3, 0, 1, -10), at(4, 0, 2, -10), at(5, 0, 15, -10)];
    expect(clusterPull(reds[0], reds)).toBe(2 * CLUSTER);
    expect(clusterPull(reds[3], reds)).toBe(0);
  });

  it('takes cover at the nearest cover', () => {
    const c = coverOf(at(2, 0, 9, -15), ground)!;
    expect(c[0]).toBeGreaterThan(9);
    expect(c[2]).toBeGreaterThan(-19);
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
  const chest: Vec3 = [seat[0], seat[1] + 1.3, seat[2]];
  const eye = ([x, y, z]: Vec3): Vec3 => [x, y + 1.6, z];

  it('stands every post, flank and cover over a floor, reachable from both teams’ spawns', () => {
    const spots = [...ground.lanes.flat(), ...ground.flanks.map(f => f.at), ...ground.covers];
    for (const s of spots) {
      expect(stands(s), `${s}`).toBe(true);
      expect(reaches(red, s), `red to ${s}`).toBe(true);
      expect(reaches(blue, s), `blue to ${s}`).toBe(true);
    }
  });

  it('sees his bunker seat from every flank, and hides it from every cover', () => {
    for (const { at: f } of ground.flanks) {
      expect(hidden(w, eye(f), chest), `${f}`).toBe(false);
    }
    for (const c of ground.covers) {
      expect(hidden(w, eye(c), chest), `${c}`).toBe(true);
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

  it('rings his places on a map with no ground of its own', () => {
    const g = groundOf('highline', LAIRS.highline);
    expect(g.flanks.length).toBeGreaterThan(0);
    expect(g.lanes[0][0]).toEqual(LAIRS.highline.arena.slice(0, 3));
    expect(groundOf(PALACE_KEY, lair)).toBe(ground);
  });
});
