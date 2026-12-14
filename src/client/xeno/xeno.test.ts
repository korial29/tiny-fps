import { FLOOR, FLOOR_TILT } from './data/foot';
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { MOVE, MOVES } from '../gait/moves';
import { createGait } from '../gait/create';
import { JOINT as J, JOINTS, SKELETON, rest, solve, turn } from '../rig';
import { KIND } from '../face/features';
import { REGION } from '../skin/head';
import { ARM_0, ARM_X, TRUNK_X } from '../skin/xeno';
import { ARM_BANDS } from '../skin/data/arm';
import { BINDS, beast, body, skin } from '../skin/pose';
import { animate } from '../soldier/animate';
import { createRunner } from '../soldier/runner';
import { stance } from '../soldier/stance';
import { ankleOf } from './ankle';
import { deltoidOf } from './deltoid';
import { absOf } from './abs';
import { backOf } from './back';
import { elbow, heel } from './limbs';
import { metatarsal, toes } from './foot';
import { sinews } from './shin';
import { skull } from './head';
import { dome } from './dome';
import { lashOf, tail } from './tail';
import { ribs } from './body';
import { teeth } from './mouth';
import type { Lash } from './tail';
import { STING, TAILS } from '../../shared/constants/health';
import { CHITIN, MOTTLED, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { CHITIN_X, TUBE_BLUE, TUBE_TINT } from './data/common';
import { FIN, PIPES, PIPE_R } from './data/back';
import { FOOT_TIP } from './data/limbs';
import { FOLDS, HOSES, GUMS, THROAT_DARK } from './data/mouth';
import { CLAW, CLAW_TIP } from './data/body';
import { DARK, SHELL, TEETH } from './data/head';
import { partsOf } from './parts';
import { PART } from './data/parts';
import { HOOKED } from './data/tail';

const ID: Quat = [0, 0, 0, 1];
const O: Vec3 = [0, 0, 0];
const at = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});
/** The vertices (x, y, z) of a list of STRIDE floats. */
const points = (v: number[]) =>
  Array.from({ length: v.length / 10 }, (_, i) => v.slice(i * 10, i * 10 + 3));

describe('the xenomorph’s skin', () => {
  it('is built at every level on the rig’s joints, with no human head, and fewer vertices than the man close up', () => {
    for (const lod of [0, 1, 2, 3]) {
      const s = beast(lod);
      expect(s.v.every(Number.isFinite)).toBe(true);
      expect(Math.max(...s.j)).toBeLessThan(JOINTS + 2);
      expect([...s.g].includes(KIND.HEAD)).toBe(false);
      expect(s.m).toEqual([]);
      expect(s.t.length % 3).toBe(0);
    }
    // Detailed close up (the user, 2026-11-15: more polygons), still under the man.
    // Its own surface, not the spine and pipes, the belly's muscles, the ankles' arches nor the deltoids baked in with it.
    const baked = [backOf(3).baked, absOf(3), ...ankleOf(3), ...deltoidOf(3)].reduce(
      (n, b) => n + b.v.length,
      0,
    );
    // Its arms' bands on 32 sides (pass 20, 2026-12-08: the shoulder hood's shell gone, the whole
    // body fewer vertices; 0.75 before). 0.88 since 2026-12-12 (0.8 before): four more trunk rings
    // and two in each thigh's top for the pelvis' front (TRUNK_PELVIS, the user's hollow and hips).
    expect(beast(3).v.length - baked).toBeLessThan(body(3).v.length * 0.88);
  });

  it('grooves its arms in long faceted bands near and close, a plain mass far, humped and swelling', () => {
    const b = ARM_X.bulge!;
    // Down the upper arm: a groove at a band's edge, its crest raised, round 32 sides.
    const at = 1.29;
    const [edge, crest] = [b(at, 0, 32), b(at, (Math.PI / ARM_BANDS) * 1, 32)];
    expect(crest - edge).toBeGreaterThan(0.2);
    // Far, on four sides: no bands, only the muscles' lobes.
    expect(b(at, 0, 4)).toBeGreaterThan(edge);
    // A thick hump high on the shoulder (the trunk's), then the arm tapering in one line to a
    // thinner upper arm, with no second swelling under the hump, the forearm swelling again, then
    // the wrist (the user, 2026-12-08: "the shoulder forms a thick, muscular hump; then the arm is
    // thinner, and the forearm swells again"; "remove this bump").
    // The hump is a ball of its own now (2026-12-10, the user: the trunk's cap read as a shelf; two
    // muscular balls), then a few centimetres in (the user, 2026-12-10: "melt into the mass"): each
    // deltoid still capping the arm, out past the trunk's shoulder, as high as its top, clear of
    // the neck; a bump on the trunk's ring no more.
    expect(TRUNK_X.bulge!(1.47, Math.PI / 2)).toBeLessThan(1.1);
    for (const [k, d] of deltoidOf(3).entries()) {
      const xs = d.v.filter((_, i) => i % 6 == 0).map(x => x * (k ? -1 : 1));
      const ys = d.v.filter((_, i) => i % 6 == 1);
      const shoulder = TRUNK_X.rings.filter(r => r[0] >= 1.44 && r[0] < 1.5);
      expect(Math.max(...xs)).toBeGreaterThan(Math.max(...shoulder.map(r => r[3])) + 0.02);
      expect(Math.max(...ys)).toBeGreaterThan(1.5);
      expect(Math.min(...xs)).toBeGreaterThan(0.07);
    }
    const rx = (at: number) => ARM_X.rings.find(r => r[0] == at)![3];
    const man = (at: number) => ARM_0.rings.find(r => r[0] == at)![3];
    expect(rx(1.36)).toBeGreaterThanOrEqual(rx(1.31));
    expect(rx(1.31)).toBeGreaterThanOrEqual(rx(1.225));
    expect(rx(1.225)).toBeLessThan(man(1.225));
    expect(rx(1.135)).toBeGreaterThan(rx(1.225));
    expect(rx(1.01)).toBeLessThan(0.8 * rx(1.135));
  });

  it('carries a long curved dome past the back of the head, and none on the own first-person body', () => {
    const zs = (lod: number) => {
      const s = beast(lod);
      return Array.from({ length: s.v.length / 6 }, (_, i) => s.v.slice(i * 6, i * 6 + 3));
    };
    // The dome is a rigid piece on the head joint (dome.ts, 2026-12-08, the user: head reshaped
    // after a reference sculpt), no longer the skin's: it reaches past the back of the head and
    // stops at the face's edge, the face in front being skull()'s.
    const d: number[] = [];
    dome(d, [0, 1.62, 0], ID, 3);
    const head = points(d);
    expect(Math.max(...head.map(p => p[2]))).toBeGreaterThan(0.3);
    expect(Math.min(...head.map(p => p[2]))).toBeGreaterThan(-1e-6);
    expect(Math.max(...zs(2).map(p => p[1]))).toBeLessThan(1.5);
  });
});

describe('its pieces', () => {
  const S = solve(rest());
  it('runs one chain of vertebrae from the base of the skull down the back into the tail, which the sting arches over the head', () => {
    const draw = (lash: Lash) => {
      const v: number[] = [];
      tail(v, S, 0, 0, lash, [1, 0, 0], 3);
      expect(v.every(Number.isFinite)).toBe(true);
      return points(v);
    };
    const { ticks, strike: at } = TAILS[STING.LASH];
    const [still, strike] = [
      draw(HOOKED),
      draw(lashOf({ cut: STING.LASH, swing: ticks - at, down: 0 })),
    ];
    // The back's half is the skin's (backOf()), at rest here: up to the skull's base, behind the
    // head joint; down the back, behind the chest.
    const s = beast(3);
    const back = Array.from({ length: s.v.length / 6 }, (_, i) => s.v.slice(i * 6, i * 6 + 3));
    // (1.6 m up on the man's trunk; its own is shorter, XENO_TRUNK, 2026-12-09.)
    const nape = BINDS[SKELETON.XENO][J.HEAD][1] - 0.02;
    expect(back.some(([x, y, z]) => Math.abs(x) < 0.03 && y > nape && z > 0.08)).toBe(true);
    expect(back.some(([, y, z]) => Math.abs(y - S.pos[J.CHEST][1]) < 0.05 && z > 0.12)).toBe(true);
    // The stinger's point is the last vertex: behind at rest, hooked up; a lash brings it over the
    // head and down in front of it.
    const [rest0, hit] = [still.at(-1)!, strike.at(-1)!];
    expect(rest0[2]).toBeGreaterThan(1);
    expect(rest0[1]).toBeGreaterThan(S.pos[J.PELVIS][1]);
    expect(hit[2]).toBeLessThan(-0.3);
    expect(Math.max(...strike.map(p => p[1]))).toBeGreaterThan(1.8);
    // Pinched at each joint: the vertebrae are beads, not a smooth tube.
    expect(still.length).toBeGreaterThan((34 - backOf(3).n) * 6 * 12 * 6);
    // The pipes up the neck are the skin's too, in their own colour; none far.
    const pipes = (lod: number) => [...beast(lod).c].filter(c => c == REGION.STRIPE).length;
    expect(pipes(1)).toBeGreaterThan(0);
    expect(pipes(0)).toBe(0);
  });

  it('wears fine tubes on its neck and round its jaw, and more of them (the user, 2026-12-13)', () => {
    // Under the dome: 4, 4 and 6 each side of 13.5 mm before, none far (one mass).
    expect(HOSES.count).toEqual([0, 6, 6, 9]);
    expect(HOSES.r).toBeLessThanOrEqual(0.009);
    // The neck's: 6 each side of 11 mm before.
    expect(PIPES.count).toBe(9);
    expect(PIPE_R).toBeLessThanOrEqual(0.0075);
    // The cheeks' folds: 4 each side of 7.5 to 9.5 mm before.
    expect(FOLDS).toHaveLength(6);
    expect(Math.max(...FOLDS.map(f => f[3]))).toBeLessThanOrEqual(0.0062);
    // Dense: as much tube across the band, the neck and the cheek as before, or nearly.
    expect(HOSES.count[3] * HOSES.r).toBeGreaterThanOrEqual(6 * 0.0135 * 0.95);
    expect(PIPES.count * PIPE_R).toBeGreaterThanOrEqual(6 * 0.011 * 0.95);
    expect(FOLDS.reduce((sum, f) => sum + f[3], 0)).toBeGreaterThanOrEqual(0.034);
  });

  it('keeps its forearms bare but for the elbow’s spur (the user, 2026-12-14: no tube)', () => {
    for (const lod of [0, 1, 3]) {
      expect(partsOf(lod).some(p => p.key.startsWith('xeno forearm'))).toBe(false);
      const v: number[] = [];
      partsOf(lod)[PART.ELBOW].make(v, O, ID);
      for (let i = 0; i < v.length; i += STRIDE) {
        // No striated tube, and nothing down the forearm (its back was lined to 0.3 m).
        expect(v[i + 8]).toBe(CHITIN);
        expect(v[i + 1]).toBeGreaterThan(-0.06);
      }
      expect(partsOf(lod)[PART.TOES_R].key).toBe(`xeno toes ${lod} 1`);
    }
  });

  it('wears one colour, its dome darker (the user, 2026-12-13)', () => {
    const own = new Set(
      [SHELL, DARK, THROAT_DARK, TEETH, GUMS, CLAW, CLAW_TIP].map(c => c[0].toFixed(4)),
    );
    expect(TUBE_TINT).toBe(CHITIN_X);
    expect(SHELL[0]).toBeLessThan(CHITIN_X[0] * 0.7);
    for (const lod of [0, 1, 3]) {
      for (const { key, make } of partsOf(lod)) {
        const v: number[] = [];
        make(v, O, ID);
        for (let i = 0; i < v.length; i += STRIDE) {
          const [r, layer] = [v[i + 6], v[i + 8]];
          // The dome is mottled, its tubes' red how far along they are (tubed()).
          if (layer == MOTTLED || layer == TUBE_BLUE || own.has(r.toFixed(4))) {
            continue;
          }
          expect([key, r, layer]).toEqual([key, CHITIN_X[0], CHITIN]);
        }
      }
      // The tail and its stinger, but the team's heart.
      const v: number[] = [];
      tail(v, S, 0, 0, HOOKED, [1, 0, 0], lod);
      const body = Array.from({ length: v.length / STRIDE }, (_, i) => i * STRIDE);
      const off = body.filter(i => v[i + 8] != CHITIN);
      expect(off.length).toBeLessThan(body.length / 2);
      expect(off.every(i => v[i + 6] == 1 || v[i + 8] <= -2)).toBe(true);
    }
  });

  // 2026-12-14: the own view's tail is swept in the world's frame, where the chitin's grain, laid by
  // place, swam over it as it struck: drawn plain there (body/draw.ts).
  it('sweeps its tail plain, with no chitin on it, when asked', () => {
    const v: number[] = [];
    tail(v, S, 0, 0, HOOKED, [1, 0, 0], 2, 0, undefined, undefined, -1);
    const layers = new Set(v.filter((_, i) => i % STRIDE == 8));
    expect([...layers].sort((a, b) => a - b)).toEqual([-2, -1]);
  });

  it('aims the released stinger along the look even when the pelvis faces elsewhere', () => {
    const { ticks, strike } = TAILS[STING.LEAP];
    const lash = lashOf({ cut: STING.LEAP, down: 0, swing: ticks - strike });
    const tip = (yaw: number) => {
      const v: number[] = [];
      tail(v, S, 0, 0, lash, [1, 0, 0], 3, 0, { yaw, pitch: 0 });
      return points(v).at(-1)!;
    };
    const left = tip(Math.PI / 2);
    const right = tip(-Math.PI / 2);
    expect(right[0] - left[0]).toBeGreaterThan(0.3);
  });

  it('lands a strike on the crosshair, its steel stinger pointed at the foe, whatever the look', () => {
    const { ticks, strike } = TAILS[STING.STAB];
    const lash = lashOf({ cut: STING.STAB, down: 0, swing: ticks - strike });
    const eye = S.pos[J.HEAD];
    for (const yaw of [0, Math.PI / 2, -0.6]) {
      const v: number[] = [];
      tail(v, S, 0, 0, lash, [1, 0, 0], 3, 0, { yaw, pitch: 0 });
      expect(v.every(Number.isFinite)).toBe(true);
      const tip = points(v).at(-1)!;
      // Ahead of the eyes along the look, about on its line (the user, 2026-11-23).
      const [f, r] = [
        [-Math.sin(yaw), -Math.cos(yaw)],
        [Math.cos(yaw), -Math.sin(yaw)],
      ];
      const d = [tip[0] - eye[0], tip[2] - eye[2]];
      expect(d[0] * f[0] + d[1] * f[1]).toBeGreaterThan(1.5);
      expect(Math.abs(d[0] * r[0] + d[1] * r[1])).toBeLessThan(0.4);
      // The blade is its body's chitin, not the team's glow.
      const layers = new Set(
        Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 8]),
      );
      expect(layers.has(CHITIN)).toBe(true);
    }
  });

  it('stands a comb of blades on its vertebrae down the tail, none far, the back smooth', () => {
    /** How far the tail's points stand off its lowest, in the slab of it 0.7 to 0.74 m behind. */
    const high = (lod: number) => {
      const v: number[] = [];
      tail(v, S, 0, 0, HOOKED, [1, 0, 0], lod);
      const ys = points(v)
        .filter(p => p[2] > 0.7 && p[2] < 0.74)
        .map(p => p[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    // Halfway down the tail, where it is 9 cm thick: the blades stand well over it.
    expect(high(3)).toBeGreaterThan(0.13);
    expect(high(1)).toBeGreaterThan(0.13);
    expect(high(0)).toBeLessThan(0.1);
    // None up the back (pass 18, 2026-12-08: smooth between its tubes and the tail): the column
    // behind the pelvis as deep near as far.
    const z = (lod: number) => {
      const b = backOf(lod).baked.v;
      return Math.max(...b.filter((_, i) => i % 6 == 2 && b[i - 1] < S.pos[J.SPINE][1]));
    };
    expect(Math.abs(z(3) - z(0))).toBeLessThan(FIN.coccyx * 0.1);
  });

  it('goes on from the skin’s spine into the tail with no crack, however the body bends', () => {
    const book = new Map();
    const p = at({ vx: 6, mode: MODE.GROUND });
    for (let k = 0; k < 40; k++) {
      animate(
        book,
        [p],
        1 / 60,
        undefined,
        undefined,
        undefined,
        undefined,
        new Map([[1, { role: ROLE.XENO }]]),
      );
    }
    const { s } = stance(book.get(1));
    for (const lod of [0, 1, 3]) {
      const sk: number[] = [];
      skin(
        sk,
        beast(lod),
        s,
        Array.from({ length: 32 }, () => [0, 0, 0]),
      );
      const t: number[] = [];
      tail(t, s, 0.3, 0.7, [0.4, 0, 0, 0.1, 0.5, 0], [1, 0, 0], lod);
      // The tail's first triangles stand on the ring the skin's last bead ends on.
      const first = points(t).slice(0, 6);
      const posed = points(sk);
      for (const q of first) {
        const d = Math.min(...posed.map(v => Math.hypot(v[0] - q[0], v[1] - q[1], v[2] - q[2])));
        if (d > 1e-5) {
          // Not on the joint's ring: on the next one, a vertebra's length on.
          expect(d).toBeGreaterThan(0.004);
        }
      }
      expect(
        first.filter(q => posed.some(v => Math.hypot(v[0] - q[0], v[1] - q[1], v[2] - q[2]) < 1e-5))
          .length,
      ).toBeGreaterThan(0);
    }
  });

  it('puts a forefoot of five toes ahead of each foot, tendons and spurs, a rib cage round the chest and an eyeless head under a glossy carapace', () => {
    const out = (f: (o: number[]) => void) => {
      const v: number[] = [];
      f(v);
      return points(v);
    };
    // The right forefoot (2026-12-09): about 11 cm ahead of the ball, the big toe inside (-x), none
    // under the floor, which tilts up ahead (FLOOR_TILT: the heel's sole lies under the ball's
    // level since its one skin, 2026-12-12), the nails' points hooked into it at most 2 mm.
    const t = out(o => toes(o, O, ID, 1, 1));
    expect(Math.min(...t.map(p => p[2]))).toBeLessThan(-0.1);
    expect(t.every(p => p[1] > -FLOOR - FLOOR_TILT * p[2] - 0.002)).toBe(true);
    const tip = t.reduce((a, p) => (p[2] < a[2] ? p : a));
    expect(tip[0]).toBeLessThan(0);
    expect(out(o => sinews(o, O, ID, 1)).every(p => p[1] < -0.05)).toBe(true);
    // The foot's long bone reaches FOOT_TIP, past the rig's foot (0.137 m).
    expect(Math.min(...out(o => metatarsal(o, O, ID, 1)).map(p => p[2]))).toBeLessThan(
      FOOT_TIP[2] + 0.03,
    );
    expect(-FOOT_TIP[2]).toBeGreaterThan(0.2);
    // The ribs round the chest's sides and front, the spurs out of the backs of the joints.
    const r = out(o => ribs(o, O, ID, 1));
    expect(Math.min(...r.map(p => p[2]))).toBeLessThan(-0.14);
    expect(Math.max(...r.map(p => Math.abs(p[0])))).toBeGreaterThan(0.15);
    expect(Math.max(...out(o => elbow(o, O, ID, 1)).map(p => p[2]))).toBeGreaterThan(0.1);
    expect(Math.max(...out(o => heel(o, O, ID, 1)).map(p => p[2]))).toBeGreaterThan(0.1);
    // Its face in front: the carapace over its body's chitin, the mouth dark between silver teeth
    // in silvery gums.
    const sk: number[] = [];
    skull(sk, O, ID, 3);
    teeth(sk, O, ID, 3);
    const f = points(sk);
    // No muzzle: the front of the carapace is the furthest forward.
    expect(Math.min(...f.map(p => p[2]))).toBeLessThan(-0.1);
    const reds = new Set(Array.from({ length: sk.length / 10 }, (_, i) => sk[i * 10 + 6]));
    expect([...reds].sort((a, b) => a - b)).toEqual(
      [0.02, GUMS[0], SHELL[0], CHITIN_X[0], TEETH[0]].sort((a, b) => a - b),
    );
    // No eyes: nothing on the head glows.
    expect(sk.some((l, i) => i % 10 == 8 && l == -2)).toBe(false);
  });
});

describe('its pose', () => {
  it('stands on its toes: the knee ahead, the ankle a foot’s length over the ball, the toes on the floor ahead', () => {
    const run = (role: number) => {
      const book = new Map();
      const p = at();
      for (let k = 0; k < 60; k++) {
        animate(
          book,
          [p],
          1 / 60,
          undefined,
          undefined,
          undefined,
          undefined,
          new Map([[1, { role }]]),
        );
      }
      return stance(book.get(1)).s;
    };
    const [xs, ms] = [run(ROLE.XENO), run(ROLE.MARINE)];
    const [x, m] = [xs.pos, ms.pos];
    // The end of its long foot (FOOT_TIP), on the floor.
    const tip = turn(xs.rot[J.FOOT_R], FOOT_TIP).map((v, i) => v + x[J.FOOT_R][i]);
    // Forward is -z.
    expect(x[J.SHIN_R][2]).toBeLessThan(x[J.FOOT_R][2]);
    // The foot's long bone slanting up: the ankle well over the ball (0.15 m; 0.18 before a
    // reference picture's side view, 2026-12-09, whose heel stands 0.135 m over the floor).
    expect(x[J.FOOT_R][1] - tip[1]).toBeGreaterThan(0.15);
    expect(tip[1]).toBeLessThan(0.06);
    expect(tip[2]).toBeLessThan(x[J.FOOT_R][2]);
    // Longer legs: the hips no lower than the man's.
    expect(x[J.PELVIS][1]).toBeGreaterThan(m[J.PELVIS][1]);
  });

  it('faces the wall it clings to, the hands up on it and the feet under them', () => {
    expect(MOVES[MOVE.CLING]).toHaveLength(MOVES[MOVE.HANG].length);
    const g = createGait(0);
    // Looking away along x, on a wall toward -z (SIDE 4).
    const p = at({ yaw: Math.PI / 2, mode: MODE.CLING, wall: 4, vy: 2, ground: false });
    for (let k = 0; k < 90; k++) {
      g.update(p, 1 / 60);
    }
    const pose = g.pose();
    expect(Math.abs(Math.sin(pose.yaw))).toBeLessThan(0.1);
    const s = solve(pose);
    for (const h of [J.HAND_L, J.HAND_R]) {
      expect(s.pos[h][1]).toBeGreaterThan(s.pos[J.CHEST][1]);
      expect(s.pos[h][2]).toBeLessThan(-0.2);
    }
    for (const f of [J.FOOT_L, J.FOOT_R]) {
      expect(s.pos[f][1]).toBeLessThan(s.pos[J.PELVIS][1] - 0.3);
    }
  });
});

describe('its blows on the arms', () => {
  it('swipes the left claws with the left arm and the right with the right, the tail with neither', async () => {
    const { BLOW, STING } = await import('../../shared/constants/health');
    const { SIDE, TAIL_BLOW, blowOf, thrown } = await import('../gait/fists');
    expect([SIDE[BLOW.CLAW_L], SIDE[BLOW.CLAW_R], SIDE[TAIL_BLOW]]).toEqual([-1, 1, 0]);
    // A tail's strike shares its cut with a fist's blow: the xenomorph's is the tail's.
    const p = { ...at({}), ammo: -1, swing: 12, cut: STING.STAB };
    expect([blowOf(p), blowOf(p, true)]).toEqual([BLOW.JAB, TAIL_BLOW]);
    expect(thrown(p)).toBeGreaterThan(0);
    expect(thrown(p, true)).toBe(0);
  });
});

describe('its claws', () => {
  it('ends each finger and the thumb in a claw reaching past the bare hand’s fingertips, with no glove’s parts', async () => {
    const { hand } = await import('../body/glove');
    const draw = (claws: boolean) => {
      const v: number[] = [];
      // At the origin, fingers along -y, half open.
      hand(
        v,
        [0, 0, 0],
        [0, -1, 0],
        [1, 0, 0],
        [0, 0, -1],
        0.35,
        [0, 0, 0],
        0,
        0,
        undefined,
        [0, 0, 0],
        0,
        false,
        false,
        claws,
      );
      return points(v);
    };
    const [plain, clawed] = [draw(false), draw(true)];
    // Hooked toward the palm from the fingertips: past the bare hand on its palm's side (-x here).
    const reach = (ps: number[][]) => Math.min(...ps.map(p => p[0]));
    expect(reach(clawed)).toBeLessThan(reach(plain) - 0.01);
  });
});

describe('its face on the HUD', () => {
  it('has a head of its own in every frame, no eyes, and acid for its worst wounds', async () => {
    const { FRAMES, LOOK, PALETTE, frame } = await import('../face/constants');
    const { sprite } = await import('../face/sprite');
    const has = (n: number, c: number) => sprite(n, LOOK.XENO).includes(PALETTE.indexOf(c));
    const [EYE, ACID] = [0xff3246ff, 0xff28e696];
    for (let n = 0; n < FRAMES; n++) {
      expect(sprite(n, LOOK.XENO)).not.toEqual(sprite(n, LOOK.MAN));
    }
    // No eyes (the user, 2026-11-24): their red in no frame.
    for (let n = 0; n < FRAMES; n++) {
      expect(has(n, EYE)).toBe(false);
    }
    expect(has(frame(0, 0), ACID)).toBe(false);
    expect(has(frame(4, 0), ACID)).toBe(true);
  });
});

describe('its picture in the menu', () => {
  it('threatens: the claws brought forward ahead of the chest, the head pushed forward', () => {
    const pose = (menace: boolean) => {
      const r = createRunner(at(), undefined, 0, { role: ROLE.XENO }, true);
      r.menace = menace;
      return stance(r).s.pos;
    };
    const [calm, mean] = [pose(false), pose(true)];
    // Forward is -z.
    // Standing, its arms already hang ahead of its body, as far as the threat's claws (STAND_HANG,
    // a reference picture's side view, 2026-12-09; 0.15 m behind them before): threatening, the
    // claws well ahead of the chest.
    for (const h of [J.HAND_L, J.HAND_R]) {
      expect(mean[h][2]).toBeLessThan(mean[J.CHEST][2] - 0.15);
    }
    expect(mean[J.HEAD][2]).toBeLessThan(calm[J.HEAD][2]);
  });
});

describe('its standing pose at rest', () => {
  const stood = () => {
    const r = createRunner(at(), undefined, 0, { role: ROLE.XENO }, true);
    r.stand = [1, r.t];
    return stance(r).s;
  };
  /** Where toes() stands: at the foot's end (FOOT_TIP), as chitin() in soldier/xeno.ts puts it. */
  const toe = (s: ReturnType<typeof stood>, foot: number) => {
    const t = turn(s.rot[foot], FOOT_TIP);
    return s.pos[foot].map((v, i) => v + t[i]);
  };

  it('puts its toes on the ground', () => {
    const s = stood();
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(Math.abs(toe(s, j)[1])).toBeLessThan(0.05);
    }
  });

  it('keeps its knees no closer together than its hips, the legs parallel (no knock-knees)', () => {
    const s = stood();
    const gap = (a: number, b: number) => Math.abs(s.pos[a][0] - s.pos[b][0]);
    const knees = gap(J.SHIN_L, J.SHIN_R);
    expect(knees).toBeGreaterThanOrEqual(gap(J.THIGH_L, J.THIGH_R));
    // And the feet no nearer than the knees: the legs run straight down or a little out, never in.
    expect(gap(J.FOOT_L, J.FOOT_R)).toBeGreaterThanOrEqual(knees);
  });
});
