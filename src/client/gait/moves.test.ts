import { describe, expect, it } from 'vitest';
import { STUMBLE_DRAG, STUMBLE_KNOCK, STUMBLE_TICKS } from '../../shared/constants/movement';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { MOVE, MOVES } from './moves';
import { createGait } from './create';
import { SLIDE_TURN } from './data/slide';
import type { Vec3 } from '../mesh';
import { JOINT as J, JOINTS, solve, turn } from '../rig';
import {
  DT,
  state,
  sim,
  sub,
  dot,
  cross,
  mean,
  spread,
  yawOf,
  lean,
  roll,
} from '../../../test/gait';
import type { Frame } from '../../../test/gait';

describe('gait: the other moves', () => {
  /** From a stand to a move, then back: the poses relative to the runner. */
  const switchTo = (to: Partial<PlayerState>, hold = 1) => {
    const g = createGait();
    const p = state({ id: 4 });
    const drive = (q: PlayerState, t: number) =>
      Object.assign(q, t < 1 || t >= 1 + hold ? state({ id: 4 }) : to);
    return sim(g, p, 2 + hold, drive);
  };
  const local = (f: Frame, j: number) => sub(f.pos[j], f.at);
  const step = (a: Frame, b: Frame) =>
    Math.max(
      ...Array.from({ length: JOINTS }, (_, j) => Math.hypot(...sub(local(a, j), local(b, j)))),
    );

  const MOVES_TO: [string, Partial<PlayerState>][] = [
    ['air', { mode: MODE.AIR, vy: -3 }],
    ['rise', { mode: MODE.AIR, vy: 6 }],
    ['dash', { mode: MODE.AIR, dash: 59 }],
    ['wall run', { mode: MODE.WALLRUN, wall: 1 }],
    ['hang', { mode: MODE.HANG, wall: 4, edge: 2 }],
    ['climb', { mode: MODE.CLIMB, wall: 4, edge: 1.5 }],
    ['slide', { mode: MODE.SLIDE }],
    ['stumble', { stun: 40 }],
  ];

  it.each(MOVES_TO)('eases into %s and back with no pop', (_name, to) => {
    const frames = switchTo(to);
    const steps = frames.map((f, i) => (i ? step(f, frames[i - 1]) : 0));
    // 60 frames of standing, then the move: the first frame hardly moves, none jumps.
    expect(steps[60]).toBeLessThan(0.04);
    // The feet come in from the guard's spread: a hang draws them up 16 cm in a frame at most.
    expect(Math.max(...steps.slice(60))).toBeLessThan(0.17);
    // The changes of speed between frames are small too: no frame is a kink.
    const kink = steps.map((s, i) => (i > 1 ? Math.abs(s - steps[i - 1]) : 0));
    expect(Math.max(...kink)).toBeLessThan(0.08);
    // It reaches the pose and leaves it.
    expect(step(frames[60], frames[119])).toBeGreaterThan(0.3);
    expect(step(frames[0], frames[frames.length - 1])).toBeLessThan(0.03);
  });

  it('blends a run into the air and a landing into a run without a jump of the joints', () => {
    const g = createGait();
    const p = state({ vz: -6 });
    const frames = sim(g, p, 3, (q, t) => {
      Object.assign(
        q,
        t >= 1 && t < 1.6 ? { mode: MODE.AIR, vy: 3 - 10 * (t - 1) } : { mode: MODE.GROUND, vy: 0 },
      );
      q.y = t >= 1 && t < 1.6 ? 3 * (t - 1) - 5 * (t - 1) ** 2 : 0;
      q.z -= 6 * DT;
    });
    const steps = frames.map((f, i) => (i ? step(f, frames[i - 1]) : 0));
    const run = Math.max(...steps.slice(30, 55));
    // A sprinting leg moves up to 20 cm a frame; the switches add nothing beyond a few centimetres.
    expect(Math.max(...steps.slice(55))).toBeLessThan(run + 0.07);
    const kink = steps.map((s, i) => (i > 1 ? Math.abs(s - steps[i - 1]) : 0));
    expect(Math.max(...kink.slice(55))).toBeLessThan(Math.max(...kink.slice(30, 55)) + 0.07);
  });

  it('poses a wall on the left as the mirror of a wall on the right', () => {
    const wall = (side: number) => {
      const g = createGait();
      const p = state({ id: 9, vz: -6, mode: MODE.WALLRUN, wall: side });
      return sim(g, p, 3, q => (q.z -= 6 * DT)).pop()!;
    };
    const [r, l] = [wall(1), wall(2)];
    const pairs = [
      [J.HAND_R, J.HAND_L],
      [J.FOOT_R, J.FOOT_L],
      [J.SHIN_R, J.SHIN_L],
      [J.FOREARM_L, J.FOREARM_R],
    ];
    for (const [a, b] of pairs) {
      const [pa, pb] = [local(r, a), local(l, b)];
      expect(pa[0]).toBeCloseTo(-pb[0], 1);
      expect(pa[1]).toBeCloseTo(pb[1], 1);
      expect(pa[2]).toBeCloseTo(pb[2], 1);
    }
    expect(MOVES[MOVE.WALL_L][2]).toBeCloseTo(-MOVES[MOVE.WALL_R][2], 9);
  });

  it('leans away from the wall it runs along', () => {
    const wall = (side: number) => {
      const g = createGait();
      const p = state({ vz: -6, mode: MODE.WALLRUN, wall: side });
      return roll(sim(g, p, 3, q => (q.z -= 6 * DT)).pop()!);
    };
    expect(wall(1)).toBeLessThan(-0.1);
    expect(wall(2)).toBeGreaterThan(0.1);
  });

  it('faces the wall it hangs from, and the way it slides', () => {
    const g = createGait();
    const north = sim(g, state({ mode: MODE.HANG, wall: 4, edge: 2 }), 2, () => undefined).pop()!;
    expect(yawOf(north.rot[J.PELVIS])).toBeCloseTo(0, 1);
    const h = createGait();
    // A wall to the east (+x): the runner turns to face it, a quarter turn to the right.
    const east = sim(h, state({ mode: MODE.HANG, wall: 1, edge: 2 }), 2, () => undefined).pop()!;
    expect(yawOf(east.rot[J.PELVIS])).toBeCloseTo(-Math.PI / 2, 1);
    // Sliding forward while looking to the side: the body follows the velocity, the hips turned
    // side-on toward the folded leg (SLIDE_TURN) and the chest turned back to face the slide.
    const s = createGait();
    const side = sim(
      s,
      state({ mode: MODE.SLIDE, vx: -8, yaw: 0 }),
      2,
      q => (q.x -= 8 * DT),
    ).pop()!;
    // Tipped well back (a rounded back, 2026-12-08), the pelvis's forward points mostly up: its
    // heading is read off the line of its hips.
    const hips = turn(side.rot[J.PELVIS], [1, 0, 0]);
    const heading = Math.atan2(-hips[2], hips[0]);
    // The roll onto the hip goes into that reading too: the turn is there, about its size.
    const turned = (heading - Math.PI / 2) / SLIDE_TURN;
    expect(turned).toBeGreaterThan(0.6);
    expect(turned).toBeLessThan(1.4);
  });

  it('tucks on a double jump without a somersault (the user, 2026-11-08): the body stays upright', () => {
    const g = createGait();
    const p = state({ mode: MODE.AIR, vy: 3, y: 2, jumps: 1 });
    const frames = sim(g, p, 1.5, (q, t) => {
      q.y = 2 + 3 * t - 5 * t * t;
      q.vy = 3 - 10 * t;
      if (t >= 0.3 && q.jumps) {
        q.jumps = 0;
        q.vy += 6;
      }
    });
    const turned = frames.map(f =>
      Math.abs(
        Math.atan2(turn(f.rot[J.PELVIS], [0, 1, 0])[2], turn(f.rot[J.PELVIS], [0, 1, 0])[1]),
      ),
    );
    // Upright all through: no turn of the pelvis past what a jump's lean gives.
    expect(Math.max(...turned)).toBeLessThan(0.5);
  });

  it('starts over after a respawn: no easing across the jump', () => {
    const g = createGait();
    const p = state({ vz: -6 });
    sim(g, p, 2, q => (q.z -= 6 * DT));
    expect(g.steps).toBeGreaterThan(4);
    Object.assign(p, { x: 80, z: -50 });
    g.update(p, DT);
    expect(g.steps).toBe(0);
    const f = solve(g.pose());
    expect(Math.min(...[J.FOOT_L, J.FOOT_R].map(j => f.pos[j][1]))).toBeLessThan(0.15);
    expect(f.pos[J.PELVIS][1]).toBeGreaterThan(0.8);
  });
});

describe('gait: the poses of the other moves', () => {
  const frames = (
    to: Partial<PlayerState>,
    secs = 1.5,
    drive?: (p: PlayerState, t: number) => void,
  ) => sim(createGait(), state({ id: 2, ...to }), secs, drive ?? (() => undefined));
  const pelvis = (f: Frame) => f.pos[J.PELVIS][1] - f.at[1];

  it('takes off and rises with one knee driven up and the arms thrown up', () => {
    const f = frames({ mode: MODE.AIR, ground: false, vy: 6, vz: -6 }).pop()!;
    const [kl, kr] = [J.SHIN_L, J.SHIN_R].map(j => f.pos[j][1]);
    expect(Math.abs(kl - kr)).toBeGreaterThan(0.2);
    expect(Math.max(kl, kr)).toBeGreaterThan(f.pos[J.PELVIS][1] - 0.25);
    for (const j of [J.HAND_L, J.HAND_R]) {
      expect(f.pos[j][1]).toBeGreaterThan(f.pos[J.NECK][1]);
    }
  });

  it('falls with the legs reaching down and the arms out for balance', () => {
    const f = frames({ mode: MODE.AIR, ground: false, vy: -8, vz: -6 }).pop()!;
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(f.pos[J.PELVIS][1] - f.pos[j][1]).toBeGreaterThan(0.6);
    }
    for (const j of [J.HAND_L, J.HAND_R]) {
      expect(Math.abs(f.pos[j][0] - f.pos[J.PELVIS][0])).toBeGreaterThan(0.45);
      expect(Math.abs(f.pos[j][1] - f.pos[J.CHEST][1])).toBeLessThan(0.4);
    }
  });

  it('absorbs a landing by the knees and the trunk, deeper for a harder fall', () => {
    const land = (v: number) => {
      const g = createGait();
      const p = state({ id: 2, mode: MODE.AIR, ground: false, y: 3, vy: -v });
      const fs = sim(g, p, 1.5, (q, t) => {
        if (t < 0.4) {
          q.y = 3 - v * t;
        } else {
          Object.assign(q, { mode: MODE.GROUND, ground: true, y: 0, vy: 0 });
        }
      }).slice(24);
      return fs.reduce((a, b) => (pelvis(b) < pelvis(a) ? b : a));
    };
    const [soft, hard] = [land(5), land(14)];
    expect(pelvis(hard)).toBeLessThan(pelvis(soft) - 0.08);
    expect(pelvis(hard)).toBeLessThan(0.8);
    expect(lean(hard)).toBeGreaterThan(lean(soft));
    // The hands come forward of the hips to balance.
    expect(hard.pos[J.HAND_L][2]).toBeLessThan(hard.pos[J.PELVIS][2] - 0.15);
  });

  it('dashes in a lunge: the trunk low and forward, the arms swept back, the legs split', () => {
    const f = frames({ mode: MODE.AIR, ground: false, dash: 59, vz: -16 }, 1).pop()!;
    expect(lean(f)).toBeGreaterThan(0.6);
    for (const j of [J.HAND_L, J.HAND_R]) {
      expect(f.pos[j][2]).toBeGreaterThan(f.pos[J.PELVIS][2] + 0.05);
    }
    expect(Math.abs(f.pos[J.FOOT_L][2] - f.pos[J.FOOT_R][2])).toBeGreaterThan(0.5);
  });

  it('reels in a stumble with the arms flailing, and is upright again once it is over', () => {
    const fs = frames({ stun: 40, vz: -2 }, 0.8, (p, t) => (p.stun = Math.max(0, 40 - 60 * t)));
    // The hands swing against each other: the heights of the two differ and change sign.
    const diff = fs.slice(20, 40).map(f => f.pos[J.HAND_L][1] - f.pos[J.HAND_R][1]);
    expect(Math.max(...diff)).toBeGreaterThan(0.1);
    expect(Math.min(...diff)).toBeLessThan(-0.1);
    // Still again, the runner stands in its guard: leaning forward a little, not reeling.
    const end = frames({}, 3).pop()!;
    expect(lean(end)).toBeGreaterThan(0.05);
    expect(lean(end)).toBeLessThan(0.25);
  });

  describe('a knock', () => {
    /**
     * A runner who looks along `yaw`, thrown (right, back) of it at the speed of a tackle, slowing at
     * the stumble's drag. `lean` is the neck's offset from the pelvis along the push and across it.
     */
    const knocked = (right: number, back: number, yaw = 0, secs = 2) => {
      const u: Vec3 = [
        right * Math.cos(yaw) + back * Math.sin(yaw),
        0,
        back * Math.cos(yaw) - right * Math.sin(yaw),
      ];
      const g = createGait();
      const fs = sim(g, state({ id: 2, yaw }), secs, (q, t) => {
        const s = t < 0.5 ? STUMBLE_KNOCK - STUMBLE_DRAG * t : 0;
        [q.vx, q.vz] = [u[0] * s, u[2] * s];
        q.x += q.vx * DT;
        q.z += q.vz * DT;
        q.stun = Math.max(0, STUMBLE_TICKS - 60 * t);
      });
      const lean = (f: Frame): [number, number] => {
        const d = sub(f.pos[J.NECK], f.pos[J.PELVIS]);
        return [dot(d, u), dot(d, cross(u, [0, 1, 0]))];
      };
      return { fs, g, u, lean };
    };

    it.each([
      ['from behind: ahead of the pelvis', 0, -1, 0],
      ['from the front: behind it', 0, 1, 0],
      ['from the left: to the right', 1, 0, 0],
      ['from the right: to the left', -1, 0, 0],
      ['from behind, looking the other way', 0, -1, 2.2],
      ['from the right, looking the other way', -1, 0, 2.2],
    ])('throws the chest along the push, %s', (_n, right, back, yaw) => {
      const { fs, lean } = knocked(right, back, yaw);
      const [along, across] = lean(fs[18]);
      expect(along).toBeGreaterThan(0.1);
      expect(Math.abs(across)).toBeLessThan(0.06);
    });

    it('comes in with the hit, and eases out as the knock slides away and the stun ends', () => {
      const { fs, lean } = knocked(0, -1);
      const a = fs.map(f => lean(f)[0]);
      // Fast: most of the lean is there 0.1 s in, and the peak a little later.
      expect(a[6]).toBeGreaterThan(0.08);
      const peak = Math.max(...a);
      expect(peak).toBeGreaterThan(0.14);
      expect(a.indexOf(peak)).toBeLessThan(24);
      // Out again with the knock, and back in the guard before the stun is over.
      // The same runner (its own tilt) left standing: the neck ahead of the pelvis in its guard.
      const still = sim(createGait(), state({ id: 2 }), 2, () => {}).at(-1)!;
      const guard = -sub(still.pos[J.NECK], still.pos[J.PELVIS])[2];
      expect(a[36] - guard).toBeLessThan((peak - guard) * 0.5);
      expect(Math.abs(a[48] - guard)).toBeLessThan(0.03);
      expect(Math.abs(a[a.length - 1] - guard)).toBeLessThan(0.03);
    });

    it('never pops: no joint jumps between two frames, whichever way it is thrown', () => {
      const local = (f: Frame) => f.pos.map(q => sub(q, f.at));
      for (const [right, back] of [
        [0, -1],
        [0, 1],
        [1, 0],
      ]) {
        // The first frames are the gait settling in from nothing.
        const poses = knocked(right, back).fs.slice(10).map(local);
        const steps = poses
          .slice(1)
          .map((a, i) => Math.max(...a.map((q, j) => Math.hypot(...sub(q, poses[i][j])))));
        expect(Math.max(...steps)).toBeLessThan(0.25);
        const kinks = steps.slice(1).map((s, i) => Math.abs(s - steps[i]));
        expect(Math.max(...kinks)).toBeLessThan(0.15);
      }
    });

    it('takes catching steps along the push, not a frozen stance', () => {
      for (const [right, back] of [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
      ]) {
        const { fs, g, u } = knocked(right, back);
        expect(g.steps).toBeGreaterThanOrEqual(3);
        // Each foot goes along the push relative to the pelvis, and comes back under it.
        for (const j of [J.FOOT_L, J.FOOT_R]) {
          const along = fs.slice(0, 40).map(f => dot(sub(f.pos[j], f.pos[J.PELVIS]), u));
          expect(spread(along)).toBeGreaterThan(0.25);
        }
      }
    });
  });

  it('walks crouched: low, the trunk forward, the hands ready in front', () => {
    const fs = frames({ mode: MODE.CROUCH, vz: -2.2 }, 3, p => (p.z -= 2.2 * DT));
    const f = fs[fs.length - 1];
    expect(pelvis(f)).toBeLessThan(0.75);
    expect(lean(f)).toBeGreaterThan(0.2);
    // Over a stride: the arms swing a little about it.
    for (const j of [J.HAND_L, J.HAND_R]) {
      expect(mean(fs.slice(-40).map(h => h.pos[j][2] - h.pos[J.PELVIS][2]))).toBeLessThan(-0.2);
    }
  });
});
