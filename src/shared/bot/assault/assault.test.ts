// The bots of the landing (bot/assault/): the roles dealt to each side, the cover up the gullies,
// the marked shell spot, the guns' arcs and targets, and the insides of the bunkers on Landfall's
// beachhead.
import { describe, expect, it } from 'vitest';
import { Assault } from '../../assault/match';
import { coldGun } from '../../assault/gun';
import { WARN_TICKS } from '../../assault/shells';
import { LOW_EYE } from '../../constants/movement';
import { BEACHHEAD as LANDFALL } from '../../beachhead/level';
import { build, hidden } from '../../world';
import { spawn } from '../../physics';
import { locate, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { canStand } from '../../physics/collision';
import { NOBODY } from '../../types';
import type { Seen } from '../types';
import { BEACHHEAD, LANDING, NESTED } from '../../../../test/assault';
import { flat } from '../geometry';
import { ALARM_R, COVER_MIN, SHELL_SHY } from './data';
import {
  alongOf,
  coverOf,
  exitOf,
  fleeShell,
  gunAt,
  gunTarget,
  inArc,
  alarms,
  insideOf,
  landSight,
  landSquad,
  nextCover,
  underShell,
} from '.';
import type { AssaultSight } from '.';

const arena = build(BEACHHEAD);
/** A player of `team` at (x, z) on the arena's slab, a bot unless said. */
const at = (id: number, team: number, x: number, z: number, more: Partial<Seen> = {}): Seen => ({
  id,
  team,
  state: { ...spawn(team, arena, id, team), x, y: 1, z },
  bot: true,
  ...more,
});
/** The landing seen by its bots, red attacking, nothing fallen. */
const sight = (more: Partial<AssaultSight> = {}): AssaultSight => ({
  def: LANDING,
  attack: 0,
  fallen: [false, false],
  guns: [coldGun(), coldGun()],
  lanes: [],
  shells: [],
  t: 100,
  ...more,
});
const sorted = <T>(m: Map<number, T>) => [...m].sort(([a], [b]) => a - b);

describe('landSquad', () => {
  it('spreads the attackers over the gullies in the order of their ids', () => {
    const red = [4, 1, 3, 2].map(id => at(id, 0, -40, 0));
    const { roles, posts } = landSquad(0, red, sight());
    expect(sorted(roles).map(([, r]) => r)).toEqual(['attack', 'attack', 'attack', 'attack']);
    expect(sorted(posts!)).toEqual([
      [1, 0],
      [2, 1],
      [3, 2],
      [4, 0],
    ]);
  });

  it('mans each standing gun with the nearest defender and splits the rest between the bunkers', () => {
    const blue = [at(5, 1, 30, -30), at(6, 1, 30, 30), at(7, 1, 60, 0), at(8, 1, 70, 0)];
    const { roles, posts } = landSquad(1, blue, sight());
    expect(sorted(roles)).toEqual([
      [5, 'gunner'],
      [6, 'gunner'],
      [7, 'hold'],
      [8, 'hold'],
    ]);
    expect(sorted(posts!)).toEqual([
      [5, 0],
      [6, 1],
      [7, 0],
      [8, 1],
    ]);
  });

  it('keeps a gun with the bot that had it, and with its gunner while it sits on it', () => {
    const blue = [at(5, 1, 30, -30), at(6, 1, 50, -30), at(7, 1, 60, 0)];
    const first = landSquad(1, blue, sight({ fallen: [false, true] }));
    expect(first.roles.get(5)).toBe('gunner');
    // Bot 6 comes nearer: bot 5 keeps the gun it was given.
    blue[1].state.x = 22;
    expect(landSquad(1, blue, sight({ fallen: [false, true] }), first).roles.get(5)).toBe('gunner');
    // On it, bot 6 is its gunner whoever is nearer.
    const guns = [{ ...coldGun(), by: 6 }, coldGun()];
    const on = landSquad(1, blue, sight({ fallen: [false, true], guns }), first);
    expect(on.roles.get(6)).toBe('gunner');
    expect(on.roles.get(5)).toBe('hold');
  });

  it('mans the bunkers’ guns first, then the nests’, all but one, while an attacker is on the beach', () => {
    const nested = (over = {}) =>
      sight({ def: NESTED.assault!, guns: [0, 1, 2, 3].map(coldGun), ...over });
    const team = (n: number) => Array.from({ length: n }, (_, k) => at(5 + k, 1, 60, 3 * k));
    const guns = (n: number, over = {}, foe = -40) => {
      const { roles, posts } = landSquad(1, [at(1, 0, foe, 0), ...team(n)], nested(over));
      const on = [...roles].filter(([, r]) => r === 'gunner').map(([id]) => posts!.get(id)!);
      return on.sort((p, q) => p - q);
    };
    expect([2, 4, 6, 8, 10].map(n => guns(n))).toEqual([
      [0, 1],
      [0, 1, 2],
      [0, 1, 2, 3],
      [0, 1, 2, 3],
      [0, 1, 2, 3],
    ]);
    // No attacker left on the beach: the nests' gunners go up to the others.
    expect(guns(8, {}, 60)).toEqual([0, 1]);
    // A fallen bunker's nest is not theirs any more; whoever sits at a nest stays.
    expect(guns(8, { fallen: [true, false] })).toEqual([1, 3]);
    const held = [NOBODY, NOBODY, NOBODY, 5].map(id => ({ ...coldGun(), by: id }));
    expect(guns(4, { guns: held })).toEqual([0, 1, 3]);
  });

  it('sends every holder to the summit once a bunker fell, and gives the fallen gun to nobody', () => {
    const blue = [at(5, 1, 30, -30), at(6, 1, 30, 30), at(7, 1, 60, 0)];
    const { roles, posts } = landSquad(1, blue, sight({ fallen: [true, false] }));
    expect(sorted(roles)).toEqual([
      [5, 'hold'],
      [6, 'gunner'],
      [7, 'hold'],
    ]);
    expect([posts!.get(5), posts!.get(6), posts!.get(7)]).toEqual([-1, 1, -1]);
  });

  it('gives a xeno no gun, the nearest or the one that had it (the user, 2026-12-22)', () => {
    const blue = [at(5, 1, 21, -30, { xeno: true }), at(6, 1, 60, 0), at(7, 1, 22, 30)];
    const last = { roles: new Map([[5, 'gunner' as const]]), posts: new Map([[5, 0]]) };
    const { roles, posts } = landSquad(1, blue, sight(), last);
    expect(sorted(roles)).toEqual([
      [5, 'hold'],
      [6, 'gunner'],
      [7, 'gunner'],
    ]);
    expect(posts!.get(6)).toBe(0);
    // None but xenos: the guns stay free.
    const all = landSquad(1, [blue[0]], sight());
    expect(sorted(all.roles)).toEqual([[5, 'hold']]);
  });

  it('sends whoever is on foot to the bunker an attacker is at, and nobody for one far off or down', () => {
    const edge = 30 + LANDING.bunkers[1].zone.r + ALARM_R;
    const blue = [at(5, 1, 30, -30), at(6, 1, 30, 30), at(7, 1, 60, 0), at(8, 1, 70, 0)];
    const posts = (red: Seen, more = {}) => {
      const a = sight(more);
      const sq = landSquad(1, [red, ...blue], a);
      return [alarms(a, [red, ...blue]), sq.posts!.get(7), sq.posts!.get(8)];
    };
    expect(posts(at(1, 0, 20, edge - 0.1))).toEqual([[1], 1, 1]);
    expect(posts(at(1, 0, 20, edge + 0.1))).toEqual([[], 0, 1]);
    const down = at(1, 0, 20, 30);
    down.state.down = 60;
    expect(posts(down)).toEqual([[], 0, 1]);
    // A fallen bunker calls nobody: the summit does.
    expect(posts(at(1, 0, 20, 30), { fallen: [false, true] })).toEqual([[], -1, -1]);
  });

  it('leaves the down bots out', () => {
    const blue = [at(5, 1, 30, -30, { state: { ...at(5, 1, 30, -30).state, down: 60 } })];
    expect(landSquad(1, blue, sight()).roles.size).toBe(0);
  });
});

describe('landSight', () => {
  it('shows each shell only once announced', () => {
    const a = new Assault(LANDING, 1);
    a.t = 50;
    a.shells = [0, 1].map(k => ({ x: 1 + 20 * k, y: 1, z: 2, hit: 51 + 50 * k + WARN_TICKS }));
    expect(landSight(a).shells).toEqual([]);
    a.t += 1;
    expect(landSight(a).shells).toEqual([[1, 1, 2]]);
    a.t += 50;
    expect(landSight(a).shells).toEqual([
      [1, 1, 2],
      [21, 1, 2],
    ]);
  });
});

describe('the marked shell spot', () => {
  it('is shunned within SHELL_SHY, fled straight away from, uphill when on it', () => {
    const shell: Vec3 = [-20, 1, 0];
    expect(underShell([shell], { x: -20 + SHELL_SHY - 0.1, z: 0 })).toBe(shell);
    expect(underShell([shell], { x: -20, z: SHELL_SHY + 0.1 })).toBeUndefined();
    const away = fleeShell(arena, shell, { x: -20, y: 1, z: -2 });
    expect(away[2]).toBeLessThan(-SHELL_SHY);
    expect(flat(away[0], away[2], shell[0], shell[2])).toBeGreaterThan(SHELL_SHY);
    expect(fleeShell(arena, shell, { x: -20, y: 1, z: 0 })[0]).toBeGreaterThan(-20 + SHELL_SHY);
  });

  it('is fled clear of the other marks, whichever side they are on', () => {
    const shells: Vec3[] = [
      [-20, 1, 0],
      [-20, 1, -10],
      [-10, 1, 3],
    ];
    for (const [x, z] of [
      [-20, -4.5],
      [-15.5, 1],
      [-20, 0],
      [-22, 3],
    ]) {
      const mark = underShell(shells, { x, z })!;
      const to = fleeShell(arena, mark, { x, y: 1, z }, shells);
      expect(underShell(shells, { x: to[0], z: to[2] })).toBeUndefined();
    }
  });
});

describe('nextCover', () => {
  const spots: Vec3[] = [
    [-30, 1, 0],
    [-27, 1, 0],
    [-21, 1, 1],
    [-21, 1, 8],
    [-5, 1, 0],
  ];
  it('picks the spot about a step ahead on the lane, never one behind or too near', () => {
    expect(nextCover(spots, { x: -30, z: 0 }, 0)).toEqual([-21, 1, 1]);
    expect(nextCover(spots, { x: -21, z: 1 }, 0)).toEqual([-5, 1, 0]);
    expect(nextCover(spots, { x: -5 - COVER_MIN + 0.1, z: 0 }, 0)).toBeUndefined();
  });
});

describe('the guns', () => {
  const seat = LANDING.bunkers[0].gun;
  it('cover the sea in their arc, not the land behind them', () => {
    expect(inArc(seat, [-10, 1.5, -30])).toBe(true);
    expect(inArc(seat, [-10, 1.5, 30])).toBe(false);
    expect(inArc(seat, [50, 1.5, -30])).toBe(false);
  });

  it('shoot the nearest enemy up in their arc', () => {
    const red = [
      at(1, 0, -30, -30),
      at(2, 0, -10, -30),
      at(3, 0, 5, -30, { state: { ...at(3, 0, 5, -30).state, down: 60 } }),
    ];
    expect(gunTarget(arena, seat, 1, [...red, at(4, 1, 0, -30)])?.id).toBe(2);
    expect(gunTarget(arena, seat, 1, [at(5, 0, 50, -30)])).toBeUndefined();
  });
});

describe('Landfall’s beachhead', () => {
  const world = build(LANDFALL);
  const def = LANDFALL.assault!;

  it('has cover up every gully, hidden from every gun to a crouched eye', () => {
    def.gullies.forEach((gully, g) => {
      const spots = coverOf(world, def, g);
      expect(spots.length).toBeGreaterThan(10);
      for (const s of spots) {
        expect(s[0]).toBeLessThan(gully[0]);
        for (const { gun } of def.bunkers) {
          expect(hidden(world, [s[0], s[1] + LOW_EYE, s[2]], [gun[0], gun[1], gun[2]])).toBe(true);
        }
      }
    });
  });

  it('gives each bunker forward seats a body stands on, on the mesh, facing up the hill', () => {
    const nav = navOf(world);
    for (const b of def.bunkers) {
      expect(b.forward.length).toBeGreaterThanOrEqual(4);
      for (const [x, y, z, yaw] of b.forward) {
        expect(canStand({ x, y, z }, world)).toBe(true);
        const [i, on] = locate(nav, world, [x, y, z]);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(Math.hypot(on[0] - x, on[1] - y, on[2] - z)).toBeLessThan(0.5);
        expect(Math.sin(yaw)).toBeCloseTo(-1);
      }
    }
  });

  it('knows a bot inside a bunker from one at its door, in front of it or behind it', () => {
    def.bunkers.forEach((b, k) => {
      const g = gunAt(b.gun);
      expect(insideOf(world, def, g)).toBe(k);
      expect(insideOf(world, def, b.door)).toBe(-1);
      // Out in front, under the slit.
      expect(insideOf(world, def, [g[0] - 4, g[1] - 2.5, g[2]])).toBe(-1);
      const [inner, door, past] = exitOf(world, b);
      expect(insideOf(world, def, inner)).toBe(k);
      expect(door).toEqual(b.door);
      expect(alongOf(b, past)).toBeGreaterThan(1);
      expect(insideOf(world, def, past)).toBe(-1);
    });
  });
});
