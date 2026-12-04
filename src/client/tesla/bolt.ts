// The Tesla gun's bolt, from the muzzle to the first enemy or wall: a new shape each frame.
import { KINK, ZAP, ZAP_FAR, ZAP_GRIP } from '../beams/constants';
import { sub } from '../beams/geometry';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { strand } from './strand';

/** Appends the bolt from `a` to `b`, that holds its target `grip` strongly (0 to 1), with a fork. */
export const bolt = (out: Out, a: Vec3, b: Vec3, grip: number, eye: Vec3, rnd: () => number) => {
  // A bolt that has held its target a while is up to ZAP_GRIP times as thick, its halo brighter.
  const wide = 1 + (ZAP_GRIP - 1) * grip;
  const glow = ZAP.map(([w, rgb]) => [w * wide, rgb.map(c => c * (1 + 0.2 * grip))] as const);
  // Kinks every KINK metres or so, thrown across by a tenth of that, the ends held; a branch
  // leaves a kink and forks off for three more.
  const d = sub(b, a);
  const l = Math.hypot(...d);
  // The own bolt goes straight away from the eye: as thick, thrown about and kinked all along, its
  // far end would pile up on whom it holds and hide him.
  const own = Math.hypot(...sub(eye, a)) < 2;
  const n = Math.min(Math.max(Math.ceil(l / KINK), 4), own ? 14 : 40);
  const along = (i: number) => (own ? (i / n) ** 1.6 : i / n);
  const slim = (t: number) => (own ? 1 / (1 + (t * l) / ZAP_FAR) : 1);
  const off = (p: Vec3, k: number): Vec3 =>
    p.map(v => v + rnd() * k * Math.min(l, 4) * 0.04) as Vec3;
  const line = [a];
  for (let i = 1; i < n; i++) {
    const t = along(i);
    line.push(off(a.map((v, j) => v + d[j] * t) as Vec3, slim(t)));
  }
  line.push(b);
  const from = Math.floor((0.3 + 0.4 * Math.abs(rnd())) * n);
  const thin = slim(along(from));
  const fork = [line[from]];
  for (let i = 1; i <= 3; i++) {
    fork.push(off(fork[i - 1].map((v, j) => v + (d[j] * 0.8) / n) as Vec3, 1.5 * thin));
  }
  // Thinner near the eye, so that the own bolt does not fill the view.
  strand(out, line, glow, i => Math.max(slim(along(i)), 0.3), eye, 0.35);
  strand(out, fork, glow, () => 0.5 * thin, eye, 0.35);
};
