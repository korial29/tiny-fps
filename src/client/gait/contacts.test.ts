import { describe, expect, it } from 'vitest';
import { CLIMB_FWD_SPEED, CLIMB_RISE } from '../../shared/constants/movement';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createGait } from './create';
import type { Vec3 } from '../mesh';
import { JOINT as J, JOINTS, PARENT, REST, solve, turn } from '../rig';
import { DT, state, sim, sub, spread, sole, lean } from '../../../test/gait';
import type { Frame } from '../../../test/gait';

describe('gait: the contacts', () => {
  /** The unit vector toward a wall on each SIDE (EAST +x, WEST -x, SOUTH +z, NORTH -z). */
  const TO = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const at = { x: 5, y: 1, z: -3 };
  /** A runner that holds the state `o` for `n` frames, `drive` moving it before each; its last frame. */
  const hold = (o: Partial<PlayerState>, n = 120, drive?: (p: PlayerState) => void) => {
    const g = createGait();
    const p = state({ id: 3, ...at, ...o });
    const frame = (): Frame => ({
      ...solve(g.pose()),
      at: [p.x, p.y, p.z],
      phase: g.phase,
      steps: g.steps,
    });
    g.update(p, DT);
    let f = frame();
    for (let i = 0; i < n; i++) {
      drive?.(p);
      g.update(p, DT);
      f = frame();
    }
    return { f, p, g };
  };
  /** The fingertips: 19 cm along the hand. */
  const tip = (f: Frame, j: number): Vec3 => {
    const d = turn(f.rot[j], [0, -0.19, 0]);
    return [f.pos[j][0] + d[0], f.pos[j][1] + d[1], f.pos[j][2] + d[2]];
  };
  /** A point as (metres toward the wall, metres above the ledge top), from the runner's centre. */
  const rel = (q: Vec3, wall: number, edge: number) => [
    (q[0] - at.x) * TO[wall][0] + (q[2] - at.z) * TO[wall][1],
    q[1] - edge,
  ];

  it.each([1, 2, 3, 4])('hangs by both hands on the lip, on side %i, the body below it', wall => {
    const { f } = hold({ mode: MODE.HANG, ground: false, wall, edge: 3 });
    const hands = [J.HAND_L, J.HAND_R];
    for (const j of hands) {
      // The wrist is at the lip (the wall is 0.43 m from the centre) and over it; the fingers lie on the top.
      const [along, up] = rel(f.pos[j], wall, 3);
      expect(Math.abs(along - 0.43)).toBeLessThan(0.05);
      expect(Math.abs(up)).toBeLessThan(0.05);
      const [far, top] = rel(tip(f, j), wall, 3);
      expect(far).toBeGreaterThan(0.43 + 0.1);
      expect(Math.abs(top)).toBeLessThan(0.06);
    }
    // A shoulder's width apart, along the wall.
    const [a, b] = hands.map(j => f.pos[j]);
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(0.3);
    // The body hangs below, against the wall, facing it.
    expect(f.pos[J.HEAD][1]).toBeLessThan(3);
    // The feet on the wall, the knees bent: about 1.4 m under the top (the ankles a little up off
    // the goal's, the feet on their balls rather than fold the ankle past a man's: joints.ts).
    expect(Math.min(...[J.FOOT_L, J.FOOT_R].map(j => f.pos[j][1]))).toBeLessThan(1.65);
    expect(rel(f.pos[J.PELVIS], wall, 3)[0]).toBeGreaterThan(0.1);
    expect(rel(f.pos[J.PELVIS], wall, 3)[0]).toBeLessThan(0.3);
    const ahead = turn(f.rot[J.CHEST], [0, 0, -1]);
    expect(ahead[0] * TO[wall][0] + ahead[2] * TO[wall][1]).toBeGreaterThan(0.9);
  });

  it('sways a little as it hangs: the feet a few centimetres, the hands not at all, each player in their own time', () => {
    const swing = (id: number) =>
      sim(
        createGait(),
        state({ id, ...at, mode: MODE.HANG, ground: false, wall: 4, edge: 3 }),
        8,
        () => undefined,
        // After the grab, which swings the legs in.
      ).slice(60);
    const [a, b] = [swing(3), swing(4)];
    for (const fs of [a, b]) {
      for (const j of [J.FOOT_L, J.FOOT_R]) {
        const move = Math.hypot(...[0, 1, 2].map(k => spread(fs.map(f => f.pos[j][k]))));
        expect(move).toBeGreaterThan(0.03);
        expect(move).toBeLessThan(0.1);
      }
      // The wrists stay on the lip, within the tolerance of the hang, and in fact where they were.
      for (const j of [J.HAND_L, J.HAND_R]) {
        for (const f of fs) {
          const [along, up] = rel(f.pos[j], 4, 3);
          expect(Math.abs(along - 0.43)).toBeLessThan(0.05);
          expect(Math.abs(up)).toBeLessThan(0.05);
        }
        expect(Math.max(...[0, 1, 2].map(k => spread(fs.map(f => f.pos[j][k]))))).toBeLessThan(
          0.005,
        );
      }
    }
    // Not in unison: the two feet of two players are not at the same place at the same time.
    expect(
      Math.max(...a.map((f, i) => Math.abs(f.pos[J.FOOT_R][1] - b[i].pos[J.FOOT_R][1]))),
    ).toBeGreaterThan(0.02);
  });

  it('keeps both hands planted on the ledge through the climb, sliding in under the shoulders, until the hips go in over them', () => {
    // The physics of a 3 m ledge: 20 frames of hang, the rise at CLIMB_RISE, then the body goes in 0.63 m, then it is over.
    const edge = 3;
    const g = createGait();
    const p = state({ id: 3, ...at, mode: MODE.HANG, ground: false, wall: 4, edge });
    const z0 = p.z;
    const fs = sim(g, p, 1.2, (q, t) => {
      if (t < 20 * DT) {
        return;
      }
      if (q.y < edge) {
        [q.mode, q.y] = [MODE.CLIMB, Math.min(edge, q.y + CLIMB_RISE * DT)];
      } else if (z0 - q.z < 0.63) {
        q.z -= CLIMB_FWD_SPEED * DT;
      } else {
        Object.assign(q, { mode: MODE.GROUND, ground: true, wall: 0, edge: 0 });
      }
    });
    const end = fs.findIndex(f => f.at[1] >= edge && f.at[2] < z0 - 0.62);
    expect(end).toBeGreaterThan(30);
    // The hands come off as the hips go in over them (clip/ledge.ts HAND_UP): a quarter of the way.
    const over = fs.findIndex(f => f.at[1] >= edge && f.at[2] < z0 - 0.15);
    // From the hands' landing on the top (the grab throws them up first, clip/ledge.ts HAND_ON).
    for (const f of fs.slice(10, over)) {
      for (const [j, arm] of [
        [J.HAND_L, J.ARM_L],
        [J.HAND_R, J.ARM_R],
      ]) {
        // On the top, or just over it: never below the lip, never in the air.
        const [along, up] = rel(f.pos[j], 4, edge);
        expect(up).toBeGreaterThan(-0.02);
        expect(up).toBeLessThan(0.08);
        expect(along).toBeGreaterThan(0.35);
        // And the arm holds it: it is never stretched past its length.
        expect(Math.hypot(...sub(f.pos[j], f.pos[arm]))).toBeLessThan(0.56);
      }
    }
    // Then off it, never through it.
    for (const f of fs.slice(over, end)) {
      for (const j of [J.HAND_L, J.HAND_R]) {
        expect(rel(f.pos[j], 4, edge)[1]).toBeGreaterThan(-0.02);
      }
    }
    // At the top the arms stand straight under the shoulders, pressing the ledge, and off it after.
    const top = fs[over - 1];
    for (const [j, arm] of [
      [J.HAND_L, J.ARM_L],
      [J.HAND_R, J.ARM_R],
    ]) {
      const d = sub(top.pos[arm], top.pos[j]);
      expect(d[1]).toBeGreaterThan(0.45);
      expect(Math.hypot(d[0], d[2])).toBeLessThan(0.15);
    }
    // The hands let go once the climb is over: the body stands up and runs on.
    const last = fs[fs.length - 1];
    expect(last.pos[J.HAND_L][1]).toBeGreaterThan(edge + 0.3);
    expect(last.pos[J.PELVIS][1]).toBeGreaterThan(edge + 0.8);
  });

  it('keeps the hands on the lip as the body climbs, then puts a foot over it', () => {
    const climb = (y: number) => hold({ mode: MODE.CLIMB, ground: false, wall: 4, edge: 3, y }, 90);
    const [low, mid, top] = [climb(1.2), climb(1.9), climb(2.9)];
    for (const { f } of [low, mid]) {
      for (const j of [J.HAND_L, J.HAND_R]) {
        const [along, up] = rel(f.pos[j], 4, 3);
        expect(along).toBeGreaterThan(0.3);
        expect(along).toBeLessThan(0.65);
        expect(Math.abs(up)).toBeLessThan(0.06);
      }
    }
    // Early on both feet hang below; at the top a foot is on the ledge, beyond its lip, the knee high.
    const feet = (r: typeof low) => [J.FOOT_L, J.FOOT_R].map(j => rel(r.f.pos[j], 4, 3));
    expect(Math.max(...feet(low).map(q => q[1]))).toBeLessThan(-1.2);
    const [foot] = feet(top).filter(q => q[0] > 0.43);
    expect(foot).toBeDefined();
    expect(Math.abs(foot[1] - 0.06)).toBeLessThan(0.06);
    expect(top.f.pos[J.SHIN_R][1]).toBeGreaterThan(3 - 0.2);
    // The trunk is further forward than in the hang.
    expect(lean(top.f)).toBeGreaterThan(
      lean(hold({ mode: MODE.HANG, ground: false, wall: 4, edge: 3 }).f) + 0.2,
    );
  });

  it.each([
    ['east', 1, 0, -7],
    ['west', 2, 0, -7],
    ['east, running the other way', 1, Math.PI, 7],
  ])(
    'runs the %s wall with the near sole on it each stride and the hand brushing it, the legs cycling along it',
    (_n, wall, yaw, vz) => {
      const g = createGait();
      const p = state({ id: 6, ...at, mode: MODE.WALLRUN, ground: false, wall, vz, yaw });
      const frames = sim(g, p, 3, q => (q.z += vz * DT)).slice(90);
      // Facing -z the right hand is +x: the wall is on the side of the runner that matches.
      const right = TO[wall][0] * Math.cos(yaw) - TO[wall][1] * Math.sin(yaw) > 0;
      const [foot, hand] = right ? ['R', J.HAND_R] : ['L', J.HAND_L];
      const x = (q: Vec3) => (q[0] - p.x) * TO[wall][0];
      const near = frames.map(f => Math.min(...sole(f, foot as 'L' | 'R').map(q => 0.4 - x(q))));
      // In the stance (a sprinter's short one, gait/wallrun.ts stanceOf()) the sole lies on the
      // wall plane, still in the world while the body passes over it; in the swing it comes off.
      const planted = near.map(d => Math.abs(d) < 0.03);
      expect(planted.filter(Boolean).length).toBeGreaterThan(frames.length * 0.15);
      expect(Math.max(...near)).toBeGreaterThan(0.1);
      expect(Math.min(...near)).toBeGreaterThan(-0.03);
      const ankle = right ? J.FOOT_R : J.FOOT_L;
      // Pressed on it (a few mm), it does not slide: the landing's last frames claw back.
      for (let i = 1; i < frames.length; i++) {
        if (Math.abs(near[i]) < 0.01 && Math.abs(near[i - 1]) < 0.01) {
          expect(Math.abs(frames[i].pos[ankle][2] - frames[i - 1].pos[ankle][2])).toBeLessThan(
            0.03,
          );
        }
      }
      // The hand on the wall's side brushes it once a stride and comes off it between, never
      // through it.
      const palm = frames.map(f => 0.4 - x(f.pos[hand]));
      expect(Math.min(...palm)).toBeLessThan(0.06);
      expect(Math.max(...palm)).toBeGreaterThan(0.1);
      expect(Math.min(...palm)).toBeGreaterThan(0.01);
      // The sole faces the wall in the stance: the ball and the heel at the same distance.
      const flat = frames.filter((_, i) => Math.abs(near[i]) < 0.01);
      expect(flat.length).toBeGreaterThan(10);
      for (const f of flat) {
        const [heel, ball] = sole(f, foot as 'L' | 'R');
        expect(Math.abs(x(heel) - x(ball))).toBeLessThan(0.03);
      }
      // A run, not a pose: the foot moves along the wall, both feet cycle, and nothing goes through it.
      const z = frames.map(f => f.pos[right ? J.FOOT_R : J.FOOT_L][2] - f.pos[J.PELVIS][2]);
      expect(spread(z)).toBeGreaterThan(0.4);
      expect(
        spread(frames.map(f => f.pos[right ? J.FOOT_L : J.FOOT_R][2] - f.pos[J.PELVIS][2])),
      ).toBeGreaterThan(0.4);
      for (const f of frames) {
        for (let j = 0; j < JOINTS; j++) {
          expect(x(f.pos[j])).toBeLessThan(0.4 + 0.01);
        }
      }
    },
  );

  it('slides on the back hip, the lead foot out ahead and a hand on the floor', () => {
    const { f } = hold({ mode: MODE.SLIDE, vz: -8 }, 120, p => (p.z -= 8 * DT));
    const floor = at.y;
    expect(f.pos[J.PELVIS][1] - floor).toBeLessThan(0.35);
    expect(f.pos[J.HEAD][1] - floor).toBeLessThan(0.95);
    // One hand rests on the floor behind the hip. Side-on, the trunk sits up more (2026-12-08), so
    // the wrist comes down to the floor at the arm's full reach.
    const [low, high] = [J.HAND_L, J.HAND_R].map(j => f.pos[j]).sort((a, b) => a[1] - b[1]);
    expect(low[1] - floor).toBeLessThan(0.08);
    expect(low[1] - floor).toBeGreaterThan(0);
    expect(low[2]).toBeGreaterThan(f.pos[J.PELVIS][2]);
    expect(high[1]).toBeGreaterThan(low[1] + 0.2);
    // The lead leg (the left, 2026-12-08) goes out ahead, low, and nothing sinks into the floor.
    // Its knee is bent up toward the eye as a free runner does's slide, so that the first person
    // sees it: the heel lands 0.45 m ahead of the pelvis at least, not a straight leg's 0.6.
    const lead = f.pos[J.FOOT_L];
    expect(f.pos[J.PELVIS][2] - lead[2]).toBeGreaterThan(0.45);
    expect(lead[1] - floor).toBeLessThan(0.3);
    for (let j = 0; j < JOINTS; j++) {
      expect(f.pos[j][1] - floor).toBeGreaterThan(-0.03);
    }
  });

  it('lies on the floor when down: knees give, then the body goes over, the head with it', () => {
    const { f, p } = hold({ down: 100 }, 120);
    const floor = p.y;
    for (let j = 0; j < JOINTS; j++) {
      expect(f.pos[j].every(Number.isFinite)).toBe(true);
      expect(f.pos[j][1] - floor).toBeGreaterThan(-0.03);
      expect(f.pos[j][1] - floor).toBeLessThan(0.5);
    }
    expect(f.pos[J.HEAD][1] - floor).toBeLessThan(0.4);
    // Stood up again a moment after the respawn.
    const { f: up } = hold({ down: 0 }, 120);
    expect(up.pos[J.HEAD][1] - floor).toBeGreaterThan(1.4);
  });

  it('keeps the knees giving before the body is over: half a second in, the pelvis is low but the head is not yet on the floor', () => {
    const g = createGait();
    const p = state({ id: 3, ...at, down: 100 });
    g.update(p, DT);
    // The first state of a player is its pose at once; follow the fall from the state before it.
    const q = state({ id: 3, ...at });
    const h = createGait();
    h.update(q, DT);
    for (let i = 0; i < 12; i++) {
      h.update(p, DT);
    }
    const early = solve(h.pose());
    expect(early.pos[J.PELVIS][1] - at.y).toBeLessThan(0.85);
    expect(early.pos[J.HEAD][1] - at.y).toBeGreaterThan(0.7);
  });

  it('keeps every bone its length in every move, the IK included', () => {
    const states: Partial<PlayerState>[] = [
      { mode: MODE.HANG, wall: 3, edge: 3 },
      { mode: MODE.CLIMB, wall: 2, edge: 3, y: 2.5 },
      { mode: MODE.WALLRUN, wall: 1, vz: -7 },
      { mode: MODE.WALLRUN, wall: 2, vz: -7, yaw: 1 },
      { mode: MODE.SLIDE, vz: -8 },
      { mode: MODE.AIR, vy: 5, vz: -6 },
      { mode: MODE.CROUCH, vz: -2 },
      { stun: 30 },
      { down: 100 },
      { down: 100, mode: MODE.CROUCH },
    ];
    for (const o of states) {
      const { f } = hold(o, 80, p => (p.z += (p.vz ?? 0) * DT));
      PARENT.forEach((up, j) => {
        if (up >= 0) {
          expect(Math.hypot(...sub(f.pos[j], f.pos[up]))).toBeCloseTo(Math.hypot(...REST[j]), 4);
        }
      });
    }
  });

  it('never produces a NaN or a stretched limb, in any mode, wall, ledge or timing', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 6; n++) {
      const g = createGait();
      const p = state({ id: n + 1 });
      for (let i = 0; i < 1500; i++) {
        if (i % 25 == 0) {
          Object.assign(p, {
            mode: Math.floor(rnd() * 7),
            wall: Math.floor(rnd() * 5),
            edge: rnd() < 0.2 ? 0 : p.y + rnd() * 3 - 0.5,
            yaw: rnd() * 7,
            vx: (rnd() - 0.5) * 20,
            vz: (rnd() - 0.5) * 20,
            vy: (rnd() - 0.5) * 12,
            stun: rnd() < 0.2 ? 30 : 0,
          });
        }
        p.x += p.vx * DT;
        p.z += p.vz * DT;
        p.y += p.vy * DT * 0.2;
        g.update(p, rnd() < 0.05 ? 0 : 1 / (20 + rnd() * 140));
        const f = solve(g.pose());
        for (let j = 0; j < JOINTS; j++) {
          expect(f.rot[j].every(Number.isFinite)).toBe(true);
          expect(Math.abs(Math.hypot(...f.rot[j]) - 1)).toBeLessThan(1e-4);
          expect(f.pos[j].every(Number.isFinite)).toBe(true);
          expect(Math.hypot(...sub(f.pos[j], [p.x, p.y, p.z]))).toBeLessThan(2.5);
        }
      }
    }
  }, 60_000);
});
