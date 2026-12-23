import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { RUN_SPEED } from '../../shared/constants/core';
import { STILL, spawn } from '../../shared/physics';
import { ROCKET_MAX } from '../../shared/rocket/constants';
import { build } from '../../shared/world';
import { EYE } from '../face/features';
import { LONG_HOLD } from '../gun/kinds';
import { axes, fore, grip } from '../gun/reload';
import { AXIS_AHEAD, BACK, ROCKET_FORE } from '../gun/rocket/constants';
import { DRUM_AT, SIGHT as OPTIC } from '../gun/rocket/data';
import { drumFull, launcher } from '../gun/rocket/launcher';
import { STRIDE, add, basis, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, turn } from '../rig';
import type { solve } from '../rig';
import { animate } from './animate';
import { ROCKET_SHOULDER } from './data/carry';
import { soldier } from './draw';
import { stance } from './stance';
import type { Runner } from './types';

const world = build(MAPS.highline);

/**
 * A runner with the rocket launcher, looking at `pitch` for `n` frames (a second), a volley
 * fired `fired` frames before the end when it is set.
 */
const runner = (pitch: number, over = {}, n = 60, fired = -1) => {
  const p = { ...STILL, ...spawn(1, world, 0, 0), yaw: 0, pitch, vx: 0, vz: 0, ammo: -1 };
  const book = new Map<number, Runner>();
  const me = { ...p, rocketed: true, rockets: ROCKET_MAX, ...over };
  for (let i = 0; i < n; i++) {
    animate(book, [{ ...me, shots: i >= n - fired && fired >= 0 ? 1 : 0 } as never], 1 / 60, world);
  }
  return book.get(1)!;
};
/** His solved pose. */
const held = (pitch: number, over = {}) => stance(runner(pitch, over)).s;

type Solved = ReturnType<typeof solve>;
/** A point of the launcher's own space (x right, y up, z back from the grip) in the world. */
const onGun = (s: Solved, m: Vec3): Vec3 => {
  const q = s.rot[J.HAND_R];
  const [g, ax] = [grip(s.pos[J.HAND_R], q, 5), axes(q, 5)];
  return [0, 1, 2].map(i => g[i] + ax[0][i] * m[0] + ax[1][i] * m[1] - ax[2][i] * m[2]) as Vec3;
};
/** The launcher's back end (the drum's axis there), and its sight's axis (data.ts SIGHT) at the collar. */
const [REAR, SIGHT]: Vec3[] = [
  [0, DRUM_AT[1], -AXIS_AHEAD - BACK],
  [OPTIC.at[0], DRUM_AT[1] + OPTIC.at[1], DRUM_AT[2]],
];
/** The right eye in the head's frame: features.ts EYE from the head joint at rest, on the face's front. */
const HEAD_Y = REST.slice(0, J.HEAD + 1).reduce((y, v) => y + v[1], 0);
const RIGHT_EYE: Vec3 = [EYE[0], EYE[1] - HEAD_Y, -0.08];
/** How far `p` is from the line through `o` along the unit `d`. */
const offLine = (p: Vec3, o: Vec3, d: Vec3) => {
  const v = sub(p, o);
  const t = dot(v, d);
  return Math.hypot(...v.map((x, i) => x - t * d[i]));
};

/**
 * The shoulder hold's numbers: how far the back end is behind the shoulder joint, how far the
 * launcher's underside (ROCKET_SHOULDER.rest) is from the top of the shoulder (ROCKET_SHOULDER.at)
 * and its axis from that top, and how far its sight is off the right eye's line.
 */
const measures = (s: Solved) => {
  const ax = axes(s.rot[J.HAND_R], 5);
  const sh = s.pos[J.ARM_R];
  const top = sh.map((v, i) => v + turn(s.rot[J.CHEST], [0, 0.06, 0])[i]) as Vec3;
  const eye = s.pos[J.HEAD].map((v, i) => v + turn(s.rot[J.HEAD], RIGHT_EYE)[i]) as Vec3;
  return {
    behind: -dot(sub(onGun(s, REAR), sh), ax[2]),
    rest: Math.hypot(
      ...sub(onGun(s, ROCKET_SHOULDER.rest), add(sh, turn(s.rot[J.CHEST], ROCKET_SHOULDER.at))),
    ),
    axis: offLine(top, onGun(s, [0, DRUM_AT[1], 0]), ax[2]),
    sight: offLine(eye, onGun(s, SIGHT), ax[2]),
  };
};

/** The launcher's model points by their place in its space, to tell its vertices from his. */
const key = (x: number, y: number, z: number) =>
  `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
const GUN = (() => {
  const keys = new Set<string>();
  for (const lod of [0, 1, 2]) {
    for (const [m, d] of [
      [launcher(lod), [0, 0, 0]],
      [drumFull(lod), DRUM_AT],
    ] as [number[], Vec3][]) {
      for (let i = 0; i < m.length; i += STRIDE) {
        keys.add(key(m[i] + d[0], m[i + 1] + d[1], m[i + 2] + d[2]));
      }
    }
  }
  return keys;
})();
/**
 * The launcher's bulk in its own space, a little larger than it: the body behind the collar a box,
 * the drum a cylinder on its axis, the sight a cylinder on its own (its bracket under it, away
 * from the head).
 */
const Z0 = DRUM_AT[2];
const BOX = { lo: [-0.104, 0.035, Z0], hi: [0.153, 0.232, Z0 - BACK + 0.012] };
const DRUM = { r: 0.105, z: [Z0 - 0.3, Z0] };
const OPTIC_R = 0.022;
const OPTIC_Z = [Z0 - OPTIC.rings[OPTIC.rings.length - 1][0], Z0 - OPTIC.rings[0][0]];
/** How far a point of the launcher's space is from its bulk, negative inside. */
const toGun = (p: Vec3) => {
  const out = [0, 1, 2].map(i => Math.max(BOX.lo[i] - p[i], p[i] - BOX.hi[i]));
  const box = Math.max(...out) < 0 ? Math.max(...out) : Math.hypot(...out.map(v => Math.max(v, 0)));
  const rad = Math.hypot(p[0] - DRUM_AT[0], p[1] - DRUM_AT[1]) - DRUM.r;
  const len = Math.max(DRUM.z[0] - p[2], p[2] - DRUM.z[1]);
  const drum =
    Math.max(rad, len) < 0 ? Math.max(rad, len) : Math.hypot(Math.max(rad, 0), Math.max(len, 0));
  const [ox, oy] = [p[0] - SIGHT[0], p[1] - SIGHT[1]];
  const [orad, olen] = [
    Math.hypot(ox, oy) - OPTIC_R,
    Math.max(OPTIC_Z[0] - p[2], p[2] - OPTIC_Z[1]),
  ];
  const optic =
    Math.max(orad, olen) < 0
      ? Math.max(orad, olen)
      : Math.hypot(Math.max(orad, 0), Math.max(olen, 0));
  return Math.min(box, drum, optic);
};
/** The least distance of his head and neck as drawn, a helmet on or not, from the launcher's bulk. */
const clearance = (r: Runner, helmets: boolean) => {
  const out: number[] = [];
  const s = soldier(out, r, [1, 0, 0], 2, helmets, helmets)!;
  const q = s.rot[J.HAND_R];
  const [g, ax] = [grip(s.pos[J.HAND_R], q, 5), axes(q, 5)];
  const neck = s.pos[J.NECK];
  const crown = s.pos[J.HEAD].map((v, i) => v + turn(s.rot[J.HEAD], [0, 0.22, 0])[i]) as Vec3;
  const up = sub(crown, neck);
  const tall = Math.hypot(...up);
  const along = up.map(v => v / tall) as Vec3;
  let least = Infinity;
  for (let i = 0; i < out.length; i += STRIDE) {
    const p: Vec3 = [out[i], out[i + 1], out[i + 2]];
    const d = sub(p, g);
    const m: Vec3 = [dot(d, ax[0]), dot(d, ax[1]), -dot(d, ax[2])];
    // His head and neck (a helmet's brim included): over the neck's joint, near its line.
    const h = dot(sub(p, neck), along) / tall;
    if (GUN.has(key(...m)) || h < 0.3 || h > 1.1 || offLine(p, neck, along) > 0.14) {
      continue;
    }
    least = Math.min(least, toGun(m));
  }
  return least;
};

/** The left palm's middle, where it closes round a front grip. */
const palmL = (s: Solved): Vec3 => {
  const q = s.rot[J.HAND_L];
  const [fing, back] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
  return s.pos[J.HAND_L].map((v, i) => v + fing[i] * LONG_HOLD[0] + back[i] * LONG_HOLD[1]) as Vec3;
};

describe('the rocket launcher in another player’s hands', () => {
  it('follows his look up and down, his trunk leaning with it, both hands on the weapon', () => {
    const level = held(0);
    for (const pitch of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const s = held(pitch);
      const ax = axes(s.rot[J.HAND_R], 5);
      expect(dot(ax[2], basis(0, pitch)[2]), `barrels at ${pitch}`).toBeGreaterThan(0.99);
      const [at] = fore(grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 5), ax, 5);
      expect(Math.hypot(...sub(palmL(s), at)), `left hand at ${pitch}`).toBeLessThan(0.01);
      // Back as he looks up (+z, behind him), forward as he looks down.
      const lean = s.pos[J.NECK][2] - level.pos[J.NECK][2];
      expect(Math.sign(Math.round(lean * 200))).toBe(Math.sign(pitch));
    }
  });

  // The shoulder hold (the user, 2026-12-22: it was carried at the hip, level, like a rifle). The
  // grip was 15 cm ahead of the back end and the launcher had no sight: the right eye sat 13-18 cm
  // off the line of its left flank. Its grip 28 cm ahead now, and an optic out on its left, the eye
  // is within 10 cm of the sight's line, 14 running (he does not aim then).
  it('has its grips a man’s hands apart, the back end on the shoulder behind them (the user, 2026-12-22)', () => {
    const behind = -AXIS_AHEAD - BACK;
    expect(behind).toBeGreaterThan(0.25);
    expect(behind).toBeLessThan(0.35);
    expect(-ROCKET_FORE[2]).toBeGreaterThan(0.25);
    expect(-ROCKET_FORE[2]).toBeLessThan(0.35);
  });

  it('rests on his right shoulder, the sight by his right eye, clear of his head (the user, 2026-12-22)', () => {
    for (const [what, over, n, fired] of [
      ['standing', {}, 60, -1],
      ['firing', {}, 60, 4],
      ['running', { vz: -RUN_SPEED }, 75, -1],
    ] as [string, object, number, number][]) {
      for (const pitch of [-0.4, 0, 0.4]) {
        const r = runner(pitch, over, n, fired);
        const s = stance(r).s;
        const m = measures(s);
        const at = `${what} at ${pitch}`;
        expect(m.behind, `back end behind the shoulder, ${at}`).toBeGreaterThan(0.04);
        expect(m.rest, `underside on the shoulder's top, ${at}`).toBeLessThan(0.04);
        // The idle's life moves it between 0.182 and 0.197 (swept over its phases, 2026-12-23).
        expect(m.axis, `axis over the shoulder's top, ${at}`).toBeLessThan(0.2);
        // Running he does not aim: the sight's line wanders off his eye.
        expect(m.sight, `sight by the right eye, ${at}`).toBeLessThan(
          what == 'running' ? 0.14 : 0.1,
        );
        // The optic comes to the eye: the cheek clears it, the eyecup a few centimetres ahead.
        expect(clearance(r, false), `clear of his head, ${at}`).toBeGreaterThan(0.05);
        expect(clearance(r, true), `clear of his helmet, ${at}`).toBeGreaterThan(0.02);
        const ax = axes(s.rot[J.HAND_R], 5);
        const [fg] = fore(grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 5), ax, 5);
        expect(Math.hypot(...sub(palmL(s), fg)), `left hand on the front grip, ${at}`).toBeLessThan(
          0.01,
        );
      }
    }
  });

  // The joints (the user, 2026-12-22): the left arm reached the front grip nearly straight, so each
  // step swung its elbow open and shut by 50 degrees; it holds it bent now, and keeps it so walking.
  it('keeps the left elbow bent on the front grip, standing and walking', () => {
    const flex = (s: Solved, a: number, b: number, c: number) => {
      const [u, v] = [sub(s.pos[b], s.pos[a]), sub(s.pos[c], s.pos[b])];
      return (Math.acos(dot(u, v) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
    };
    for (const vz of [0, -0.4 * RUN_SPEED]) {
      const bends: number[] = [];
      for (const n of [60, 66, 72, 78, 84, 90]) {
        const s = stance(runner(0, { vz }, n)).s;
        bends.push(flex(s, J.ARM_L, J.FOREARM_L, J.HAND_L));
      }
      expect(Math.min(...bends), `left elbow at ${vz}`).toBeGreaterThan(40);
      expect(Math.max(...bends), `left elbow at ${vz}`).toBeLessThan(100);
      expect(Math.max(...bends) - Math.min(...bends), `its swing at ${vz}`).toBeLessThan(35);
    }
  });
});
