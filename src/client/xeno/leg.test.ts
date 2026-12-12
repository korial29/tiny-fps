import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, turn } from '../rig';
import { animate } from '../soldier/animate';
import { stance } from '../soldier/stance';
import { FLOOR, FLOOR_TILT, FOOT_CORNERS, SHANK_LEN, TOES_X, TOE_JOINTS } from './data/foot';
import { FOOT_TIP } from './data/limbs';
import { nailLine, soleRings, toeLine, toes } from './foot';
import { shankBow } from './shank';
import { beast } from '../skin/pose';
import { posed } from '../pose/report/clearance';

describe('the xenomorph’s standing lower leg and foot', () => {
  it('bows the upright lower leg back as a C: its middle behind the line from its top to its bottom', () => {
    // -z runs down the foot joint; none at the ankle, none past the segment's length.
    expect(shankBow(0)).toBeCloseTo(0, 9);
    expect(shankBow(-1)).toBeCloseTo(0, 9);
    expect(shankBow(-SHANK_LEN / 2)).toBeLessThan(-0.02);
    expect(shankBow(-SHANK_LEN * 0.3)).toBeLessThan(0);
    expect(shankBow(-SHANK_LEN * 0.75)).toBeLessThan(0);
  });

  it('puts the tips of its claws on the floor, hooked at most 3 cm into it', () => {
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
    const s = stance(book.get(1)).s;
    for (const [foot, toe] of [
      [J.FOOT_L, J.TOE_L],
      [J.FOOT_R, J.TOE_R],
    ]) {
      const base = s.pos[foot].map((v, i) => v + turn(s.rot[foot], FOOT_TIP)[i]);
      const v: number[] = [];
      toes(v, [0, 0, 0], [0, 0, 0, 1], 1, foot == J.FOOT_L ? -1 : 1);
      let low = Infinity;
      for (let i = 0; i < v.length; i += 10) {
        const p = turn(s.rot[toe], [v[i], v[i + 1], v[i + 2]]);
        low = Math.min(low, base[1] + p[1]);
      }
      // The forefoot rests on the floor, its toes and nails never through it (the real feet,
      // 2026-12-09; the claws hooked into it before).
      expect(low).toBeLessThan(0.01);
      expect(low).toBeGreaterThan(-0.005);
    }
  });

  it('parts its five toes, at least 3 mm apart at mid-length, and nails them past their tips', () => {
    // The user, 2026-12-11: the toes read as a mitten, the nails not at all.
    const mid = TOE_JOINTS.findIndex(([k]) => k >= 0.5);
    for (const s of [-1, 1]) {
      const lines = TOES_X.map(t => toeLine(t, s));
      for (let i = 0; i + 1 < lines.length; i++) {
        const [[a], [b]] = [lines[i][0].slice(mid), lines[i + 1][0].slice(mid)];
        const apart = Math.hypot(a[0] - b[0], a[2] - b[2]);
        expect(apart - lines[i][1][mid] - lines[i + 1][1][mid]).toBeGreaterThan(0.003);
      }
      TOES_X.forEach((t, i) => {
        const [p] = lines[i];
        const tip = p[p.length - 1];
        const nail = nailLine(t, s);
        // Rooted on the toe behind its tip, pointing a radius or more past it but no comb
        // sticking out ahead (2026-12-09, at 1.9 radii), hooked down to near the floor.
        expect(nail(0)[2]).toBeGreaterThan(tip[2]);
        expect(tip[2] - nail(1)[2]).toBeGreaterThan(t[3] * 1.5);
        expect(tip[2] - nail(1)[2]).toBeLessThan(t[3] * 1.8);
        expect(nail(1)[1]).toBeLessThan(nail(0)[1] - t[3]);
        expect(nail(1)[1]).toBeLessThan(-FLOOR - FLOOR_TILT * nail(1)[2] + 0.004);
      });
    }
  });

  it('lifts the inner arch of its one-skin foot off the floor between a heel and a ball on it', () => {
    // The user, 2026-12-12: a foot built as a man's, not blocks stuck together.
    const over = (p: number[]) => p[1] - (-FLOOR - FLOOR_TILT * p[2]);
    const inner = FOOT_CORNERS.findIndex(([side, , up]) => side > 0 && up == 0);
    const outer = FOOT_CORNERS.findIndex(([side, , up]) => side < 0 && up == 0);
    for (const s of [-1, 1]) {
      const rings = soleRings(s).slice(1, -1);
      const arch = rings.map(r => over(r[inner]));
      const top = Math.max(...arch);
      const at = arch.indexOf(top);
      expect(top).toBeGreaterThan(0.015);
      expect(top).toBeLessThan(0.022);
      // The heel behind it and the ball ahead of it rest on the floor.
      expect(Math.min(...arch.slice(0, at))).toBeLessThan(0.005);
      expect(Math.min(...arch.slice(at))).toBeLessThan(0.003);
      // The outer edge stays near the floor under the arch, the big toe's side toward the other foot.
      expect(over(rings[at][outer])).toBeLessThan(0.005);
      expect(Math.sign(rings[at][inner][0])).toBe(-s);
      // Every sole corner on or over the floor.
      for (const r of rings) {
        for (const p of r) {
          expect(over(p)).toBeGreaterThan(-0.0005);
        }
      }
    }
  });
});

/** The standing xenomorph's solved skeleton, after a second of idle. */
const standing = () => {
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
  return stance(book.get(1)).s;
};

/**
 * The standing skin's half width from the front by height: per band of `step` metres, the
 * farthest vertex off the middle (x) among those hanging most on `joints`.
 */
const profile = (lod: number, joints: number[], step = 0.02) => {
  const s = beast(lod);
  const pose = standing();
  const v = posed(s, pose);
  const cx = pose.pos[J.PELVIS][0];
  const out = new Map<number, number>();
  for (let i = 0; i < s.w.length; i++) {
    const j = s.j[i * 2 + (s.w[i] < 0.5 ? 0 : 1)];
    if (!joints.includes(j)) {
      continue;
    }
    const b = Math.round(v[i * 6 + 1] / step);
    out.set(b, Math.max(out.get(b) ?? 0, Math.abs(v[i * 6] - cx)));
  }
  return [...out].sort((a, b) => b[0] - a[0]).map(([b, w]) => [b * step, w]);
};

// 2026-12-12, the user: the thighs one block jutting out at the sides into marked hips, after a
// reference sculpt. From the front, standing: the hip line (the thighs' tops, 0.88 to 0.96 m) at
// least 0.41 m across (0.388 before, 0.421 now), 1.45 times the waist (1.06 to 1.12 m: 1.38
// before, 1.49 now) and 12 % wider than mid-thigh (0.70 m: 6 % before, 15 % now).
describe('the xenomorph’s hips', () => {
  it('flares the thighs’ tops out past the waist, wider than the thigh below', () => {
    const band = (p: number[][], lo: number, hi: number) =>
      p.filter(([y]) => y >= lo - 1e-9 && y <= hi + 1e-9).map(([, w]) => 2 * w);
    const legs = profile(3, [J.THIGH_L, J.THIGH_R]);
    const hip = Math.max(...band(legs, 0.88, 0.96));
    const waist = Math.min(...band(profile(3, [J.PELVIS, J.SPINE]), 1.06, 1.12));
    const mid = Math.max(...band(legs, 0.7, 0.7));
    expect(hip).toBeGreaterThan(0.41);
    expect(hip / waist).toBeGreaterThan(1.45);
    expect(hip / mid).toBeGreaterThan(1.12);
  });
});
