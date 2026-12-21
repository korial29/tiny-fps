import { plainly } from '../../../test/plain';
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { posed } from '../pose/report/clearance';
import { JOINT as J } from '../rig';
import { beast } from '../skin/pose';
import { animate } from '../soldier/animate';
import { stance } from '../soldier/stance';
import { hug } from './hug';
import { partsOf } from './parts';
import { STRIDE } from '../mesh';
import { PELVIS_CREASES } from '../skin/data/pose';
import { LEG_X } from '../skin/xeno';

/** The trunk's skin at the man's rest height `h`, `a` radians round from the front (+x at +a). */
const skin = (h: number, a: number): Vec3 => hug([Math.sin(a), h, -Math.cos(a)], 0, 0);
/** How far ahead (-z) the skin is there. */
const ahead = (h: number, a: number) => -skin(h, a)[2];
/** Its distance off the ring's middle, round in the horizontal plane. */
const radius = (h: number, a: number) => {
  const cx = (skin(h, Math.PI / 2)[0] + skin(h, -Math.PI / 2)[0]) / 2;
  const cz = (skin(h, 0)[2] + skin(h, Math.PI)[2]) / 2;
  const p = skin(h, a);
  return Math.hypot(p[0] - cx, p[2] - cz);
};

/** The thigh's outer side off the body's middle at the man's rest height `h` (LEG_X's rings). */
const legOut = (h: number) => {
  const r = LEG_X.rings;
  const i = Math.max(
    r.findIndex((q, k) => k > 0 && q[0] <= h),
    1,
  );
  const [p, n] = [r[i - 1], r[i]];
  const u = (p[0] - h) / (p[0] - n[0]);
  const [cx, hw] = [1, 3].map(k => p[k] + (n[k] - p[k]) * u);
  return cx + hw * (LEG_X.bulge?.(h, Math.PI / 2) ?? 1);
};
/** The trunk's side off the middle there. */
const side = (h: number) => skin(h, Math.PI / 2)[0];
const HS = Array.from({ length: 33 }, (_, k) => 0.92 + k * 0.005);

/** The standing xenomorph's thighs' width from the front over 0.86 to 0.96 m (the hip line). */
const hipLine = () => {
  const state = {
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...STILL,
  } as PlayerState;
  const book = new Map();
  plainly(book, [state], new Map([[1, { role: ROLE.XENO }]]));
  for (let k = 0; k < 60; k++) {
    animate(
      book,
      [state],
      1 / 60,
      undefined,
      undefined,
      undefined,
      undefined,
      new Map([[1, { role: ROLE.XENO }]]),
    );
  }
  const pose = stance(book.get(1)).s;
  const s = beast(3);
  const v = posed(s, pose);
  const cx = pose.pos[J.PELVIS][0];
  let w = 0;
  for (let i = 0; i < s.w.length; i++) {
    const j = s.j[i * 2 + (s.w[i] < 0.5 ? 0 : 1)];
    const y = v[i * 6 + 1];
    if ((j == J.THIGH_L || j == J.THIGH_R) && y > 0.86 && y < 0.96) {
      w = Math.max(w, 2 * Math.abs(v[i * 6] - cx));
    }
  }
  return w;
};

// 2026-12-12, the user: the pelvis' front one even skin after the human body, "more hollow in
// the middle, hips that stand out", not wider thighs. On the trunk's skin at the man's rest
// heights: the hip bone's point (ASIS) at 1.0 m, 0.82 radians round each side.
describe('the xenomorph’s pelvis', () => {
  it('sinks the lower belly behind the hip bones’ points, which stand out of the skin beside them', () => {
    const asis = ahead(0.975, 0.82);
    // How far the midline lies behind the line joining the two points, at its deepest under
    // them: 1.5 cm ahead of it before (-0.015), 2.1 cm behind now.
    const recess = Math.max(...[0.94, 0.96, 0.98, 1.0].map(h => asis - ahead(h, 0)));
    expect(recess).toBeGreaterThan(0.015);
    // The point's radius over its neighbours' 0.37 radians either side: 2 mm under before; lower
    // and smaller since the hips' ledge went (2026-12-12), still standing out.
    const proud = radius(0.975, 0.82) - (radius(0.975, 0.45) + radius(0.975, 1.2)) / 2;
    expect(proud).toBeGreaterThan(0.008);
  });

  // 2026-12-12, the user: the thigh carried up toward the hip, less hollow between them. The
  // groin's V (PELVIS_CREASES' first) comes out at 1.02 m (1.0 before), and the trunk's skin there,
  // halfway down it (0.96 m, 0.7 radians round), sinks under its neighbours 0.2 radians either side
  // by about 6 mm (11 mm before).
  it('carries the thigh up toward the hip along a shallow crease', () => {
    expect(PELVIS_CREASES[0][0]).toBeGreaterThanOrEqual(1.02);
    const crease = (radius(0.96, 0.5) + radius(0.96, 0.9)) / 2 - radius(0.96, 0.7);
    expect(crease).toBeLessThan(0.008);
    expect(crease).toBeGreaterThan(0);
  });

  // 2026-12-12, the user: erase the hips standing out at the top, the thighs' tops mark them. Seen
  // from the front at the man's rest heights: the trunk's side, over the thigh's top up to 1.05 m,
  // stands out of the straight line from where it meets the thigh to 1.06 m by at most 2 mm (1.2 cm before, 0.9 mm now); the thigh's top (its
  // widest, 0.95 to 0.97 m) stands out of the trunk's side at 1.02 m by over 2.5 cm (8 mm before, 3.1 cm now); and
  // the outline (the farther of the two) never widens going up through the join (by 2 mm at most).
  it('erases the hip’s ledge, the thigh’s top standing out under it', () => {
    // Over the trunk's side from where it takes the outline from the thigh to 1.06 m.
    const join = HS.find(h => side(h) >= legOut(h)) ?? 1;
    const line = (h: number) =>
      side(join) + ((side(1.06) - side(join)) * (h - join)) / (1.06 - join);
    const ledge = Math.max(...HS.filter(h => h >= join && h <= 1.05).map(h => side(h) - line(h)));
    expect(ledge).toBeLessThanOrEqual(0.002);
    const top = Math.max(legOut(0.95), legOut(0.96), legOut(0.97));
    expect(top - side(1.02)).toBeGreaterThan(0.025);
    const outline = HS.map(h => Math.max(side(h), legOut(h)));
    const rise = Math.max(...outline.slice(1).map((w, k) => w - outline[k]));
    expect(rise).toBeLessThanOrEqual(0.002);
  });

  it('keeps the thighs as wide at the hip line (0.388 m)', () => {
    expect(Math.abs(hipLine() - 0.388)).toBeLessThan(0.003);
  });

  // 2026-12-12, the user: no spikes at the thighs' sides, the thigh's block marks the hips. The
  // right thigh's rigid pieces, on its joint: none more than 9 cm out to its side (the spike
  // reached 11 cm).
  it('builds no spike out of the thigh’s outer side', () => {
    for (const lod of [1, 2, 3]) {
      const part = partsOf(lod).find(p => p.key == `xeno thigh ${lod} 1`);
      const o: number[] = [];
      part?.make(o, [0, 0, 0], [0, 0, 0, 1]);
      let out = 0;
      for (let i = 0; i < o.length; i += STRIDE) {
        out = Math.max(out, o[i]);
      }
      expect(out).toBeGreaterThan(0.03);
      expect(out).toBeLessThan(0.09);
    }
  });

  // 2026-12-12, the user: the plate over the lower belly wider at the top, shorter, its point no
  // longer jutting. On the pelvis joint: 7.5 cm half wide (5 before), 13 cm long (19.5 before),
  // its lower end no further out than z -0.077 (-0.082 before).
  it('lays a broad, short plate over the lower belly', () => {
    const o: number[] = [];
    partsOf(3)
      .find(p => p.key == 'xeno hips 3')
      ?.make(o, [0, 0, 0], [0, 0, 0, 1]);
    let [wide, low, top, out] = [0, 0, -1, 0];
    for (let i = 0; i < o.length; i += STRIDE) {
      const [x, y, z] = [o[i], o[i + 1], o[i + 2]];
      [wide, low, top] = [Math.max(wide, Math.abs(x)), Math.min(low, y), Math.max(top, y)];
      if (y < -0.07) {
        out = Math.min(out, z);
      }
    }
    expect(wide).toBeGreaterThan(0.07);
    expect(wide).toBeLessThan(0.085);
    expect(top - low).toBeLessThan(0.145);
    expect(out).toBeGreaterThan(-0.077);
  });
});
