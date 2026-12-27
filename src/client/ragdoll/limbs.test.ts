// The marine without armour, in his uniform.
import { fatigues as body, fatiguesCut as cut, fatiguesTrunk as trunk } from '../fatigues/fatigues';
import { cigar } from '../soldier/cigar';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pouch } from '../soldier/pouch';
import { STILL } from '../../shared/physics';
import { EXEC } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { LIMB, TEX } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { hands } from '../body/hands';
import { LIMP, fall, ground, sever } from './limbs';
import { STRIDE } from '../mesh';
import { JOINT as J, rest, solve, turn } from '../rig';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { force } from '../glory/moves';
import type { Runner } from '../soldier/types';

const DT = 1 / 60;
const LIMBS = [LIMB.HEAD, LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R];
const man = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});
const tracer = () => ({ shock: vi.fn(), spit: vi.fn() });

/** A runner standing for a second, then down with `limb` cut off for `n` frames. */
const felled = (limb: number, n: number, t = tracer(), o: Partial<PlayerState> = {}) => {
  const book = new Map<number, Runner>();
  for (let i = 0; i < 60; i++) {
    animate(book, [man(o)], DT, undefined, t);
  }
  for (let i = 0; i < n; i++) {
    animate(book, [man({ ...o, down: 300 - i, hp: 0, lost: limb })], DT, undefined, t);
  }
  return book;
};
const drawn = (r: Runner, lod = 1) => {
  const v: number[] = [];
  soldier(v, r, [0.1, 0.8, 0.2], lod);
  return v;
};
const ys = (v: number[]) => v.filter((_, i) => i % STRIDE == 1);
/** The vertices of a near runner's hands closed `curls`, but the hand `skip`. */
const fingers = (curls: number[], skip = -1) => {
  const v: number[] = [];
  hands(v, solve(rest()), 0, curls, [1, 1, 1], [1, 1, 1], {}, true, skip);
  return v.length / STRIDE;
};

describe('a limb cut off', () => {
  it('draws the body without the limb and the limb as a piece, both faces glowing', () => {
    for (const limb of LIMBS) {
      const r = felled(limb, 1).get(1)!;
      expect(r.cut?.limb).toBe(limb);
      const v = drawn(r);
      const [rest, piece] = cut(1, limb);
      // The hands on the body, and the one on an arm cut off.
      const [own, other] =
        limb == LIMB.ARM_L
          ? [J.HAND_L, J.HAND_R]
          : limb == LIMB.ARM_R
            ? [J.HAND_R, J.HAND_L]
            : [-1, -1];
      const held = fingers(r.curls, own) + (own < 0 ? 0 : fingers([LIMP, LIMP], other));
      expect(v.length / STRIDE).toBe(rest.t.length + piece.t.length + held);
      expect(v.filter((x, i) => i % STRIDE == 8 && x == -2).length).toBeGreaterThan(20);
    }
  });

  it('leaves in the pose of the cut, the two faces together, then flies off', () => {
    const r = felled(LIMB.ARM_R, 1).get(1)!;
    const stump = r.cut!.at;
    drawn(r);
    // The stump's face on the body is where the piece's face started.
    expect(Math.hypot(...r.cut!.at.map((x, i) => x - stump[i]))).toBeLessThan(0.05);
    const at = [...r.cut!.p];
    for (let i = 0; i < 12; i++) {
      fall(r.cut!, DT, () => -10);
    }
    expect(r.cut!.p[1]).toBeGreaterThan(at[1]);
    // Out to the runner's right (+x at yaw 0).
    expect(r.cut!.p[0]).toBeGreaterThan(at[0] + 0.1);
  });

  it('bursts in sparks at the cut, and the stump spits for about a second', () => {
    const t = tracer();
    felled(LIMB.HEAD, 120, t);
    expect(t.shock).toHaveBeenCalledTimes(1);
    expect(t.spit.mock.calls.length).toBeGreaterThan(6);
    expect(t.spit.mock.calls.length).toBeLessThan(20);
    const n = t.spit.mock.calls.length;
    felled(LIMB.HEAD, 240, t);
    expect(t.spit.mock.calls.length - n).toBe(n);
  });

  it('falls, bounces and comes to rest on the floor, lying down', () => {
    for (const limb of LIMBS) {
      const c = sever(limb, solve(rest([0, 1, 0])), man({ y: 1 }));
      let top = 0;
      let lowest = 9;
      for (let i = 0; i < 240; i++) {
        fall(c, DT, () => 1);
        top = Math.max(top, c.p[1]);
        lowest = Math.min(lowest, ...c.pts.map(p => c.p[1] + turn(c.q, p)[1]));
      }
      expect(top).toBeGreaterThan(1.3);
      expect(lowest).toBeGreaterThan(0.99);
      expect(Math.hypot(...c.v)).toBeLessThan(0.05);
      expect(Math.hypot(...c.w)).toBeLessThan(0.3);
      expect(Math.min(...c.pts.map(p => c.p[1] + turn(c.q, p)[1]))).toBeCloseTo(1, 3);
      // An arm or a leg lies along the roof, not on its end.
      if (limb != LIMB.HEAD) {
        expect(Math.abs(turn(c.q, c.long)[1])).toBeLessThan(0.3);
      }
      // Within a couple of metres of where it was cut.
      expect(Math.hypot(c.p[0], c.p[2])).toBeLessThan(2.5);
    }
  });

  it('lands on the roof under it in the world, and falls on past its edge', () => {
    const world = build({
      brushes: [{ min: [-2, 0, -2], max: [2, 3, 2], top: TEX.TILE, side: TEX.BRICK }],
      teams: [
        { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
        { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
      ],
      floor: -20,
      sun: { dir: [0, 1, 0], color: [1, 1, 1] },
      sky: [
        [0, 0, 0],
        [0, 0, 0],
      ],
    });
    const floor = ground(world, 3);
    expect(floor(0, 4, 0)).toBeCloseTo(3, 5);
    expect(floor(5, 4, 0)).toBe(-Infinity);
    const c = sever(LIMB.LEG_L, solve(rest([0, 3, 0])), man({ x: 0, y: 3, z: 0 }));
    for (let i = 0; i < 240; i++) {
      fall(c, DT, floor);
    }
    expect(Math.min(...c.pts.map(p => c.p[1] + turn(c.q, p)[1]))).toBeCloseTo(3, 2);
    // Cut at the edge, the left leg goes over it (-x at yaw 0).
    const off = sever(LIMB.LEG_L, solve(rest([-1.9, 3, 0])), man({ x: -1.9, y: 3, z: 0 }));
    for (let i = 0; i < 120; i++) {
      fall(off, DT, floor);
    }
    expect(off.p[1]).toBeLessThan(-5);
  });

  it('sinks with the body for its last half second', () => {
    const book = felled(LIMB.LEG_R, 200);
    const r = book.get(1)!;
    const before = Math.min(...ys(drawn(r).slice(-cut(1, LIMB.LEG_R)[1].t.length * STRIDE)));
    animate(book, [man({ down: 1, hp: 0, lost: LIMB.LEG_R })], DT);
    const after = Math.min(...ys(drawn(r).slice(-cut(1, LIMB.LEG_R)[1].t.length * STRIDE)));
    expect(before - after).toBeGreaterThan(0.4);
  });

  it('shows a runner first seen down lying by its limb, with no sparks', () => {
    const t = tracer();
    const book = new Map<number, Runner>();
    animate(book, [man({ down: 200, hp: 0, lost: LIMB.ARM_L })], DT, undefined, t);
    const c = book.get(1)!.cut!;
    expect(c.limb).toBe(LIMB.ARM_L);
    expect(Math.hypot(...c.v)).toBeLessThan(0.05);
    expect(Math.min(...c.pts.map(p => c.p[1] + turn(c.q, p)[1]))).toBeCloseTo(1, 2);
    expect(t.shock).not.toHaveBeenCalled();
    expect(t.spit).not.toHaveBeenCalled();
  });

  it('draws a head a xeno ate as the head cut off, with no piece, no sparks and a raw neck', () => {
    const t = tracer();
    const r = felled(LIMB.EATEN, 120, t).get(1)!;
    expect([r.cut?.limb, r.cut?.eaten]).toEqual([LIMB.HEAD, true]);
    expect([t.shock.mock.calls.length, t.spit.mock.calls.length]).toEqual([0, 0]);
    const v = drawn(r);
    expect(v.length / STRIDE).toBe(cut(1, LIMB.HEAD)[0].t.length + fingers(r.curls));
    // Its face unlit but dark red, where a katana's cut glows orange.
    const reds = (w: number[]) => w.filter((_, i) => i % STRIDE == 6 && w[i + 2] == -2);
    expect(reds(v).length).toBeGreaterThan(10);
    expect(Math.max(...reds(v))).toBeLessThan(0.5);
    expect(Math.max(...reds(drawn(felled(LIMB.HEAD, 1).get(1)!)))).toBeGreaterThan(2);
  });

  it('cuts a trophy raw, any other head taken by the same blade glowing (the user, 2026-12-27)', () => {
    const glow = (r: Runner) => {
      const v = drawn(r);
      return Math.max(...v.filter((_, i) => i % STRIDE == 6 && v[i + 2] == -2));
    };
    const t = tracer();
    const r = felled(LIMB.HEAD, 0, t).get(1)!;
    const book = new Map([[1, r]]);
    const down = () =>
      animate(book, [man({ down: 300, hp: 0, lost: LIMB.HEAD })], DT, undefined, t);
    // As his killer's own view hands it over (Renderer.pin()).
    [r.pinned, r.trophy] = [[0, 0], { at: [0, 1.6, 0], q: [0, 0, 0, 1] }];
    down();
    expect(r.cut?.raw).toBe(true);
    // The body's stump and the head's underside, both; no sparks at the lens.
    expect(glow(r)).toBeLessThan(0.5);
    expect([t.shock.mock.calls.length, t.spit.mock.calls.length]).toEqual([0, 0]);
    // Let go of, it stays raw.
    r.trophy = undefined;
    down();
    expect(glow(r)).toBeLessThan(0.5);
    expect(glow(felled(LIMB.HEAD, 2).get(1)!)).toBeGreaterThan(2);
  });

  it('is forgotten when the runner is up again or leaves, and never made by a shot', () => {
    const book = felled(LIMB.HEAD, 30);
    animate(book, [man({ down: 0 })], DT);
    expect(book.get(1)!.cut).toBeUndefined();
    // The whole body again, the pouch on its hip and the cigar in his mouth.
    const bag: number[] = [];
    pouch(bag, [0, 0, 0], [0, 0, 0, 1]);
    cigar(bag, [0, 0, 0], [0, 0, 0, 1], false);
    const r = book.get(1)!;
    expect(drawn(r).length / STRIDE).toBe(
      body(1).t.length + bag.length / STRIDE + fingers(r.curls),
    );
    const gone = felled(LIMB.HEAD, 30);
    animate(gone, [], DT);
    expect(gone.size).toBe(0);
    const shot = felled(LIMB.NONE, 30);
    expect(shot.get(1)!.cut).toBeUndefined();
  });
});

describe('the head of a man the fists executed (glory/)', () => {
  afterEach(() => force());
  /** The victim of the move `name`, `n` frames after the kill, his head told burst. */
  const executed = (name: string, n: number) => {
    force(name);
    const book = new Map<number, Runner>();
    const two = (mine: Partial<PlayerState>, his: Partial<PlayerState>) => [
      man({ id: 2, z: -3 + 0.85, foe: 1, ...mine }),
      man({ foe: 2, yaw: Math.PI, ...his }),
    ];
    for (let e = 0; e < EXEC.TICKS; e++) {
      const lock = EXEC.TICKS - e;
      const both = two({ lock, exec: EXEC.KILLER }, { lock, exec: EXEC.VICTIM });
      animate(book, both, DT, undefined, tracer());
    }
    for (let i = 0; i < n; i++) {
      const dead = two({ foe: 0 }, { foe: 0, down: 300 - i, hp: 0, lost: LIMB.BURST });
      animate(book, dead, DT, undefined, tracer());
    }
    return book.get(1)!;
  };

  it('stays on, turned round, from the twist until the body is gone', () => {
    for (const n of [1, 4, 60, 290]) {
      const r = executed('twist', n);
      expect(r.whole, `${n} frames after`).toBe(true);
      expect(r.cut, `${n} frames after`).toBeUndefined();
    }
  });

  it('bursts at the kick', () => {
    for (const n of [1, 60]) {
      expect(executed('kick', n).cut?.limb).toBe(LIMB.HEAD);
    }
  });
});

describe('a Hunter’s kill (PlayerState.shred, the user 2026-11-29)', () => {
  const ARMS_LEGS = [LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R];
  const gory = () => ({ ...tracer(), gore: vi.fn() });

  it('leaves a trunk with no head, arm or leg, each stump closed by its own face', () => {
    const [t, b] = [trunk(1), body(1)];
    expect(t.l!.every(l => l == LIMB.NONE)).toBe(true);
    const of = (limb: number) => b.l!.filter(l => l == limb).length;
    // The trunk's own triangles, and one cap per stump as large as the piece's.
    const caps = LIMBS.map(limb => cut(1, limb)[1].t.length / 3 - of(limb));
    expect(t.t.length / 3).toBe(of(LIMB.NONE) + caps.reduce((x, y) => x + y));
  });

  it('throws the head and the four limbs off the harpoon’s kill, each in sparks, the hands limp on the arms', () => {
    const t = gory();
    const r = felled(LIMB.HEAD, 1, t, { shred: true }).get(1)!;
    expect(r.cut?.limb).toBe(LIMB.HEAD);
    expect(r.rest?.map(c => c.limb)).toEqual(ARMS_LEGS);
    expect(t.shock).toHaveBeenCalledTimes(5);
    const pieces = LIMBS.map(limb => cut(1, limb)[1].t.length).reduce((x, y) => x + y);
    // The hands went with the arms, limp on them, none on the trunk.
    expect(drawn(r).length / STRIDE).toBe(trunk(1).t.length + pieces + fingers([LIMP, LIMP]));
  });

  it('bursts them in blood off the pistol’s or the cannon’s: the trunk alone', () => {
    const t = gory();
    const r = felled(LIMB.BURST, 1, t, { shred: true }).get(1)!;
    expect([r.cut!, ...r.rest!].every(c => c.eaten)).toBe(true);
    expect(t.gore).toHaveBeenCalledTimes(5);
    expect(t.shock).not.toHaveBeenCalled();
    expect(drawn(r).length / STRIDE).toBe(trunk(1).t.length);
  });
});

describe('a xeno’s limb cut off', () => {
  const xeno = (lost: number) => {
    const book = new Map<number, Runner>();
    const looks = new Map([[1, { role: ROLE.XENO }]]);
    for (let i = 0; i < 3; i++) {
      animate(
        book,
        [man({ down: 300 - i, hp: 0, lost })],
        DT,
        undefined,
        tracer(),
        [],
        undefined,
        looks,
      );
    }
    return book.get(1)!;
  };

  it('keeps no skinned piece to throw, only the place of the stump', () => {
    for (const lost of [LIMB.ARM_L, LIMB.LEG_R, LIMB.HEAD, LIMB.BURST]) {
      const r = xeno(lost);
      expect(r.cut?.pts.length, `lost ${lost}`).toBe(0);
      expect(r.cut?.eaten).toBe(true);
      expect(Math.hypot(r.cut!.p[0] - 5, r.cut!.p[1] - 1.5, r.cut!.p[2] + 3)).toBeLessThan(2);
    }
  });

  it('keeps none either for a human head burst or eaten, which is never drawn', () => {
    for (const lost of [LIMB.BURST, LIMB.EATEN]) {
      const { cut } = felled(lost, 2).get(1)!;
      expect(cut!.eaten).toBe(true);
      expect(cut!.pts.length, `lost ${lost}`).toBe(0);
    }
  });

  it('still gives a human katana cut a piece of points', () => {
    expect(felled(LIMB.ARM_L, 2).get(1)!.cut!.pts.length).toBeGreaterThan(0);
  });
});
