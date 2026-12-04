// Seraphfall's three routes (docs/SERAPH.md, routes/seraph.ts), flown end to end with the real
// physics by the tests' pilot: the flag taken and carried home, the gates shut to plain runs and
// jumps, and every technique of the game used somewhere on the way.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../test/pilot';
import { fly, go, hang, leap, mirror, plain, trip } from '../../test/routes';
import type { Leg, Route } from '../../test/routes';
import { FALL_SAFE } from './constants/health';
import { PACK_R } from './constants/guns';
import { RUN_SPEED } from './constants/core';
import { touches } from './ctf';
import { bruise, spawn } from './physics';
import { CHAINS, CROWN, HALO, RIBS, VAULT, WAYS, twin } from './routes/seraph';
import { FURY, LEVEL, MID, SERAPH, ZED } from './seraph';
import { EV, KEY, MODE, TEAM } from './types';
import { build } from './world';

const world = build(SERAPH);
const { teams } = SERAPH;
const ROUTES: [string, Route][] = [
  ['Halo', HALO],
  ['Ribs', RIBS],
  ['Chains', CHAINS],
];

/** A runner on the spawn a route starts from. */
const at = (r: Route, team: number) => new Sim(spawn(0, world, r.start, team), world);

/** A route flown from a team's spawn to the other flag and home. */
const flown = (r: Route, from: 'red' | 'blue') => {
  const team = from === 'red' ? TEAM.RED : TEAM.BLUE;
  const s = at(r, team);
  const legs = trip(r, from, twin);
  const there = fly(s, legs.there);
  const took = touches(s.p, teams[1 - team].base);
  const back = fly(s, legs.back);
  return { s, there, back, took, home: touches(s.p, teams[team].base) };
};

describe('SERAPHFALL, the three routes, flown with the real physics', () => {
  const times: Record<string, number> = {};

  for (const [name, r] of ROUTES) {
    for (const from of ['red', 'blue'] as const) {
      it(`takes the ${name} from ${from}'s spawn to the other flag and carries it home, unhurt, never fallen`, () => {
        const f = flown(r, from);
        expect(f.there, JSON.stringify(f.there.failed)).toMatchObject({ ok: true });
        expect(f.took).toBe(true);
        expect(f.back, JSON.stringify(f.back.failed)).toMatchObject({ ok: true });
        expect(f.home).toBe(true);
        expect(f.s.ev & EV.RESPAWN).toBe(0);
        // No landing hard enough to hurt, and never under the hands' hold on the route's lowest floor.
        expect(bruise(f.s.hard)).toBe(0);
        expect(f.s.hard).toBeLessThanOrEqual(FALL_SAFE);
        expect(f.s.low).toBeGreaterThan(Math.min(r.mid[1], LEVEL.low - 2) - 2.5);
        times[`${name} ${from}`] = f.there.seconds;
        times[`${name} ${from} back`] = f.back.seconds;
        if (from === 'blue') {
          // The map is symmetric: so are the times, to a few steps.
          expect(Math.abs(times[`${name} red`] - times[`${name} blue`])).toBeLessThan(0.5);
          expect(Math.abs(times[`${name} red back`] - times[`${name} blue back`])).toBeLessThan(
            0.5,
          );
        }
      });
    }
  }

  it('crosses camp to camp in 22 to 27 s by each of the three', () => {
    expect(times['Halo red']).toBeGreaterThan(22);
    expect(times['Halo red']).toBeLessThan(25);
    expect(times['Ribs red']).toBeGreaterThan(times['Halo red']);
    expect(times['Ribs red']).toBeLessThan(27);
    // The Chains' stair is run (the user, 2026-12-04): 31 s when each of its links was climbed.
    expect(times['Chains red']).toBeGreaterThan(22);
    expect(times['Chains red']).toBeLessThan(25);
  });

  it('crosses the centre line at three heights: over the back, through the chest, on the sword’s guard', () => {
    expect(WAYS).toEqual([HALO, RIBS, CHAINS]);
    expect(WAYS.map(r => r.mid[1])).toEqual([LEVEL.high, LEVEL.mid, LEVEL.low]);
    for (const r of WAYS) {
      expect(r.mid[2]).toBe(MID);
      // Out ends on the line where in starts: its last leg is a run to `mid`.
      const last = r.out.at(-1)!;
      expect(last.k).toBe('go');
      expect([last.to[0], last.y, last.to[1]]).toEqual(r.mid);
      // In ends on the flag.
      const [fx, fy, fz] = teams[0].base;
      const home = r.in.at(-1)!;
      expect([home.to[0], home.y, home.to[1]]).toEqual([fx, fy, fz]);
    }
  });

  it('mirrors a leg across z = 100, its look along the wall and its hang with it', () => {
    expect(twin(go(3, 40, 5))).toEqual(go(3, ZED - 40, 5));
    expect(twin(leap([1, 110], [2, 120], 3, { kicks: [4], via: [5, 130] }))).toEqual(
      leap([1, 90], [2, 80], 3, { kicks: [4], via: [5, 70] }),
    );
    expect(twin(hang([1, 110], [2, 111], 3))).toEqual(hang([1, 90], [2, 89], 3));
    expect(mirror(mirror(HALO.out[5], ZED), ZED)).toEqual(HALO.out[5]);
  });
});

describe('SERAPHFALL, the Halo’s spur to the ring', () => {
  it('goes up from the back to the double damage by the crest (passage 8) and comes down by two drops, from either side', () => {
    for (const f of [(l: Leg) => l, twin]) {
      const [x, y, z] = CROWN.from;
      const s = Sim.at(world).put(x, y, f === twin ? ZED - z : z);
      const up = fly(s, CROWN.up.map(f));
      expect(up, JSON.stringify(up.failed)).toMatchObject({ ok: true });
      const all = EV.WALLRUN_START | EV.DASH | EV.DOUBLE | EV.GRAB | EV.CLIMB;
      expect(s.ev & all).toBe(all);
      expect(s.p.y).toBe(LEVEL.halo);
      expect(Math.hypot(s.p.x - FURY[0], s.p.z - FURY[2])).toBeLessThan(PACK_R);
      const down = fly(s, CROWN.down.map(f));
      expect(down, JSON.stringify(down.failed)).toMatchObject({ ok: true });
      expect(s.p.y).toBe(LEVEL.high);
      expect(bruise(s.hard)).toBe(0);
      expect(s.ev & EV.RESPAWN).toBe(0);
    }
  });
});

describe('SERAPHFALL, the gates', () => {
  /** Whether a leg asks for more than a run and a jump: plain() takes something from it. */
  const gated = (l: Leg) =>
    l.k === 'slide' ||
    l.k === 'hang' ||
    (l.k === 'leap' && (l.dash !== undefined || l.double !== undefined || !!l.run || !!l.kicks));

  /**
   * Flies `legs` from `s` up to each gated one, then that one plain: whether it still gets to the
   * leg's end standing and unhurt. Returns the gated legs and those that plain runs passed.
   */
  const shut = (start: () => Sim, legs: Leg[]) => {
    const [gates, open]: [Leg[], Leg[]] = [[], []];
    for (const [n, l] of legs.entries()) {
      if (!gated(l)) {
        continue;
      }
      const s = start();
      expect(fly(s, legs.slice(0, n)).ok).toBe(true);
      s.hard = 0;
      const f = fly(s, plain([l]));
      const there = Math.hypot(s.p.x - l.to[0], s.p.z - l.to[1]) < 2;
      gates.push(l);
      if (f.ok && there && s.hard <= FALL_SAFE && !(s.ev & EV.RESPAWN)) {
        open.push(l);
      }
    }
    return { gates, open };
  };

  it('fail with plain legs, every one of them: no dash, second jump, wall-run, kick, slide or hang', () => {
    let count = 0;
    for (const [name, r] of ROUTES) {
      for (const from of ['red', 'blue'] as const) {
        const team = from === 'red' ? TEAM.RED : TEAM.BLUE;
        const legs = trip(r, from, twin);
        const { gates, open } = shut(() => at(r, team), [...legs.there, ...legs.back]);
        expect(open, `${name} from ${from}`).toEqual([]);
        // Each gate of the route twice a trip: its own on the way out, its twin on the way in, and back.
        expect(gates.length, name).toBe({ Halo: 8, Ribs: 12, Chains: 2 }[name]);
        count += gates.length;
      }
    }
    expect(count).toBe(44);
    const [x, y, z] = CROWN.from;
    const crown = shut(() => Sim.at(world).put(x, y, z), CROWN.up);
    expect(crown.gates).toHaveLength(1);
    expect(crown.open).toEqual([]);
  });

  it('are the nine passages’ own: which legs are gated, a route', () => {
    const kinds = (r: Route) =>
      [...r.out, ...r.in]
        .filter(gated)
        .map(l =>
          l.k === 'leap'
            ? [
                l.kicks ? `kicks ${l.kicks.length}` : '',
                l.run ? 'run' : '',
                l.dash === undefined ? '' : 'dash',
                l.double === undefined ? '' : 'double',
              ]
                .filter(Boolean)
                .join(' ')
            : l.k,
        );
    // Out: the Quill, the Pinion. In: the Pinion, the Quill come down along one wall.
    expect(kinds(HALO)).toEqual([
      'kicks 4',
      'run dash double',
      'run dash double',
      'run dash double',
    ]);
    // Out: the Collarbone's slide and its jump, the arcade. In: the arcade, the gap, the slot.
    expect(kinds(RIBS)).toEqual(['slide', 'double', 'kicks 1', 'kicks 1', 'double', 'slide']);
    // Out: the Sword. In: nothing asked for (the Sword is jumped down, the stair run).
    expect(kinds(CHAINS)).toEqual(['dash']);
  });
});

// ---------------------------------------------------------------------------------------------
// What the pilot did, step by step.

interface Tick {
  keys: number;
  /** The mode before the step and after it, the events of the step, the wall's side. */
  was: number;
  mode: number;
  ev: number;
  wall: number;
  y: number;
  /** Speed on the floor plane, and the hardest landing so far. */
  v: number;
}

/** Records every step of a runner from now on. */
const trace = (s: Sim): Tick[] => {
  const ticks: Tick[] = [];
  const step = s.step.bind(s);
  s.step = (keys, yaw, pitch) => {
    const was = s.p.mode;
    const p = step(keys, yaw, pitch);
    ticks.push({
      keys,
      was,
      mode: p.mode,
      ev: p.ev,
      wall: p.wall,
      y: p.y,
      v: Math.hypot(p.vx, p.vz),
    });
    return p;
  };
  return ticks;
};

const TECHNIQUES = [
  'sprint',
  'jump',
  'double jump',
  'dash',
  'air dash',
  'slide',
  'slide-jump',
  'wall-run',
  'wall kick',
  'zigzag kicks',
  'ledge grab + climb',
  'hang + vault',
  'drop',
] as const;
type Technique = (typeof TECHNIQUES)[number];

/** Steps after a slide within which a jump still has its speed: a jump out of it. */
const OUT_OF_SLIDE = 12;

/** The techniques in a run of steps. */
const used = (ticks: Tick[]): Set<Technique> => {
  const u = new Set<Technique>();
  let [slid, kicks, side, grabbed, left] = [-Infinity, 0, 0, false, NaN];
  for (const [k, t] of ticks.entries()) {
    const floor = t.was === MODE.GROUND || t.was === MODE.SLIDE || t.was === MODE.CROUCH;
    if (t.keys & KEY.SPRINT && t.mode === MODE.GROUND && t.v > RUN_SPEED + 2) {
      u.add('sprint');
    }
    if (t.mode === MODE.SLIDE) {
      u.add('slide');
      slid = k;
    }
    if (t.ev & EV.JUMP && !(t.ev & EV.DOUBLE)) {
      if (floor) {
        u.add('jump');
        if (k - slid <= OUT_OF_SLIDE) {
          u.add('slide-jump');
        }
      } else if (t.was === MODE.WALLRUN) {
        u.add('wall kick');
        // A second kick with no floor between, off the facing wall.
        kicks = side && side !== t.wall ? kicks + 1 : 1;
        side = t.wall;
        if (kicks >= 2) {
          u.add('zigzag kicks');
        }
      } else if (t.was === MODE.HANG && t.mode === MODE.AIR) {
        u.add('hang + vault');
      }
    }
    if (t.ev & EV.DOUBLE) {
      u.add('double jump');
    }
    if (t.ev & EV.DASH) {
      u.add(floor ? 'dash' : 'air dash');
    }
    if (t.ev & EV.WALLRUN_START) {
      u.add('wall-run');
    }
    grabbed ||= !!(t.ev & EV.GRAB);
    if (t.ev & EV.CLIMB && grabbed) {
      u.add('ledge grab + climb');
    }
    // Off a floor with no jump, and down on one 1.5 m or more under it.
    if (floor && t.mode === MODE.AIR && !(t.ev & EV.JUMP)) {
      left = t.y;
    }
    if (t.ev & (EV.JUMP | EV.GRAB)) {
      left = NaN;
    }
    if (t.ev & EV.LAND) {
      if (left - t.y >= 1.5) {
        u.add('drop');
      }
      [kicks, side, grabbed, left] = [0, 0, false, NaN];
    }
  }
  return u;
};

/** The combos of the plan's table of passages: what one leg (two for the Collarbone) chains. */
const COMBOS: Record<string, { legs: number; all: Technique[]; more?: (t: Tick[]) => boolean }> = {
  '2, the Pinion': { legs: 1, all: ['sprint', 'jump', 'wall-run', 'air dash', 'double jump'] },
  '3, the Quill': {
    legs: 1,
    all: ['jump', 'wall-run', 'wall kick', 'zigzag kicks', 'ledge grab + climb'],
    // Four kicks, each off the wall facing the last one's.
    more: t => {
      const sides = t.filter(x => x.ev & EV.JUMP && x.was === MODE.WALLRUN).map(x => x.wall);
      return sides.length === 4 && sides.every((w, n) => !n || w !== sides[n - 1]);
    },
  },
  '4, the Collarbone': {
    legs: 2,
    all: ['sprint', 'slide', 'slide-jump', 'double jump', 'ledge grab + climb'],
  },
  '5, the rib arcade': {
    legs: 1,
    all: ['jump', 'wall-run', 'wall kick'],
    // Two wall-runs, the kick between them.
    more: t => {
      const runs = t.flatMap((x, n) => (x.ev & EV.WALLRUN_START ? [n] : []));
      const kick = t.findIndex(x => x.ev & EV.JUMP && x.was === MODE.WALLRUN);
      return runs.length === 2 && runs[0] < kick && kick < runs[1];
    },
  },
  '8, the Halo': {
    legs: 1,
    all: ['jump', 'wall-run', 'wall kick', 'air dash', 'double jump', 'ledge grab + climb'],
  },
  '9, the Sword': {
    legs: 1,
    all: ['sprint', 'jump', 'air dash', 'ledge grab + climb'],
    // No second jump and no wall: the dash alone carries the jump to the guard's edge.
    more: t => !t.some(x => x.ev & (EV.DOUBLE | EV.WALLRUN_START)),
  },
};

describe('SERAPHFALL, the techniques', () => {
  it('uses every one across the three routes, and chains them as the passages 2, 3, 4, 5, 8 and 9 ask', () => {
    const all = new Set<Technique>();
    const combos = new Set<string>();
    const by: Record<string, Set<Technique>> = {};
    /** Flies legs and notes what each leg used, and each pair of legs. */
    const watch = (name: string, s: Sim, legs: Leg[]) => {
      const ticks = trace(s);
      const cuts = [0];
      expect(fly(s, legs, () => cuts.push(ticks.length)).ok, name).toBe(true);
      by[name] ??= new Set();
      for (let n = 0; n < legs.length; n++) {
        for (const [key, c] of Object.entries(COMBOS)) {
          const part = ticks.slice(cuts[n], cuts[Math.min(n + c.legs, legs.length)]);
          const u = used(part);
          if (c.all.every(t => u.has(t)) && (c.more?.(part) ?? true)) {
            combos.add(key);
          }
        }
        for (const t of used(ticks.slice(cuts[n], cuts[n + 1]))) {
          all.add(t);
          by[name].add(t);
        }
      }
      // A technique that spans legs (a slide, then the jump out of it).
      for (const t of used(ticks)) {
        all.add(t);
        by[name].add(t);
      }
    };
    for (const [name, r] of ROUTES) {
      const s = at(r, TEAM.RED);
      const legs = trip(r, 'red', twin);
      watch(name, s, legs.there);
      watch(name, s, legs.back);
    }
    // The Halo's spur is the Halo's: passage 8 is flown from the back, where the route runs.
    const [x, y, z] = CROWN.from;
    watch('Halo', Sim.at(world).put(x, y, z), [...CROWN.up, ...CROWN.down]);

    // So is the Chains' spur: the vault off its stair (passage 6).
    const [vx, vy, vz] = VAULT.from;
    watch('Chains', Sim.at(world).put(vx, vy, vz), VAULT.legs);

    expect([...all].sort()).toEqual([...TECHNIQUES].sort());
    expect([...combos].sort()).toEqual(Object.keys(COMBOS).sort());
    // Each route has its character: the Halo's kicks and combos, the Ribs' slide and wall-runs in
    // series, the Chains' dash and its vault, with no wall-run at all.
    expect(by.Halo.has('zigzag kicks')).toBe(true);
    expect(by.Ribs.has('slide-jump')).toBe(true);
    expect(by.Chains.has('hang + vault')).toBe(true);
    expect(by.Chains.has('air dash')).toBe(true);
    expect(by.Chains.has('wall-run')).toBe(false);
  });
});
