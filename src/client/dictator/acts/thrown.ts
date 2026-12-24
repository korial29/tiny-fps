// Thrown down by an execution's last blow, before he rises (rise.ts).
import { mirrored, mixed, plus } from './body';
import type { Body } from './body';
import { FLOORED, PUSHED, RISE, SPENT } from './data';
import { bump, drift, eased, falling, knock } from './life';

/** Thrown down to his left by the katana, which comes down on that shoulder; to his right by the fist. */
export const cast = (b: Body, t: number, blade: boolean, fist: boolean): Body =>
  fist ? mirrored(thrown(mirrored(b), t, false)) : thrown(b, t, blade);

/** Thrown down by the last blow: his side slams on the floor, bounces, his hands push him off it. */
const thrown = (b: Body, t: number, blade: boolean): Body => {
  const [slam, lie, up] = RISE.floored;
  const fall = falling(t, [0, slam], 1.6);
  const off = (late: number) => 1 - eased(t, [lie, up], late);
  const on = (late: number, late2 = late) => falling(t, [late, slam + late], 1.5) * off(late2);
  const hit = knock(t, slam, 0.4, 3.1);
  const lay = plus(blade ? { ...FLOORED, drag: [1, SPENT.drag[1]] } : FLOORED, {
    hips: [0, RISE.bounce * Math.max(0, bump(t, slam, slam + 0.2)), 0],
    spine: [0.12 * hit, 0.05 * hit, -0.1 * hit],
    chest: [0.12 * knock(t, slam + 0.02, 0.4), 0, -0.16 * bump(t, slam, slam + 0.2)],
    neck: [0, 0.1 * hit, -0.2 * bump(t, slam + 0.02, slam + 0.2)],
    head: [0.1 * drift(t, 95, 2), 0.1 * drift(t, 96, 2), -0.25 * bump(t, slam + 0.03, slam + 0.24)],
  });
  const w = fall * off(0);
  // His hips go round his left knee, not straight to the floor.
  const [px, py] = RISE.pivot;
  const polar = (h: number[]) => [
    Math.hypot(h[0] - px, h[1] - py),
    Math.atan2(px - h[0], h[1] - py),
  ];
  const [[r0, a0], [r1, a1]] = [polar(b.hips), polar(lay.hips)];
  const [r, a] = [r0 + (r1 - r0) * w, a0 + (a1 - a0) * w];
  const round = [px - r * Math.sin(a), py + r * Math.cos(a), b.hips[2] * (1 - w) + lay.hips[2] * w];
  // The right knee over the left one as they turn, not into it.
  const rolled = Math.sin(Math.PI * Math.min(1, w));
  lay.legL = plus(lay, {
    legL: [0, 0, 0, 0, 0, 0, 0.12 * hit, 0, 0, 0.35 * hit + 0.3 * bump(t, slam + 0.1, lie + 0.2)],
  }).legL;
  lay.legR = lay.legR.map((v, i) => v + rolled * (i === 3 ? 0.06 : i === 4 ? 0.05 : 0));
  // His feet kick up off the floor with the shock, the top one higher and later.
  const kick = (late: number) => bump(t, slam + late - 0.05, slam + late + 0.22);
  lay.legL[1] += 0.05 * kick(0);
  lay.legL[6] += 0.4 * kick(0.03) - 0.25 * bump(t, lie, lie + 0.25);
  lay.legL[9] += 0.3 * kick(0.08);
  lay.legR[1] += 0.1 * kick(0.04);
  lay.legR[4] += 0.05 * kick(0.02);
  lay.legR[3] += 0.03 * kick(0.02);
  lay.legR[6] += 0.2 * kick(0.09);
  // His hands: on the floor as he fell, drawn in under his shoulders to push, then off it.
  const push = eased(t, [lie - 0.02, up - 0.2]);
  const arms = mixed(lay, PUSHED, push);
  // As he goes over, his knees no longer hold his pelvis level.
  const from = { ...b, legL: b.legL.slice(), legR: b.legR.slice() };
  for (const leg of [from.legL, from.legR]) {
    leg[7] *= Math.max(0, 1 - 5 * w);
  }
  return mixed(from, { ...lay, hips: round, armL: arms.armL, armR: arms.armR }, w, {
    hips: 1,
    // Rolled over with the thigh, or the knee would bend sideways.
    pelvis: w ** 0.75,
    spine: on(0.01, 0.04),
    chest: on(0.02, 0.08),
    neck: on(0.03, 0),
    head: on(0.05, -0.05),
    clavL: on(0, 0.05),
    clavR: on(0, 0.05),
    armL: falling(t, [0, slam], 1.5) * (1 - eased(t, [up - 0.12, up + 0.16])),
    armR: falling(t, [0, slam + 0.02], 1.5) * (1 - eased(t, [up - 0.06, up + 0.24])),
    drag: blade ? on(0) : 0,
  });
};
