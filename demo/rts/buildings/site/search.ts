// Where the three buildings stand on a generated Highline (data.ts): A on red's half near AIM of
// the way from red's base, C on blue's as far from blue's landing zone, B on the centre line;
// each in the first of its forms that fits, turned as it fits, its pick-ups and racks moved and
// its props cleared with their twins so the map stays its own mirror. Pure, no DOM (site.test.ts).
import { LEAP, PACE } from '../../../../src/shared/nav/constants';
import { navOf, path } from '../../../../src/shared/nav';
import type { Nav } from '../../../../src/shared/nav';
import { landingOf } from '../../reinforce';
import { build } from '../../../../src/shared/world';
import type { World, WorldDef } from '../../../../src/shared/world';
import type { Box } from '../data';
import {
  AIM,
  AIM_FROM,
  AIM_TO,
  EDGE,
  EVEN,
  FAIR_TIME,
  FORMS,
  PAIRS,
  PICK_GAP,
  PICK_MOVE,
  PICK_ROOM,
  SHIFT,
  SITE_ITEM,
  SITE_LANE,
  SITE_STEP,
  RELIEF_STEP,
  SLACK,
  FINALS,
  TRIES,
} from './data';
import { PLAYER_H } from '../../../../src/shared/constants/core';
import { PICK_H } from '../../../../src/shared/constants/guns';
import { withSite } from './apply';
import { floorAt, groundOf, inside, misfit, offRect, segOff, takenBy } from './ground';
import type { Ground } from './ground';
import { grown, pointOf } from './place';
import { slabOf } from './relief';
import type { Slab } from './relief';
import type { Placed, Site } from './place';

type Vec3 = [number, number, number];
/** Whether a building may stand on a map's floor at `h` over (x, z) (siteOf() `keep`). */
export type Keep = (w: World, x: number, z: number, h: number) => boolean;

/** Seconds a bot takes from `a` to `b` on `nav`: its runs at PACE, each crossing's toll LEAP. */
export const timeOf = (nav: Nav, w: World, a: Vec3, b: Vec3) => {
  let at = a;
  let t = 0;
  for (const s of path(nav, w, a, b)) {
    t += Math.hypot(s.to[0] - at[0], s.to[2] - at[2]) / PACE + (s.leg ? LEAP : 0);
    at = s.to;
  }
  return t;
};

/** Whether red to A takes as long as blue to C, red to C as blue to A, both to B (`t`: by team, by point). */
const evenIn = (t: number[][], share = FAIR_TIME, slack = SLACK) => {
  const fair = (u: number, v: number) => Math.abs(u - v) <= Math.max(share * Math.max(u, v), slack);
  return fair(t[0][0], t[1][2]) && fair(t[0][2], t[1][0]) && fair(t[0][1], t[1][1]);
};

/** Each team's seconds from its landing zone to each of `points` on `def`'s nav. */
const timesOn = (def: WorldDef, points: Vec3[]) => {
  const w = build(def);
  const nav = navOf(w);
  return [0, 1].map(team => points.map(p => timeOf(nav, w, landingOf(w, team), p)));
};

/** The spots nearest `aim` first (x then z on ties: one order on every machine). */
const byAim = (spots: [number, number][], aim: [number, number]) =>
  spots
    .map(s => ({ s, d: Math.hypot(s[0] - aim[0], s[1] - aim[1]) }))
    .sort((a, b) => a.d - b.d || a.s[0] - b.s[0] || a.s[1] - b.s[1])
    .map(({ s }) => s);

/**
 * Whether a pick-up or a rack may stand at `at`, by test/pickups.ts problems()' rules: on one top of
 * the map (no prop, which may go) EDGE in from its edges, no step within its circle, room for a
 * body; PICK_GAP from every other pick-up, rack, base and spawn at any height; and clear of the
 * buildings, the legs and its own floor's brushes.
 */
const free = (g: Ground, envs: Box[], taken: Vec3[], at: Vec3) => {
  const [x, y, z] = at;
  const r = PICK_ROOM;
  const near = (q: number) => Math.abs(q - y) < 3;
  const room: Box = [
    [x - r, y, z - r],
    [x + r, y + PLAYER_H, z + r],
  ];
  const { brushes } = g.w.def;
  const top = brushes.some(
    (b, k) =>
      !g.props.has(k) &&
      b.max[1] === y &&
      b.min[0] + EDGE <= x &&
      x <= b.max[0] - EDGE &&
      b.min[2] + EDGE <= z &&
      z <= b.max[2] - EDGE,
  );
  const step = brushes.some(
    b =>
      b.min[0] < x + r &&
      b.max[0] > x - r &&
      b.min[2] < z + r &&
      b.max[2] > z - r &&
      b.max[1] !== y &&
      Math.abs(b.max[1] - y) < PICK_H,
  );
  return (
    top &&
    !step &&
    envs.every(e => offRect(e, x, z) >= SITE_ITEM + 1) &&
    taken.every(t => Math.hypot(t[0] - x, t[2] - z) >= PICK_GAP) &&
    g.lanes.every(([a, c]) => !(near(a[1]) || near(c[1])) || segOff([at, at], a, c) >= SITE_LANE) &&
    inside(g.w, room, y).length === 0
  );
};

/**
 * Where the pick-ups and racks by the buildings go (SITE_ITEM of an envelope or nearer): one of
 * the centre line along it; one of a half with its twin, to the nearest spot within PICK_MOVE on
 * its own floor whose mirror is free too. None when one finds no spot.
 */
const movesOf = (
  g: Ground,
  placed: Site['placed'],
  length: number,
  width: number,
  bare: number[] = [],
) => {
  const envs = placed.flatMap((p, i) => (bare.includes(i) ? [] : [grown(i, p)]));
  const by = (q: Vec3) =>
    envs.some(e => q[1] > e[0][1] - 1 && q[1] < e[1][1] + 1 && offRect(e, q[0], q[2]) < SITE_ITEM);
  const twin = (q: Vec3): Vec3 => [q[0], q[1], length - q[2]];
  const same = (a: Vec3, b: Vec3) => a.every((v, k) => Math.abs(v - b[k]) < 1e-6);
  const moving = new Set<Vec3>();
  for (const q of g.picks.filter(by)) {
    moving.add(q);
    const t = g.picks.find(o => same(o, twin(q)));
    if (t) {
      moving.add(t);
    }
  }
  const taken = [...g.picks.filter(q => !moving.has(q)), ...g.fixed];
  const moves: [Vec3, Vec3][] = [];
  const done = new Set<Vec3>();
  const steps = Math.round(PICK_MOVE / SITE_STEP);
  for (const q of moving) {
    if (done.has(q)) {
      continue;
    }
    const line = Math.abs(q[2] - length / 2) < 1e-6;
    const t = line ? undefined : [...moving].find(o => o !== q && same(o, twin(q)));
    const n = line ? Math.ceil(width / SITE_STEP) : steps;
    const spots: [number, number][] = [];
    for (let a = -n; a <= n; a++) {
      for (let b = line ? 0 : -steps; b <= (line ? 0 : steps); b++) {
        spots.push([q[0] + a * SITE_STEP, q[2] + b * SITE_STEP]);
      }
    }
    const to = byAim(spots, [q[0], q[2]]).find(([x, z]) => {
      const at: Vec3 = [x, q[1], z];
      return free(g, envs, taken, at) && (!t || free(g, envs, [...taken, at], twin(at)));
    });
    if (!to) {
      return undefined;
    }
    const at: Vec3 = [to[0], q[1], to[1]];
    moves.push([q, at]);
    taken.push(at);
    done.add(q);
    if (t) {
      moves.push([t, twin(at)]);
      taken.push(twin(at));
      done.add(t);
    }
  }
  return moves;
};

/** A brush's twin across the centre line (gen/highline/index.ts flipAcross()), by index. */
const twinOf = (def: WorldDef, k: number, length: number): number | undefined => {
  const b = def.brushes[k];
  const same = (u: number, v: number) => Math.abs(u - v) < 1e-6;
  const j = def.brushes.findIndex(
    o =>
      same(o.min[0], b.min[0]) &&
      same(o.max[0], b.max[0]) &&
      same(o.min[1], b.min[1]) &&
      same(o.max[1], b.max[1]) &&
      same(o.min[2], length - b.max[2]) &&
      same(o.max[2], length - b.min[2]),
  );
  return j < 0 ? undefined : j;
};

/** The props the three take the place of, each with its twin. */
const clearedOf = (
  def: WorldDef,
  g: Ground,
  placed: Site['placed'],
  length: number,
  bare: number[] = [],
) => {
  const out = new Set<number>();
  placed.forEach((p, i) => {
    if (bare.includes(i)) {
      return;
    }
    for (const k of takenBy(g, i, p)) {
      out.add(k);
      const t = twinOf(def, k, length);
      if (t !== undefined) {
        out.add(t);
      }
    }
  });
  return [...out].sort((a, b) => a - b);
};

/**
 * The three buildings' places on a map drawn as Highline and Tranquility are (red's base at high z,
 * blue's its mirror across the centre line between them, as gen/highline/index.ts and moon.ts draw
 * them), or none when one finds no room. The line is the bases' own: z at their middle, and the
 * search's x across it. A map whose bases do not face each other along z (none in MAPS) gets none.
 * `keep`: whether a building may stand on the floor at `h` over (x, z) (Seraphfall's, seraph.ts).
 * `bareB`: where B stands bare when no fair spot holds its building (Site.bare; Seraphfall's).
 */
export const siteOf = (
  def: WorldDef,
  keep?: Keep,
  bareB?: (w: World) => Vec3 | undefined,
): Site | undefined => {
  const [red, blue] = def.teams.map(t => t.base);
  if (Math.abs(red[0] - blue[0]) > 1e-6 || red[2] <= blue[2]) {
    return undefined;
  }
  const g = groundOf(def);
  const length = red[2] + blue[2];
  const zed = length / 2;
  const width = Math.max(...def.brushes.map(b => b.max[0]));
  // On a relief, a metre between spots (each weighs its slab's ground, relief.ts).
  const step = g.w.relief ? RELIEF_STEP : SITE_STEP;
  const xs = Array.from({ length: Math.floor(width / step) + 1 }, (_, k) => k * step);
  const along = (k: number) => red[2] + (blue[2] - red[2]) * k;
  // Each spot weighed once: C's spots come back for each of A's.
  const seen = new Map<string, Placed | undefined>();
  const placed = (i: number, form: number, [x, z]: [number, number], turns: number[]) => {
    const key = `${i} ${form} ${x} ${z}`;
    if (seen.has(key)) {
      return seen.get(key);
    }
    let got: Placed | undefined;
    if (g.w.relief) {
      // On a relief, the building's slab sets its floor (relief.ts).
      for (const turn of turns) {
        const s = slabOf(g, i, x, z, turn, form);
        if (typeof s !== 'string') {
          got = { at: [x, s.top, z], turn, form };
          break;
        }
      }
      seen.set(key, got);
      return got;
    }
    const h = floorAt(g.w, x, z);
    if (Number.isFinite(h) && (!keep || keep(g.w, x, z, h))) {
      for (const turn of turns) {
        const p: Placed = { at: [x, h, z], turn, form };
        if (!misfit(g, i, p)) {
          got = p;
          break;
        }
      }
    }
    seen.set(key, got);
    return got;
  };
  const firstForm = (i: number, spots: [number, number][], turns: number[], n: number) => {
    for (const form of FORMS[i].keys()) {
      const out: Placed[] = [];
      for (const s of spots) {
        const p = placed(i, form, s, turns);
        if (p && out.push(p) >= n) {
          break;
        }
      }
      if (out.length) {
        return out;
      }
    }
    return [];
  };
  // B on the line, as near the bases' x as it fits; turned 0 or a half turn, its own mirror.
  const bsAll = firstForm(
    1,
    byAim(
      xs.map(x => [x, zed]),
      [red[0], zed],
    ),
    [0, 2],
    PAIRS,
  );
  // A near AIM of the way from red's base; C as far from blue's landing zone, near A's mirror.
  const zs: number[] = [];
  for (let z = along(AIM_TO); z <= along(AIM_FROM); z += step) {
    zs.push(Math.round(z / step) * step);
  }
  const as = byAim(
    xs.flatMap(x => zs.map((z): [number, number] => [x, z])),
    [red[0], along(AIM)],
  );
  // Fair by the bots' times on the nav (timeOf()): A from red's landing zone as C from blue's, C
  // from red's as A from blue's, B from both alike; C first near A's mirror, its line-of-sight gap
  // within EVEN first to spare the nav's searches.
  const nav = navOf(g.w);
  const zones = [0, 1].map(t => landingOf(g.w, t));
  const times = new Map<string, number>();
  const time = (team: number, at: Vec3) => {
    const key = `${team} ${at}`;
    let t = times.get(key);
    if (t === undefined) {
      times.set(key, (t = timeOf(nav, g.w, zones[team], at)));
    }
    return t;
  };
  const off = (q: Vec3, [x, , z]: Vec3) => Math.hypot(q[0] - x, q[2] - z);
  // A pair is weighed on the variant's nav, `toll` seconds added to each team's time to A and to
  // C: the buildings turn the ways round them, and their toll is measured once a whole site
  // stands (below).
  const pairsWith = (toll: number[][]) => {
    const pairs: { a: Placed; c: Placed; off: number }[] = [];
    for (const cForm of FORMS[2].keys()) {
      for (const s of as) {
        const a = placed(0, 0, s, [0, 1, 2, 3]);
        if (!a) {
          continue;
        }
        const pa = pointOf(0, a);
        const d = off(pa, zones[0]);
        const cs = byAim(
          xs
            .filter(x => Math.abs(x - pa[0]) <= SHIFT)
            .flatMap(x => zs.map((z): [number, number] => [x, length - z]))
            .filter(([x, z]) => Math.abs(off([x, 0, z], zones[1]) - d) <= EVEN),
          [pa[0], length - pa[2]],
        );
        // Of TRIES spots that hold C, the fairest.
        let best: { a: Placed; c: Placed; off: number } | undefined;
        let tried = 0;
        for (const q of cs) {
          const c = placed(2, cForm, q, [2, 3, 0, 1]);
          if (!c) {
            continue;
          }
          const pc = pointOf(2, c);
          const t = [0, 1].map(team => [
            time(team, pa) + toll[team][0],
            0,
            time(team, pc) + toll[team][2],
          ]);
          const gap = Math.max(Math.abs(t[0][0] - t[1][2]), Math.abs(t[0][2] - t[1][0]));
          if (evenIn(t) && (!best || gap < best.off)) {
            best = { a, c, off: gap };
          }
          if (++tried >= TRIES) {
            break;
          }
        }
        if (best && pairs.push(best) >= PAIRS) {
          break;
        }
      }
      if (pairs.length) {
        break;
      }
    }
    return pairs.sort((u, v) => u.off - v.off);
  };
  let bs = bsAll.filter(b => {
    const p = pointOf(1, b);
    return evenIn([
      [0, time(0, p), 0],
      [0, time(1, p), 0],
    ]);
  });
  // No fair spot for B's building: B bare at `bareB`'s spot, A and C standing (Site.bare).
  const bareAt = bs.length ? undefined : bareB?.(g.w);
  const bare = bareAt ? [1] : [];
  if (bareAt) {
    bs = [{ at: bareAt, turn: 0, form: 1 }];
  }
  // The first site whose pick-ups find room and that is still fair with the buildings standing;
  // when one is not, its buildings' toll on each way is measured on it and the pairs drawn again:
  // FINALS sites weighed at most.
  let toll = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  let finals = 0;
  const failed = new Set<string>();
  const keyOf = (...ps: Placed[]) => ps.map(p => `${p.at} ${p.turn} ${p.form}`).join(' ');
  // On a relief, a B whose deck turns the ways round it unfairly (the nav's mesh about the rille
  // is not its own mirror) is dropped for the next on the line.
  const unfair = new Set<Placed>();
  while (finals < FINALS) {
    const pairs = pairsWith(toll);
    const before = finals;
    for (const b of bs) {
      if (unfair.has(b)) {
        continue;
      }
      for (const { a, c } of pairs) {
        const all: Site['placed'] = [a, b, c];
        if (failed.has(keyOf(...all))) {
          continue;
        }
        const moves = movesOf(g, all, length, width, bare);
        if (!moves) {
          continue;
        }
        const site: Site = { placed: all, moves, cleared: clearedOf(def, g, all, length, bare) };
        if (bare.length) {
          site.bare = bare;
        }
        if (g.w.relief) {
          site.slabs = all.map(
            (p, i) => (slabOf(g, i, p.at[0], p.at[2], p.turn, p.form) as Slab).box,
          );
        }
        const points = all.map((p, i) => (bare.includes(i) ? p.at : pointOf(i, p)));
        const t = timesOn(withSite(def, site), points);
        if (evenIn(t)) {
          return site;
        }
        toll = t.map((row, team) => row.map((v, i) => v - time(team, points[i])));
        failed.add(keyOf(...all));
        if (g.w.relief && !evenIn([0, 1].map(team => [0, t[team][1], 0]))) {
          unfair.add(b);
        }
        finals++;
        break;
      }
      if (finals > before) {
        break;
      }
    }
    if (finals === before) {
      return undefined;
    }
  }
  return undefined;
};
