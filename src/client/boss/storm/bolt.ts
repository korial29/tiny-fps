// A bolt of the storm as it falls: a jagged line from high over the hall down to its mark, with its
// forks, for BOLT.life; a ring and a disc of light on the floor meanwhile; then its sparks, and a
// scorch that cools and goes. One shape a bolt, thinning: nothing blinks. The ribbons are the Tesla
// gun's (tesla/strand.ts).
import { BOLT_R } from '../../../shared/boss/acts';
import { hash } from '../../../shared/maths/hash';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { strand } from '../../tesla/strand';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { BOLT, FLASH, SCORCH, SIDES, SPARKS } from './data';
import type { Fall } from './track';
import { POINT, band, circle, fan, point } from './write';

const ROUND = circle(SIDES);
const STAR = circle(SCORCH.points);

/** The longest a fall is drawn. */
const LIFE = Math.max(BOLT.life, SPARKS.life, SCORCH.life);

/** The bolt's line then its forks', from its top; the same for the same fall. */
export const linesOf = ({ x, y, z, n, ox, oz }: Fall): Vec3[][] => {
  const rnd = (i: number, s: number) => hash(i, n, s) * 2 - 1;
  const [tx, tz] = [(ox - x) * BOLT.lean, (oz - z) * BOLT.lean];
  const main = Array.from({ length: BOLT.n + 1 }, (_, i): Vec3 => {
    const up = 1 - i / BOLT.n;
    // Its foot is exactly on the mark; it kinks the more the higher.
    const jag = i === BOLT.n ? 0 : BOLT.jag * (0.4 + 0.6 * up);
    return [
      x + tx * up + rnd(i, 51) * jag,
      y + 0.05 + BOLT.high * up,
      z + tz * up + rnd(i, 52) * jag,
    ];
  });
  const forks = Array.from({ length: BOLT.forks }, (_, j) => {
    const from = main[Math.floor(BOLT.n * (0.6 + (0.3 * (j + hash(j, n, 53))) / BOLT.forks))];
    const way = 2 * Math.PI * hash(j, n, 54);
    const line: Vec3[] = [from];
    for (let i = 1; i <= BOLT.twigs; i++) {
      const [px, py, pz] = line[i - 1];
      const k = j * 10 + i;
      line.push([
        px + (Math.cos(way) + 0.6 * rnd(k, 55)) * BOLT.reach * 0.7,
        py - BOLT.reach * (0.7 + 0.3 * rnd(k, 56)),
        pz + (Math.sin(way) + 0.6 * rnd(k, 57)) * BOLT.reach * 0.7,
      ]);
    }
    return line;
  });
  return [main, ...forks];
};

/** Appends what is left on the floor under the fall `f`, `age` s old: its scorch, cooling, then its flash over it. */
const floor = (out: Out, { x, y, z, n }: Fall, age: number): void => {
  const a = room(out, (SCORCH.points * 3 + SIDES * 9) * POINT);
  let w = out.length;
  const shrink = Math.min(1, (SCORCH.life - age) / SCORCH.gone);
  const warm = Math.max(0, 1 - age / SCORCH.cool) ** 2;
  const at = y + 0.02 + 0.0005 * (n % 8);
  const [r0, r1] = SCORCH.r;
  for (let i = 0; i < SCORCH.points; i++) {
    const [p, q] = [
      (r0 + (r1 - r0) * hash(i, n, 58)) * shrink,
      (r0 + (r1 - r0) * hash((i + 1) % SCORCH.points, n, 58)) * shrink,
    ];
    w = point(a, w, x, at, z, SCORCH.hot, warm);
    w = point(a, w, x + STAR[2 * i] * p, at, z + STAR[2 * i + 1] * p, SCORCH.cold);
    w = point(a, w, x + STAR[2 * i + 2] * q, at, z + STAR[2 * i + 3] * q, SCORCH.cold);
  }
  if (age < BOLT.life) {
    const k = age / BOLT.life;
    const r = BOLT_R + FLASH.out * Math.sqrt(k);
    const thin = FLASH.wide * (1 - k);
    w = band(a, w, ROUND, x, y + 0.11, z, r - thin, r, FLASH.ring, FLASH.ring);
    w = fan(a, w, ROUND, x, y + 0.12, z, FLASH.core * (1 - k) ** 1.5, FLASH.rgb);
  }
  out.length = w;
};

/** Appends the sparks of the fall `f`, `age` s old: each where its throw has it, a square to the eye. */
const sparks = (out: Out, { x, y, z, n }: Fall, age: number, eye: Vec3): void => {
  const a = room(out, SPARKS.n * 6 * POINT);
  let w = out.length;
  const [dx, dz] = [x - eye[0], z - eye[2]];
  const d = Math.hypot(dx, dz) || 1;
  const s = Math.max(SPARKS.size, FLOOR.k * d) * (1 - age / SPARKS.life);
  const [sx, sz] = [(-dz / d) * s, (dx / d) * s];
  for (let i = 0; i < SPARKS.n; i++) {
    const way = ((i + hash(i, n, 59)) * 2 * Math.PI) / SPARKS.n;
    const out0 = SPARKS.out * (0.4 + 0.6 * hash(i, n, 60)) * age;
    const [px, pz] = [x + Math.cos(way) * out0, z + Math.sin(way) * out0];
    const up = SPARKS.up * (0.4 + 0.6 * hash(i, n, 61)) * age - (SPARKS.fall / 2) * age * age;
    const py = y + 0.1 + Math.max(up, 0);
    w = point(a, w, px - sx, py - s, pz - sz, SPARKS.rgb);
    w = point(a, w, px + sx, py - s, pz + sz, SPARKS.rgb);
    w = point(a, w, px + sx, py + s, pz + sz, SPARKS.rgb);
    w = point(a, w, px - sx, py - s, pz - sz, SPARKS.rgb);
    w = point(a, w, px + sx, py + s, pz + sz, SPARKS.rgb);
    w = point(a, w, px - sx, py + s, pz - sz, SPARKS.rgb);
  }
  out.length = w;
};

/** Each fall's lines, made as it is first drawn and dropped with its bolt. */
const lines = new WeakMap<Fall, Vec3[][]>();

/** Appends the fall `f` at `now` (s), seen from `eye`: nothing once it is over. */
export const drawFall = (out: Out, f: Fall, eye: Vec3, now: number): void => {
  const age = now - f.at;
  if (age < 0 || age >= LIFE) {
    return;
  }
  floor(out, f, age);
  if (age < SPARKS.life) {
    sparks(out, f, age, eye);
  }
  if (age >= BOLT.life) {
    return;
  }
  const own = lines.get(f) ?? linesOf(f);
  lines.set(f, own);
  const thin = Math.sqrt(1 - age / BOLT.life);
  own.forEach((line, j) =>
    strand(
      out,
      line,
      BOLT.layers,
      i => (j ? 0.55 - (0.35 * i) / BOLT.twigs : 0.7 + (0.3 * i) / BOLT.n) * thin,
      eye,
      0.5,
    ),
  );
};
