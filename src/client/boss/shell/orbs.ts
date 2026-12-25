// His balls of energy: each a bright core in its colour out to the radius that hurts, a dark rim, a
// short trail along the way it came, and under it a pool of its light on the floor, by which its place
// is judged. The low wave's are of another colour, joined by a crest of light: jump it. Where they
// are is shared/boss/orbs.ts's alone, which walls stopped them flights.ts's.
import { ORB_R } from '../../../shared/boss/acts';
import { stopped } from '../../../shared/boss/flights';
import type { Flight } from '../../../shared/boss/flights';
import { BURST, orbsOf } from '../../../shared/boss/orbs';
import type { Orb } from '../../../shared/boss/orbs';
import { floorAt } from '../../../shared/physics/collision';
import type { World } from '../../../shared/world';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { circle, fan, point } from '../storm/write';
import { BALL, CREST, CYAN, LIME } from './data';
import { since } from './track';
import type { Track } from './track';

const [ROUND, NEAR, FEW] = [circle(BALL.round), circle(BALL.n), circle(BALL.few)];

/** The most vertices of a ball: its core, two bands, its trail, its pool and that one's rim; and its share of the crest. */
export const BALL_POINTS = BALL.round * (3 + 6 + 6) + 6 + BALL.few * 9;
const CREST_POINTS = 6;

/** The balls of the burst being drawn, now and a moment ago, by kind: written over burst after burst. */
const scratch = [0, 1, 2, 3].map((): [Orb[], Orb[]] => [[], []]);

/** Within that of the arena's middle, metres, its floor is all at one height; and how far over it a ball's floor is looked for. */
const FLAT = 12;
/** How far behind its ball a trail is drawn, metres. */
const BEHIND = 0.12;

type Look = typeof CYAN | typeof LIME;

/** Writes the disc of a ball turned to the eye: (rx, rz) the eye's right, (ux, uy, uz) its up, `r` the radius that hurts at its size. */
const disc = (
  a: Floats,
  w: number,
  c: Float64Array,
  { x, y, z }: Orb,
  rx: number,
  rz: number,
  ux: number,
  uy: number,
  uz: number,
  r: number,
  spin: number,
  look: Look,
): number => {
  const n = c.length / 2 - 1;
  // The classic bloom spreads what the pixel mode keeps flat (FLOOR is 0 there).
  const lit = FLOOR.k ? 1 : BALL.soft;
  let pc = c[0];
  let ps = c[1];
  let pw = 1 + BALL.wave * Math.sin(spin);
  for (let i = 1; i <= n; i++) {
    const qc = c[2 * i];
    const qs = c[2 * i + 1];
    // Three lobes that turn: energy, not a painted ball.
    const qw = 1 + BALL.wave * Math.sin((6 * Math.PI * i) / n + spin);
    const ax = pc * rx + ps * ux;
    const ay = ps * uy;
    const az = pc * rz + ps * uz;
    const bx = qc * rx + qs * ux;
    const by = qs * uy;
    const bz = qc * rz + qs * uz;
    const k = r * BALL.core;
    w = point(a, w, x, y, z, look.core, lit);
    w = point(a, w, x + ax * k * pw, y + ay * k * pw, z + az * k * pw, look.core, lit);
    w = point(a, w, x + bx * k * qw, y + by * k * qw, z + bz * k * qw, look.core, lit);
    w = point(a, w, x + ax * k * pw, y + ay * k * pw, z + az * k * pw, look.mid, lit);
    w = point(a, w, x + ax * r, y + ay * r, z + az * r, look.edge, lit);
    w = point(a, w, x + bx * r, y + by * r, z + bz * r, look.edge, lit);
    w = point(a, w, x + ax * k * pw, y + ay * k * pw, z + az * k * pw, look.mid, lit);
    w = point(a, w, x + bx * r, y + by * r, z + bz * r, look.edge, lit);
    w = point(a, w, x + bx * k * qw, y + by * k * qw, z + bz * k * qw, look.mid, lit);
    if (n > BALL.few) {
      const m = r * BALL.rim;
      w = point(a, w, x + ax * r, y + ay * r, z + az * r, look.rim);
      w = point(a, w, x + ax * m, y + ay * m, z + az * m, look.rim);
      w = point(a, w, x + bx * m, y + by * m, z + bz * m, look.rim);
      w = point(a, w, x + ax * r, y + ay * r, z + az * r, look.rim);
      w = point(a, w, x + bx * m, y + by * m, z + bz * m, look.rim);
      w = point(a, w, x + bx * r, y + by * r, z + bz * r, look.rim);
    }
    pc = qc;
    ps = qs;
    pw = qw;
  }
  return w;
};

/** Appends the balls of `f` at the age `t` (ticks), `left` of their size when the host took them back. */
const drawBurst = (
  out: Out,
  world: World,
  arena: readonly [number, number, number],
  f: Flight,
  t: number,
  left: number,
  eye: Vec3,
): void => {
  const { kind } = f.burst;
  const [now, was] = scratch[kind];
  orbsOf(f.burst, t, arena, now);
  orbsOf(f.burst, Math.max(0, t - BALL.trail), arena, was);
  const low = kind === BURST.WAVE;
  const look = low ? LIME : CYAN;
  const a = room(out, now.length * (BALL_POINTS + CREST_POINTS) * 10);
  let w = out.length;
  for (let i = 0; i < now.length; i++) {
    const o = now[i];
    if (o.s <= 0) {
      continue;
    }
    const size = o.s * left;
    if (stopped(f, i, t)) {
      // Against the wall it bursts: a flat ring of light swelling and thinning there.
      const age = t - f.ends[i];
      if (age < BALL.pop) {
        const b = was[i];
        const back = Math.min(1, age / BALL.trail);
        const px = o.x + (b.x - o.x) * back;
        const py = o.y + (b.y - o.y) * back;
        const pz = o.z + (b.z - o.z) * back;
        w = pop(a, w, px, py, pz, eye, age / BALL.pop, look);
      }
      continue;
    }
    const dx = o.x - eye[0];
    const dy = o.y - eye[1];
    const dz = o.z - eye[2];
    const flat = Math.sqrt(dx * dx + dz * dz) || 1;
    const d = Math.sqrt(flat * flat + dy * dy) || 1;
    const rx = -dz / flat;
    const rz = dx / flat;
    // The eye's up at the ball: across its right and its look.
    const ux = (-dy / d) * (dx / flat);
    const uz = (-dy / d) * (dz / flat);
    const uy = flat / d;
    const r = ORB_R * size;
    const near = d < BALL.far;
    w = disc(
      a,
      w,
      d < BALL.at ? ROUND : near ? NEAR : FEW,
      o,
      rx,
      rz,
      ux,
      uy,
      uz,
      r,
      t * 0.21 + i * 1.7,
      look,
    );
    // Its trail: from its two flanks to where it was, just behind it.
    const b = was[i];
    const tx = b.x - o.x;
    const ty = b.y - o.y;
    const tz = b.z - o.z;
    if (b.s > 0 && tx * tx + tz * tz > 0.01) {
      // Its flanks are across its way as the eye sees it.
      const sx = ty * dz - tz * dy;
      const sy = tz * dx - tx * dz;
      const sz = tx * dy - ty * dx;
      const k = (r * 0.8) / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
      // Seen behind its ball even as it leaves the eye: each end put back along its own line of sight.
      const e = BEHIND / d;
      const [ox, oy, oz] = [o.x + dx * e, o.y + dy * e, o.z + dz * e];
      const [vx, vy, vz] = [b.x - eye[0], b.y - eye[1], b.z - eye[2]];
      const g = Math.max(1, (d + BEHIND) / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1));
      w = point(a, w, ox - sx * k, oy - sy * k, oz - sz * k, look.tail);
      w = point(a, w, ox + sx * k, oy + sy * k, oz + sz * k, look.tail);
      w = point(a, w, eye[0] + vx * g, eye[1] + vy * g, eye[2] + vz * g, look.rim);
    }
    // The pool under it, on the floor it flies over: smaller and dimmer the higher it is.
    const mx = o.x - arena[0];
    const mz = o.z - arena[2];
    const floor =
      kind === BURST.FAN || mx * mx + mz * mz > FLAT * FLAT
        ? floorAt(world, o.x, o.z, o.y)
        : arena[1];
    const up = Math.min(1, Math.max(0, (o.y - floor - ORB_R) / 6));
    const p = r * BALL.pool * (1 - 0.45 * up);
    const at = floor + BALL.lift;
    w = fan(a, w, FEW, o.x, at, o.z, p * 1.25, look.under);
    w = fan(a, w, FEW, o.x, at + 0.012, o.z, p, look.pool, 1 - 0.5 * up);
    // The crest to the next ball round, while the two still make one wall.
    const q = now[(i + 1) % now.length];
    if (low && q.s >= 1 && o.s >= 1 && mx * mx + mz * mz < CREST.to * CREST.to) {
      if (!stopped(f, (i + 1) % now.length, t)) {
        const h = CREST.h * left;
        const y0 = arena[1] + BALL.lift;
        w = point(a, w, o.x, y0, o.z, look.tail);
        w = point(a, w, q.x, y0, q.z, look.tail);
        w = point(a, w, q.x, y0 + h, q.z, look.mid);
        w = point(a, w, o.x, y0, o.z, look.tail);
        w = point(a, w, q.x, y0 + h, q.z, look.mid);
        w = point(a, w, o.x, y0 + h, o.z, look.mid);
      }
    }
  }
  out.length = w;
};

/** A ball burst at (x, y, z), `k` of its time run: a ring to the eye. */
const pop = (
  a: Floats,
  w: number,
  x: number,
  y: number,
  z: number,
  eye: Vec3,
  k: number,
  look: Look,
): number => {
  const dx = x - eye[0];
  const dz = z - eye[2];
  const d = Math.sqrt(dx * dx + dz * dz) || 1;
  const rx = -dz / d;
  const rz = dx / d;
  const r1 = ORB_R * (0.9 + 0.9 * k);
  const r0 = r1 * Math.sqrt(k);
  for (let i = 0; i < BALL.few; i++) {
    const c0 = FEW[2 * i];
    const s0 = FEW[2 * i + 1];
    const c1 = FEW[2 * i + 2];
    const s1 = FEW[2 * i + 3];
    w = point(a, w, x + c0 * rx * r0, y + s0 * r0, z + c0 * rz * r0, look.mid);
    w = point(a, w, x + c0 * rx * r1, y + s0 * r1, z + c0 * rz * r1, look.edge);
    w = point(a, w, x + c1 * rx * r1, y + s1 * r1, z + c1 * rz * r1, look.edge);
    w = point(a, w, x + c0 * rx * r0, y + s0 * r0, z + c0 * rz * r0, look.mid);
    w = point(a, w, x + c1 * rx * r1, y + s1 * r1, z + c1 * rz * r1, look.edge);
    w = point(a, w, x + c1 * rx * r0, y + s1 * r0, z + c1 * rz * r0, look.mid);
  }
  return w;
};

/** Appends every ball in the hall. */
export const drawOrbs = (
  out: Out,
  T: Track,
  world: World,
  arena: readonly [number, number, number],
  eye: Vec3,
): void => {
  for (const { f, born, gone } of T.thrown) {
    if (!f || f.burst.kind === BURST.PUSH) {
      continue;
    }
    const left = gone < 0 ? 1 : Math.max(0, 1 - since(T.clock, gone) / BALL.pop);
    drawBurst(out, world, arena, f, Math.max(0, since(T.clock, born)), left, eye);
  }
};
