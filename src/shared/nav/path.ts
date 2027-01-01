import type { World } from '../world';
import { PASS } from './types';
import type { Edge, Nav, Step, Vec3 } from './types';
import { AREA, DOWN, DUCK_COST, EDGE, HOP_COST, OTHER, OVER, PACE, RUN_IN } from './constants';
import { end } from './crossings';
import { barred, flat, heightAt } from './geometry';
import { locate, onto, under } from './locate';
import { HOP_UP, quick, skips, toward } from './short';
import type { Spot } from './short';

/** Twice the signed area of the triangle a, b, c on the floor plane. */
const area = (a: number[], b: number[], c: number[]): number =>
  (c[0] - a[0]) * (b[1] - a[1]) - (b[0] - a[0]) * (c[1] - a[1]);

/**
 * The corners of the shortest line from `s` to `t` through the portals, each [left, right] as one
 * goes (the simple stupid funnel algorithm), `t` last.
 */
export const funnel = (s: number[], ports: [number[], number[]][], t: number[]): number[][] => {
  const ps: [number[], number[]][] = [...ports, [t, t]];
  const out: number[][] = [];
  let [apex, left, right] = [s, s, s];
  let [ai, li, ri] = [-1, -1, -1];
  for (let i = 0; i < ps.length; i++) {
    const [l, r] = ps[i];
    if (area(apex, right, r) <= 0) {
      if (apex === right || area(apex, left, r) > 0) {
        [right, ri] = [r, i];
      } else {
        out.push(left);
        [apex, ai] = [left, li];
        [left, right, ri] = [apex, apex, ai];
        i = ai;
        continue;
      }
    }
    if (area(apex, left, l) >= 0) {
      if (apex === left || area(apex, right, l) < 0) {
        [left, li] = [l, i];
      } else {
        out.push(right);
        [apex, ai] = [right, ri];
        [left, right, li] = [apex, apex, ai];
        i = ai;
        continue;
      }
    }
  }
  if (out.at(-1) !== t) {
    out.push(t);
  }
  return out;
};

/** A binary heap of indices by cost, smallest first. */
const pop = (h: number[], f: Float64Array): number => {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    let i = 0;
    for (;;) {
      const [l, r] = [2 * i + 1, 2 * i + 2];
      let m = i;
      if (l < h.length && f[h[l]] < f[last] && (r >= h.length || f[h[l]] <= f[h[r]])) {
        m = l;
      } else if (r < h.length && f[h[r]] < f[last]) {
        m = r;
      }
      if (m === i) {
        break;
      }
      h[i] = h[m];
      i = m;
    }
    h[i] = last;
  }
  return top;
};
const push = (h: number[], f: Float64Array, v: number): void => {
  let i = h.push(v) - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (f[h[p]] <= f[v]) {
      break;
    }
    h[i] = h[p];
    i = p;
  }
  h[i] = v;
};

/** The point of the segment a b nearest (x, z). */
const nearest = (a: number[], b: number[], x: number, z: number): [number, number] => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(
    Math.max(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0),
    1,
  );
  return [a[0] + dx * t, a[1] + dz * t];
};

/**
 * The points a bot goes through from `a` to `b`, the last `b` or, when no way gets there, the
 * nearest point it can get to. The links of the routes other than `prefer` (a route under `ways`)
 * cost more, so bots that prefer different ones spread over the map. Off the mesh, `b` alone. With
 * `short`, a commander's order's (short.ts): the links at the time they take, whoever fell off them,
 * and the walks straight from sight to sight.
 */
export const path = (nav: Nav, w: World, a: Vec3, b: Vec3, prefer = -1, short = false): Step[] => {
  const [s, sp] = locate(nav, w, a);
  const [t, tp] = locate(nav, w, b);
  if (s < 0) {
    return [{ to: b }];
  }
  // On a map whose two sides are not mirrored (WorldDef.lanes), every walk goes straight from sight to sight as well:
  // along the portals' nearest points the same way took 9.6 s one way and 11.7 s back.
  const direct = short || !!w.def.lanes;
  const n = nav.polys.length;
  const g = new Float64Array(n).fill(Infinity);
  const f = new Float64Array(n).fill(Infinity);
  const prev = new Array<Edge | undefined>(n);
  const back = new Int32Array(n).fill(-1);
  const at = new Float64Array(2 * n);
  const done = new Uint8Array(n);
  // On a map that asks for it (WorldDef.routed), the estimate never exceeds the true cost (A*): with
  // a preferred route, its links cost 1/OTHER of a run, so a metre may cost that little. Over the
  // plain pace, the search never took a route that bends away from the goal: on generated Landfall's
  // forest, 1.29 captures a match, 4.71 with it. The other maps keep the plain pace (the user,
  // 2026-12-19, #934): on hand-made Landfall it cost 3.08 -> 2.25 captures.
  const least = prefer < 0 || !w.def.routed ? PACE : PACE * OTHER;
  const h = (i: number) => flat(at[2 * i], at[2 * i + 1], b[0], b[2]) / least;
  g[s] = flat(a[0], a[2], sp[0], sp[2]) / PACE;
  [at[2 * s], at[2 * s + 1]] = [sp[0], sp[2]];
  f[s] = g[s] + h(s);
  const heap = [s];
  // The rectangle nearest b reached so far, for a goal no way gets to.
  let close = s;
  while (heap.length) {
    const i = pop(heap, f);
    if (done[i]) {
      continue;
    }
    done[i] = 1;
    if (h(i) < h(close)) {
      close = i;
    }
    if (i === t) {
      break;
    }
    const [x, z] = [at[2 * i], at[2 * i + 1]];
    // Across deep water it swims, slower than it runs.
    const pace = nav.polys[i].wet ? PACE / nav.swim : PACE;
    for (const e of nav.out[i]) {
      if (done[e.to] || barred(w, nav.polys[e.to])) {
        continue;
      }
      let c: number;
      let p: [number, number];
      if (e.legs) {
        const [fx, , fz] = e.from!;
        // Its own route's links cheaper, the others' dearer: the walks between are everyone's.
        const other = e.route! < 0 || prefer < 0 ? 1 : e.route === prefer ? 1 / OTHER : OTHER;
        c =
          flat(x, z, fx, fz) / pace +
          (short ? quick(e) * other : e.cost * other * (1 + (e.fails ?? 0))) +
          (e.toll && other > 1 ? AREA : 0);
        p = [e.end![0], e.end![2]];
      } else {
        p = direct ? toward(e.a!, e.b!, x, z, b[0], b[2]) : nearest(e.a!, e.b!, x, z);
        c =
          flat(x, z, p[0], p[1]) / pace +
          (e.pass === PASS.HOP ? (short ? HOP_UP : HOP_COST) : e.pass ? DOWN : 0);
      }
      c += nav.polys[e.to].low && !nav.polys[i].low ? DUCK_COST : 0;
      // Onto a crossing of another route than its own, by a portal or a link.
      const r = nav.route[e.to];
      c += r >= 0 && prefer >= 0 && r !== prefer && nav.route[i] !== r ? AREA : 0;
      if (g[i] + c < g[e.to]) {
        g[e.to] = g[i] + c;
        prev[e.to] = e;
        back[e.to] = i;
        [at[2 * e.to], at[2 * e.to + 1]] = p;
        f[e.to] = g[e.to] + h(e.to);
        push(heap, f, e.to);
      }
    }
  }
  const goal = t >= 0 && done[t] ? t : close;
  // On the floor it stands on, b itself; else the nearest point of the floor got to.
  const target =
    goal !== t
      ? onto(w, nav.polys[goal], b[0], b[2])
      : flat(b[0], b[2], tp[0], tp[2]) < 0.5
        ? b
        : tp;
  const edges: Edge[] = [];
  for (let i = goal; i !== s && prev[i]; i = back[i]) {
    edges.unshift(prev[i]!);
  }
  // The walks between the links, pulled straight through their portals.
  const steps: Step[] = [];
  let from: Vec3 = a;
  let polyAt = s;
  let ports: [number[], number[]][] = [];
  let heights: number[] = [];
  // Whether each rectangle of the walk is deep water: the one it starts in, then one past each portal.
  let wets = [!!nav.polys[s].wet];
  // The rectangles of the walk, one past each portal, and where it starts.
  let seq = [s];
  const fresh = () => {
    [ports, heights] = [[], []];
    wets = [!!nav.polys[polyAt].wet];
    seq = [polyAt];
  };
  const walk = (to: Vec3) => {
    const pts = funnel([from[0], from[2]], ports, [to[0], to[2]]);
    if (direct && pts.length > 1) {
      straighten(pts, to);
      return;
    }
    // The line pulled straight keeps no point in the water it crosses: each point says so (Step.wet).
    let left = 0;
    const add = (v: Vec3, n: number) => {
      const wet = wets.slice(left, n + 1).some(Boolean);
      steps.push(wet ? { to: v, wet } : { to: v });
      left = n;
    };
    for (const [k, q] of pts.entries()) {
      if (k < pts.length - 1) {
        const n = ports.findIndex(pt => pt[0] === q || pt[1] === q);
        add([q[0], heights[n] ?? to[1], q[1]], n < 0 ? left : n + 1);
      }
    }
    add(to, ports.length);
    fresh();
  };
  /** A walk's points `pts` to `to`, but for those it goes straight past (short.ts). */
  const straighten = (pts: number[][], to: Vec3) => {
    const port = pts.map(q => ports.findIndex(pt => pt[0] === q || pt[1] === q));
    port[port.length - 1] = ports.length - 1;
    const spots: Spot[] = [
      { x: from[0], z: from[2], y: from[1], poly: seq[0] },
      ...pts.map(([x, z], k) => ({
        x,
        z,
        y: k < pts.length - 1 ? (heights[port[k]] ?? to[1]) : to[1],
        poly: seq[port[k] + 1],
      })),
    ];
    let left = 0;
    let was = 0;
    for (const k of skips(nav, w, spots).slice(1)) {
      const n = port[k - 1] + 1;
      const { x, y, z } = spots[k];
      // Straight past a point, it crosses no water; else as the walk has it.
      const wet = k === was + 1 && wets.slice(left, n + 1).some(Boolean);
      const v: Vec3 = k === spots.length - 1 ? to : [x, y, z];
      steps.push(wet ? { to: v, wet } : { to: v });
      [left, was] = [n, k];
    }
    fresh();
  };
  for (const e of edges) {
    if (e.legs) {
      // A link that starts where the last one ended is flown on from it: a walk to its point would
      // run a body off a stone.
      const [fx, , fz] = e.from!;
      if (ports.length || !steps.at(-1)?.leg || flat(from[0], from[2], fx, fz) > 1) {
        // A jump with no run of its own is come at along its way, from RUN_IN back on the same floor.
        const l = e.legs[0];
        if (l.k === 'leap' && (l.sprint || !direct)) {
          const d = flat(l.at[0], l.at[1], l.to[0], l.to[1]) || 1;
          const [rx, rz] = [
            fx - ((l.to[0] - l.at[0]) / d) * RUN_IN,
            fz - ((l.to[1] - l.at[1]) / d) * RUN_IN,
          ];
          // Floor all along the run-in, at the take-off's height: no gap, no wall's lee to cross.
          let level = true;
          for (let u = 0; u <= 1 && level; u += 0.25) {
            const [ux, uz] = [rx + (fx - rx) * u, rz + (fz - rz) * u];
            const k = under(nav, w, ux, e.from![1], uz, 0);
            level = k >= 0 && Math.abs(heightAt(w, nav.polys[k], ux, uz) - e.from![1]) < 0.3;
          }
          if (level) {
            walk([rx, e.from![1], rz]);
            from = [rx, e.from![1], rz];
          }
        }
        walk(e.from!);
      }
      for (const l of e.legs) {
        steps.push({ to: end(l), leg: l, edge: e });
      }
      from = e.end!;
      wets = [!!nav.polys[e.to].wet];
      seq = [e.to];
    } else {
      // Left and right as the body goes from the middle of one rectangle to the next.
      const [p, q] = [nav.polys[polyAt].q, nav.polys[e.to].q];
      const [dx, dz] = [(q[0] + q[2] - p[0] - p[2]) / 2, (q[1] + q[3] - p[1] - p[3]) / 2];
      // A drop's point is past the edge, on the lower floor: a body there is off the edge.
      const c = (v: number, n: number) =>
        e.pass === PASS.DROP ? Math.min(Math.max(v, q[n] + OVER), q[n + 2] - OVER) : v;
      const [ax, az, bx, bz] = [...e.a!, ...e.b!].map((v, n) => c(v, n % 2));
      // Each end drawn in, so the line pulled through keeps off the edge of a roof at a run.
      const len = flat(ax, az, bx, bz);
      const k = Math.min(EDGE, len * 0.4) / (len || 1);
      const ea = [ax + (bx - ax) * k, az + (bz - az) * k];
      const eb = [bx - (bx - ax) * k, bz - (bz - az) * k];
      const right = dx * (eb[1] - ea[1]) - dz * (eb[0] - ea[0]) < 0;
      ports.push(right ? [ea, eb] : [eb, ea]);
      heights.push(heightAt(w, nav.polys[e.to], (ax + bx) / 2, (az + bz) / 2));
      wets.push(!!nav.polys[e.to].wet);
      seq.push(e.to);
    }
    polyAt = e.to;
  }
  walk(target);
  return steps;
};
