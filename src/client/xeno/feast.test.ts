import { describe, expect, it } from 'vitest';
import { CUTS, EXEC, GLORY_DASH, GLORY_TICKS } from '../../shared/constants';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { CUT, LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { BITE, inv } from '../body';
import {
  EXECUTE,
  FEAST,
  PUMMEL,
  chew,
  clutched,
  crouch,
  eating,
  kneel,
  lunge,
  kneeling,
  mounted,
  pummel,
  pummeling,
  seize,
  raised,
  swaying,
  topple,
  toppled,
} from './feast';
import { KILLCAM } from '../killcam';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, rest, solve, turn } from '../rig';
import { animate, grasp, stance } from '../soldier';
import type { Runner } from '../soldier';

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const PREY: Vec3 = [0, 0, -1];
/** The xenomorph at the origin facing a little off its prey a metre ahead (-z). */
const xeno = () => ({ ...rest([0, 0, 0], 0.3), hips: [0, -0.1, 0] as Vec3 });

describe('the xenomorph on its prey (mounted())', () => {
  it('stays on its feet through its dash, leaps after it and is on him for the bite', () => {
    const at = (e: number) => mounted(GLORY_TICKS - e);
    expect(at(0)).toBe(0);
    expect(at(GLORY_DASH - 3)).toBe(0);
    expect(at(FEAST.LEAP[0] + FEAST.LEAP[1] / 2)).toBeGreaterThan(0.2);
    expect(at(FEAST.LEAP[0] + FEAST.LEAP[1] / 2)).toBeLessThan(0.8);
    // On him before it draws its head back for the bite (devour()).
    expect(at(BITE[0])).toBe(1);
    expect(mounted(1)).toBe(1);
    for (let k = GLORY_TICKS; k > 0; k--) {
      expect(mounted(k - 1)).toBeGreaterThanOrEqual(mounted(k));
    }
  });
});

describe('seize()', () => {
  it('leaves the pose as it is off him', () => {
    const p = xeno();
    expect(seize(p, PREY, 0)).toBe(p);
  });

  it('turns it to him, up on him a little, its feet on the front of his thighs', () => {
    const p = xeno();
    const q = seize(p, PREY, 1);
    // Facing him: forward(yaw) is (-sin yaw, -cos yaw), and he is along -z.
    expect(Math.sin(q.yaw)).toBeCloseTo(0, 6);
    expect(Math.cos(q.yaw)).toBeCloseTo(1, 6);
    const s = solve(q);
    const pelvis = s.pos[J.PELVIS];
    expect(Math.hypot(pelvis[0] - PREY[0], pelvis[2] - PREY[2])).toBeCloseTo(FEAST.CLING, 6);
    expect(pelvis[2]).toBeGreaterThan(PREY[2]);
    expect(pelvis[1]).toBeGreaterThan(solve(p).pos[J.PELVIS][1] + FEAST.LIFT - 0.05);
    const [fx, ft, fy] = FEAST.FEET;
    expect(dist(s.pos[J.FOOT_L], [-fx, fy, -1 + ft])).toBeLessThan(0.02);
    expect(dist(s.pos[J.FOOT_R], [fx, fy, -1 + ft])).toBeLessThan(0.02);
    // Its knees bent as a knee bends: forward, toward him, ahead of the line from its hip to its foot.
    for (const [hip, knee, foot] of [
      [J.THIGH_L, J.SHIN_L, J.FOOT_L],
      [J.THIGH_R, J.SHIN_R, J.FOOT_R],
    ]) {
      const mid = [0, 1, 2].map(i => (s.pos[hip][i] + s.pos[foot][i]) / 2);
      expect(s.pos[knee][2]).toBeLessThan(mid[2]);
    }
  });
});

describe('clutched()', () => {
  it('turns him to it, bent back and sunk, his feet where they were, his arms raised against it', () => {
    const p = rest([0, 0, -1], 2);
    const before = solve(p);
    const q = clutched(p, [0, 0, 0], 1);
    // Facing the xenomorph along +z.
    expect(Math.sin(q.yaw)).toBeCloseTo(0, 6);
    expect(Math.cos(q.yaw)).toBeCloseTo(-1, 6);
    const s = solve(q);
    expect(s.pos[J.PELVIS][1]).toBeCloseTo(before.pos[J.PELVIS][1] - FEAST.SINK, 6);
    // His feet stay where they stood, though he turned on them.
    const feet = solve({ ...p, yaw: q.yaw });
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(dist(s.pos[j], feet.pos[j])).toBeLessThan(0.01);
    }
    // Bent back: his head behind his pelvis, away from it.
    expect(s.pos[J.HEAD][2]).toBeLessThan(s.pos[J.PELVIS][2] - 0.1);
    // His hands raised over his shoulders, out toward it (+z), at its neck and chest.
    const [px, pt, py] = FEAST.PUSH;
    for (const [arm, hand, side] of [
      [J.ARM_L, J.HAND_L, 1],
      [J.ARM_R, J.HAND_R, -1],
    ]) {
      expect(s.pos[hand][1]).toBeGreaterThan(s.pos[arm][1] + 0.15);
      expect(s.pos[hand][2]).toBeGreaterThan(s.pos[arm][2] + 0.2);
      // Facing +z, his right is -x.
      expect(dist(s.pos[hand], [side * px, py, -1 + pt])).toBeLessThan(0.2);
    }
  });

  it('claws at it with both hands, each its own way, up and down and across', () => {
    const p = rest([0, 0, -1], 2);
    const ts = Array.from({ length: 60 }, (_, i) => i / 60);
    const hands = ts.map(t => solve(clutched(p, [0, 0, 0], 1, t)));
    for (const h of [J.HAND_L, J.HAND_R]) {
      for (const k of [0, 1]) {
        const v = hands.map(s => s.pos[h][k]);
        expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(0.05);
      }
    }
    // Not together: the two hands' heights apart at some time.
    expect(
      Math.max(...hands.map(s => Math.abs(s.pos[J.HAND_L][1] - s.pos[J.HAND_R][1]))),
    ).toBeGreaterThan(0.06);
  });

  it('puts his hands on its belly as drawn, and shoves by pulling back off it, never into it', () => {
    const p = rest([0, 0, -1], 2);
    // Its belly 0.5 m toward it (+z), at the height of his chest.
    const bust: Vec3 = [0, 1.35, -0.5];
    const [, out] = FEAST.HOLD;
    for (let k = 0; k < 60; k++) {
      const s = solve(clutched(p, [0, 0, 0], 1, k / 60, bust));
      for (const h of [J.HAND_L, J.HAND_R]) {
        // Off its middle toward him by its chest's radius at least, and on it.
        expect(bust[2] - s.pos[h][2]).toBeGreaterThan(out - 1e-6);
        expect(bust[2] - s.pos[h][2]).toBeLessThan(out + FEAST.STRUGGLE[2] + 0.01);
        expect(Math.abs(s.pos[h][1] - bust[1])).toBeLessThan(0.1);
      }
    }
  });
});

describe('his panic', () => {
  it('throws his head about every way, his feet where they stand', () => {
    const p = rest([0, 0, -1], 0);
    const at = (t: number) => solve(clutched(p, [0, 0, 0], 1, t));
    const a = at(0);
    const ts = Array.from({ length: 60 }, (_, i) => i / 30);
    const looks = ts.map(t => {
      const s = at(t);
      const q = s.rot[J.HEAD];
      // Where the top of his head points, from his neck.
      return [2 * (q[0] * q[1] + q[3] * q[2]), 2 * (q[1] * q[2] - q[3] * q[0])];
    });
    // Side to side and back and forth, well apart on each.
    for (const k of [0, 1]) {
      const v = looks.map(l => l[k]);
      expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(0.3);
    }
    // His feet stay where they stand however he fights.
    for (const t of ts) {
      const s = at(t);
      for (const j of [J.FOOT_L, J.FOOT_R]) {
        expect(dist(s.pos[j], a.pos[j])).toBeLessThan(0.01);
      }
    }
  });

  it('fights it with his body: his chest twists and his hands shove, and he jerks back as it seizes him', () => {
    const p = rest([0, 0, -1], 0);
    const ts = Array.from({ length: 60 }, (_, i) => i / 30);
    const chest = ts.map(t => solve(clutched(p, [0, 0, 0], 1, t)).pos[J.ARM_R][2]);
    expect(Math.max(...chest) - Math.min(...chest)).toBeGreaterThan(0.05);
    const hand = ts.map(t => solve(clutched(p, [0, 0, 0], 1, t)).pos[J.HAND_R][2]);
    expect(Math.max(...hand) - Math.min(...hand)).toBeGreaterThan(0.04);
    // Halfway through its lunge his head is further back than the bend alone would put it (he faces it already).
    const facing = rest([0, 0, -1], Math.PI);
    const head = (m: number) => solve(clutched(facing, [0, 0, 0], m, 0)).pos[J.NECK][2];
    expect(head(0.5)).toBeLessThan(head(0) + (head(1) - head(0)) / 2 - 0.03);
  });
});

describe('its eating', () => {
  it('starts with its strike, and fades as it lets go of him', () => {
    expect(eating(GLORY_TICKS - BITE[1] + 1, 1)).toBe(0);
    expect(eating(GLORY_TICKS - BITE[1], 1)).toBe(1);
    expect(eating(1, 1)).toBe(1);
    expect(eating(0, 0.4)).toBe(0.4);
    expect(eating(0, 0)).toBe(0);
  });

  it('shakes its head left and right, CHEW[1] times a second, not up and down', () => {
    const p = xeno();
    expect(chew(p, 0, 1)).toBe(p);
    // Where its head looks: left and right, not up and down.
    const look = (t: number) => turn(solve(chew(p, 1, t)).rot[J.HEAD], [0, 0, -1]);
    const ts = Array.from({ length: 40 }, (_, i) => i / 120);
    const [xs, ys] = [0, 1].map(k => ts.map(t => look(t)[k]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.4);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.05);
    const tip = (t: number) => look(t)[0];
    // Back where it was a full shake later.
    expect(tip(0.1 + 1 / FEAST.CHEW[1])).toBeCloseTo(tip(0.1), 6);
    expect(Math.abs(tip(0.1 + 0.5 / FEAST.CHEW[1]) - tip(0.1))).toBeGreaterThan(0.1);
  });
});

describe('a glory kill drawn', () => {
  const XENO = 1;
  const PREY_ID = 2;
  const looks = new Map([
    [XENO, { role: ROLE.XENO }],
    [PREY_ID, { role: ROLE.MARINE }],
  ]);
  const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
    id,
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
  let drops = 0;
  let bursts = 0;
  const thighs: Vec3[] = [];
  const tracer = {
    shock() {},
    spit() {},
    gore(at: Vec3, n: number) {
      // His thighs' (FEAST.GRIP), else his head's.
      if (Math.abs(at[1] - FEAST.GRIP[2]) < 1e-9) {
        thighs.push(at);
        return;
      }
      drops += n;
      bursts += +(n >= FEAST.GORE[1]);
    },
  };
  const frames = (book: Map<number, Runner>, ps: PlayerState[], n: number) => {
    for (let k = 0; k < n; k++) {
      animate(book, ps, 1 / 60, undefined, tracer, undefined, undefined, looks);
    }
  };

  it('puts the xenomorph up on its prey while locked, then lets go of him over DROP', () => {
    const book = new Map();
    const free = [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI })];
    frames(book, free, 2);
    const low = stance(book.get(XENO)).s.pos[J.PELVIS][1];
    // In its guard the hips sit a little behind the feet.
    const back = stance(book.get(XENO)).s.pos[J.PELVIS][2];
    const locked = [
      state(XENO, { lock: 30, foe: PREY_ID }),
      state(PREY_ID, { z: -1, yaw: Math.PI, lock: 30, foe: XENO }),
    ];
    frames(book, locked, 2);
    // Locked before its strike: no blood from his head yet; from his thighs, where its feet grip
    // them, both of them, on each side of him (at z = -1).
    expect(drops).toBe(0);
    expect(thighs.length).toBeGreaterThan(0);
    frames(book, locked, 60);
    expect(thighs.length).toBeGreaterThan(FEAST.GRIP[0] * 0.9);
    expect(thighs.length).toBeLessThan(FEAST.GRIP[0] * 1.1 + 2);
    expect(new Set(thighs.map(t => Math.sign(t[0])))).toEqual(new Set([-1, 1]));
    thighs.forEach(t => expect([Math.abs(t[0]), t[2]]).toEqual([FEAST.GRIP[1], -1]));
    expect(book.get(XENO).mount).toBe(1);
    expect(book.get(PREY_ID).mount).toBe(1);
    const on = stance(book.get(XENO)).s;
    // Up on him: its claws over his shoulders, its head over his.
    const [cx, ct, cy] = FEAST.CLAWS;
    expect(dist(on.pos[J.HAND_L], [-cx, cy, -1 + ct])).toBeLessThan(0.02);
    expect(dist(on.pos[J.HAND_R], [cx, cy, -1 + ct])).toBeLessThan(0.02);
    const his = stance(book.get(PREY_ID)).s.pos[J.HEAD];
    expect(on.pos[J.HEAD][1]).toBeGreaterThan(his[1] + 0.2);
    expect(Math.hypot(on.pos[J.HEAD][0] - his[0], on.pos[J.HEAD][2] - his[2])).toBeLessThan(0.4);
    // Its bite: his blood spurts from his head, some FEAST.GORE[0] drops a second.
    const biting = locked.map(q => ({ ...q, lock: 3 }));
    frames(book, biting, 60);
    expect(drops).toBeGreaterThan(FEAST.GORE[0] * 0.9);
    expect(drops).toBeLessThan(FEAST.GORE[0] * 1.1);
    expect(bursts).toBe(0);
    // The kill: both free, he goes down; it is still on him a moment, then off.
    const after = [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI, down: 100 })];
    frames(book, after, Math.round((FEAST.DROP / 2) * 60));
    // A burst as his head goes.
    expect(bursts).toBe(1);
    expect(book.get(XENO).mount).toBeGreaterThan(0.3);
    expect(book.get(XENO).mount).toBeLessThan(0.7);
    frames(book, after, Math.round((FEAST.DROP / 2) * 60) + 2);
    expect(book.get(XENO).mount).toBe(0);
    expect(stance(book.get(XENO)).s.pos[J.PELVIS][1]).toBeCloseTo(low, 1);
    expect(stance(book.get(XENO)).s.pos[J.PELVIS][2]).toBeCloseTo(back, 1);
  });

  it('keeps its head down at his after the kill, chewing, turned to him, and lifts it slowly once the camera is back in the eye', () => {
    // The killer's camera is back in his eye before the head goes up: he does not see it.
    expect(FEAST.FEED[0] - FEAST.FEED[1]).toBeGreaterThanOrEqual(KILLCAM.HOLD + KILLCAM.BLEND);
    const book = new Map<number, Runner>();
    const from = (a: number[], b: number[]) =>
      2 * Math.acos(Math.min(1, Math.abs(a.reduce((d, v, i) => d + v * b[i], 0))));
    const neck = () => {
      const s = stance(book.get(XENO)!).s;
      return mul(inv(s.rot[J.CHEST]), s.rot[J.HEAD]);
    };
    frames(book, [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI })], 2);
    const up = neck();
    frames(
      book,
      [
        state(XENO, { lock: 3, foe: PREY_ID }),
        state(PREY_ID, { z: -1, yaw: Math.PI, lock: 3, foe: XENO }),
      ],
      2,
    );
    // After the kill the player looks away (+x): it stays turned to him (-z) and bent at him.
    const after = [
      state(XENO, { yaw: -Math.PI / 2 }),
      state(PREY_ID, { z: -1, yaw: Math.PI, down: 100 }),
    ];
    const bend: number[] = [];
    const heads: number[][] = [];
    const ahead: number[] = [];
    const hips: number[] = [];
    for (let k = 0; k < Math.round((FEAST.FEED[0] + FEAST.LOW[1]) * 60) + 4; k++) {
      frames(book, after, 1);
      heads.push(neck());
      bend.push(from(heads[k], up));
      const s = stance(book.get(XENO)!).s;
      ahead.push(turn(s.rot[J.PELVIS], [0, 0, -1])[2]);
      hips.push(s.pos[J.PELVIS][1]);
    }
    const lift = Math.round((FEAST.FEED[0] - FEAST.FEED[1]) * 60);
    // Down and chewing while the camera is out: bent, and the head moving. Its movement is measured
    // against itself, not as a change of the bend from standing: with the standing head carried
    // low (prowl()), the chewing's turn barely changes that bend.
    const held = bend.slice(10, lift - 2);
    expect(Math.min(...held)).toBeGreaterThan(0.3);
    const chewing = heads.slice(10, lift - 2).map(q => from(q, heads[10]));
    expect(Math.max(...chewing)).toBeGreaterThan(0.1);
    ahead.slice(10, lift).forEach(z => expect(z).toBeLessThan(-0.7));
    // Done eating, its head stays low a while, then comes up the rest slowly, never at once.
    const done = Math.round(FEAST.FEED[0] * 60);
    expect(bend[done + 2]).toBeGreaterThan(0.15);
    for (let k = lift + 6; k < bend.length - 1; k++) {
      // Its chewing turned it 0.2 rad a frame.
      expect(Math.abs(bend[k + 1] - bend[k])).toBeLessThan(0.08);
    }
    expect(bend.at(-1)!).toBeLessThan(0.05);
    // Standing as it eats; low only as its head comes up at the end, then up again.
    expect(hips[30]).toBeCloseTo(hips[lift - 2], 2);
    expect(hips[Math.round(FEAST.FEED[0] * 60)]).toBeLessThan(
      hips[lift - 2] - FEAST.CROUCH[0] * 0.8,
    );
    expect(hips.at(-1)!).toBeCloseTo(hips[lift - 2], 1);
  });

  it('hops back off him on an arc after the kill, and lets him fall on his side from where it held him', () => {
    const book = new Map<number, Runner>();
    const locked = [
      state(XENO, { lock: 3, foe: PREY_ID }),
      state(PREY_ID, { z: -1, yaw: Math.PI, lock: 3, foe: XENO }),
    ];
    frames(book, locked, 2);
    const on = stance(book.get(XENO)!).s.pos[J.PELVIS];
    const held = stance(book.get(PREY_ID)!).s;
    const after = [
      state(XENO, {}),
      state(PREY_ID, { z: -1, yaw: Math.PI, down: 100, lost: LIMB.EATEN }),
    ];
    const its: Vec3[] = [];
    const his: ReturnType<typeof solve>[] = [];
    for (let k = 0; k < 60; k++) {
      frames(book, after, 1);
      its.push(stance(book.get(XENO)!).s.pos[J.PELVIS]);
      his.push(stance(book.get(PREY_ID)!).s);
    }
    // Its pelvis: up over where it was on him halfway through the hop, and back off him (+z).
    const half = its[Math.round((FEAST.DROP * 60) / 2)];
    expect(half[1]).toBeGreaterThan(on[1] + FEAST.HOP * 0.5);
    expect(its[Math.round(FEAST.DROP * 60) + 2][2]).toBeGreaterThan(on[2] + 0.3);
    // His fall starts where he was held, no jump, and ends on his side (his right, -x as he faces +z).
    his[0].pos.forEach((v, j) => expect(dist(v, held.pos[j])).toBeLessThan(0.08));
    expect(his.at(-1)!.pos[J.CHEST][0]).toBeLessThan(held.pos[J.CHEST][0] - 0.5);
    expect(his.at(-1)!.pos[J.CHEST][1]).toBeLessThan(0.6);
  });

  it('leaves a lock of two humans (a saber lock) to the katana', () => {
    const book = new Map();
    const man = new Map([
      [XENO, { role: ROLE.MARINE }],
      [PREY_ID, { role: ROLE.MARINE }],
    ]);
    const ps = [
      state(XENO, { lock: 10, foe: PREY_ID }),
      state(PREY_ID, { z: -1, lock: 10, foe: XENO }),
    ];
    for (let k = 0; k < 2; k++) {
      animate(book, ps, 1 / 60, undefined, undefined, undefined, undefined, man);
    }
    expect(book.get(XENO).mount ?? 0).toBe(0);
  });
});

describe('the katana’s execution drawn', () => {
  const at = (e: number) => EXEC.TICKS - e;

  it('puts him on his knees on the strike of the thrust, then raises the blade over the head, holds it and cuts down on his neck: no turn on himself', () => {
    expect(EXECUTE.KNEEL[0]).toBe(EXEC.CUTS[0] + CUTS[CUT.THRUST].strike);
    expect(kneeling(at(EXECUTE.KNEEL[0]))).toBe(0);
    expect(kneeling(at(EXECUTE.KNEEL[0] + EXECUTE.KNEEL[1]))).toBe(1);
    expect(kneeling(1)).toBe(1);
    // The cut down strikes on the lock's last tick.
    expect(EXEC.CUTS[1] + CUTS[CUT.SLASH].strike).toBe(EXEC.TICKS - 1);
    const [TOP, T] = [0.28, CUTS[CUT.SLASH].ticks];
    const [from, over] = EXECUTE.RAISE;
    // Through the thrust the blade is his own swing's (-1): the raise waits for it to be over.
    expect(from).toBe(EXEC.CUTS[0] + CUTS[CUT.THRUST].ticks);
    expect(raised(at(EXEC.CUTS[0] + 5), 0.2, TOP)).toBe(-1);
    expect(raised(at(from - 1), 0.96, TOP)).toBe(-1);
    // Then up from the guard, with no jump, and over the head before the cut down starts.
    expect(raised(at(from), -1, TOP)).toBe(0);
    const up = [0, 4, 8, 12, over].map(d => raised(at(from + d), -1, TOP));
    up.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(up[i]));
    expect(from + over).toBeLessThan(EXEC.CUTS[1]);
    expect(raised(at(from + over), -1, TOP)).toBeCloseTo(TOP, 9);
    expect(raised(at(EXEC.CUTS[1] - 1), -1, TOP)).toBeCloseTo(TOP, 9);
    // Held there as the cut down winds up, then down with it.
    expect(raised(at(EXEC.CUTS[1] + 4), 4 / T, TOP)).toBe(TOP);
    expect(raised(1, CUTS[CUT.SLASH].strike / T, TOP)).toBe(CUTS[CUT.SLASH].strike / T);
  });

  it('moves the swordsman on his legs: a lunge onto the right foot behind the thrust, a step in and a sink under the cut down, the left foot where it stands', () => {
    // He looks along -z.
    const p = rest([0, 0, 0], 0);
    const [still, s] = [solve(p), (e: number) => solve(lunge(p, e))];
    const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    // Before the thrust and long after the kill: as he stood.
    for (const e of [0, EXEC.CUTS[0] - 4, EXEC.TICKS + 60]) {
      still.pos.forEach((q, j) => expect(far(s(e).pos[j], q)).toBeLessThan(1e-6));
    }
    const [home, top, down] = [
      EXECUTE.KNEEL[0],
      EXECUTE.RAISE[0] + EXECUTE.RAISE[1],
      EXEC.TICKS - 1,
    ];
    for (const [e, ahead, low] of [
      [home, 0.2, 0.1],
      [down, 0.1, 0.1],
    ]) {
      const at = s(e);
      // The hips forward and down, the right foot stepped out ahead on the floor, the left one not moved.
      expect(at.pos[J.PELVIS][2]).toBeLessThan(still.pos[J.PELVIS][2] - ahead);
      expect(at.pos[J.PELVIS][1]).toBeLessThan(still.pos[J.PELVIS][1] - low);
      expect(at.pos[J.FOOT_R][2]).toBeLessThan(still.pos[J.FOOT_R][2] - 0.2);
      expect(at.pos[J.FOOT_R][1]).toBeCloseTo(still.pos[J.FOOT_R][1], 2);
      expect(far(at.pos[J.FOOT_L], still.pos[J.FOOT_L])).toBeLessThan(0.02);
    }
    // The blade over his head, he stands up again, the right foot back under him.
    const up = s(top);
    expect(up.pos[J.PELVIS][1]).toBeGreaterThan(still.pos[J.PELVIS][1] - 0.02);
    expect(far(up.pos[J.FOOT_R], still.pos[J.FOOT_R])).toBeLessThan(0.02);
    // No jump from a tick to the next: the lunge at its fastest goes 10 cm a tick.
    for (let e = 0; e < EXEC.TICKS + 45; e++) {
      const [a, b] = [s(e), s(e + 1)];
      a.pos.forEach((q, j) => expect(far(q, b.pos[j])).toBeLessThan(0.12));
    }
  });

  it('drops him on his right knee, his left foot ahead, bent over with his hands on his belly', () => {
    // He looks away from the swordsman at +z.
    const p = rest([0, 0, -1], 0);
    const stood = solve(p);
    const up = kneel(p, [0, 0, 0], at(EXECUTE.TURN));
    expect(Math.cos(up.yaw)).toBeCloseTo(-1, 6);
    expect(solve(up).pos[J.PELVIS][1]).toBeCloseTo(stood.pos[J.PELVIS][1], 6);
    const s = solve(kneel(p, [0, 0, 0], 1));
    expect(s.pos[J.PELVIS][1]).toBeCloseTo(stood.pos[J.PELVIS][1] - EXECUTE.LOW, 6);
    // Facing +z: the right knee down on the floor ahead of its foot, the left foot planted ahead
    // of its hip and its knee up.
    expect(s.pos[J.SHIN_R][1]).toBeLessThan(0.2);
    expect(s.pos[J.SHIN_R][2]).toBeGreaterThan(s.pos[J.FOOT_R][2] + 0.2);
    expect(s.pos[J.FOOT_L][1]).toBeCloseTo(0.1, 2);
    expect(s.pos[J.FOOT_L][2]).toBeGreaterThan(s.pos[J.THIGH_L][2] + EXECUTE.STEP - 0.05);
    expect(s.pos[J.SHIN_L][1]).toBeGreaterThan(0.4);
    // Bent over: his head ahead of his pelvis; his hands on his belly.
    expect(s.pos[J.HEAD][2]).toBeGreaterThan(s.pos[J.PELVIS][2] + 0.1);
    // Facing +z, his right is -x.
    const [across, fore, up_] = EXECUTE.BELLY;
    const pelvis = s.pos[J.PELVIS];
    expect(
      dist(s.pos[J.HAND_L], [pelvis[0] + across, pelvis[1] + up_, pelvis[2] + fore]),
    ).toBeLessThan(0.03);
    expect(
      dist(s.pos[J.HAND_R], [pelvis[0] - across, pelvis[1] + up_, pelvis[2] + fore]),
    ).toBeLessThan(0.03);
  });

  it('pants, and shakes his head no', () => {
    const p = rest([0, 0, -1], 0);
    const ts = Array.from({ length: 60 }, (_, i) => i / 60);
    const look = (t: number) => turn(solve(kneel(p, [0, 0, 0], 1, t)).rot[J.HEAD], [0, 0, -1])[0];
    const chest = (t: number) => solve(kneel(p, [0, 0, 0], 1, t)).pos[J.NECK][1];
    const [l, c] = [ts.map(look), ts.map(chest)];
    // Side to side, both ways.
    expect(Math.min(...l)).toBeLessThan(-0.2);
    expect(Math.max(...l)).toBeGreaterThan(0.2);
    // The chest heaves: up and down, a few centimetres.
    expect(Math.max(...c) - Math.min(...c)).toBeGreaterThan(0.02);
    expect(Math.max(...c) - Math.min(...c)).toBeLessThan(0.15);
  });

  it('draws the two through animate() and stance(): him kneeling, the blood, his head off from where it was drawn', () => {
    const [K, V] = [1, 2];
    const looks = new Map([
      [K, { role: ROLE.NINJA }],
      [V, { role: ROLE.MARINE }],
    ]);
    const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
      id,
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
    const gores: [Vec3, number][] = [];
    let shocks = 0;
    const tracer = {
      shock: () => shocks++,
      spit() {},
      gore: (p: Vec3, n: number) => gores.push([p, n]),
    };
    const book = new Map<number, Runner>();
    const frame = (lock: number, over: Partial<PlayerState> = {}) =>
      animate(
        book,
        [
          state(K, {
            z: 0.3,
            blade: true,
            wield: true,
            lock,
            foe: V,
            exec: lock ? EXEC.KILLER : 0,
          }),
          state(V, { z: -1, yaw: Math.PI, lock, foe: K, exec: lock ? EXEC.VICTIM : 0, ...over }),
        ],
        1 / 60,
        undefined,
        tracer,
        undefined,
        undefined,
        looks,
      );
    const stood = (frame(at(1)), stance(book.get(V)!).s);
    for (let e = 2; e < EXEC.TICKS; e++) {
      frame(at(e));
    }
    const s = stance(book.get(V)!).s;
    // Down on his knee: the floor (footing()) holds him up a little. The two frames are at other
    // points of his breath, which lifts him 12 mm since the user 2026-11-29 (BREATH).
    expect(s.pos[J.PELVIS][1]).toBeLessThan(stood.pos[J.PELVIS][1] - EXECUTE.LOW + 0.075);
    // The cut down: one spurt and a shock.
    expect(gores).toEqual([[[0, 1.25, -1], EXECUTE.WOUND]]);
    expect(shocks).toBe(1);
    // His weapon hand is not held up: he is busy dying.
    expect(stance(book.get(V)!).s.pos[J.HAND_R][1]).toBeLessThan(1.4);
    // The kill: his head goes from the kneeling head, with a burst, then blood from the neck.
    book.get(V)!.s = s;
    frame(0, { down: 100, lost: LIMB.HEAD });
    expect(gores[1]).toEqual([[0, 1.05, -1], EXECUTE.NECK]);
    // The head leaves from where it was drawn, low on his knees, not from a standing pose.
    const cut = book.get(V)!.cut!;
    expect(cut.c[1]).toBeCloseTo(s.pos[J.HEAD][1] + 0.1, 0);
    expect(cut.c[1]).toBeLessThan(stood.pos[J.HEAD][1] - 0.3);
    for (let k = 0; k < 30; k++) {
      frame(0, { down: 100, lost: LIMB.HEAD });
    }
    expect(gores.length).toBeGreaterThan(10);
    expect(book.get(V)!.bleed).toBeLessThan(EXECUTE.BLEEDING);
  });

  it('bleeds an executed xenomorph acid, not red blood', () => {
    const [K, V] = [1, 2];
    const looks = new Map([
      [K, { role: ROLE.NINJA }],
      [V, { role: ROLE.XENO }],
    ]);
    const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
      id,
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
    const acids: (boolean | undefined)[] = [];
    const tracer = {
      shock() {},
      spit() {},
      gore: (_p: Vec3, n: number, _s?: number, _d?: Vec3, acid?: boolean) =>
        n > 0 && acids.push(acid),
    };
    const book = new Map<number, Runner>();
    const frame = (lock: number, over: Partial<PlayerState> = {}) =>
      animate(
        book,
        [
          state(K, {
            z: 0.3,
            blade: true,
            wield: true,
            lock,
            foe: V,
            exec: lock ? EXEC.KILLER : 0,
          }),
          state(V, { z: -1, yaw: Math.PI, lock, foe: K, exec: lock ? EXEC.VICTIM : 0, ...over }),
        ],
        1 / 60,
        undefined,
        tracer,
        undefined,
        undefined,
        looks,
      );
    for (let e = 1; e < EXEC.TICKS; e++) {
      frame(at(e));
    }
    for (let k = 0; k < 30; k++) {
      frame(0, { down: 100, lost: LIMB.HEAD });
    }
    expect(acids.length).toBeGreaterThan(10);
    expect(acids.every(a => a === true)).toBe(true);
  });
});

describe('the fists’ execution drawn (pummel())', () => {
  // The killer at the origin looking off to his right; his victim kneeling a fist's reach ahead (-z).
  const killer = () => rest([0, 0, 0], -0.5);
  // Standing as the fist goes in, kneeling and bowed toward him for the smash.
  const feet: Vec3 = [0, 0, -EXEC.FIST];
  const belly: Vec3 = [0, 1.1, -EXEC.FIST];
  // His head where kneel() draws it, bowed toward the killer at the origin.
  const head = solve(kneel(rest(feet, Math.PI), [0, 0, 0], 1)).pos[J.HEAD] as Vec3;
  const prey = { feet, belly, head };
  const [, , home, held] = PUMMEL.GUT;
  const [, raised, , smash] = PUMMEL.SMASH;

  it('turns him to his victim, his feet where they stood', () => {
    const p = killer();
    const stood = solve(p);
    for (const e of [0, home, raised, smash, smash + 4]) {
      const q = pummel(p, e, prey);
      expect(Math.cos(q.yaw)).toBeCloseTo(e < PUMMEL.TURN ? Math.cos(p.yaw) : 1, 6);
      const s = solve(q);
      // The feet stay on the floor as the hips sink.
      expect(Math.abs(s.pos[J.FOOT_L][1] - stood.pos[J.FOOT_L][1])).toBeLessThan(0.015);
      expect(Math.abs(s.pos[J.FOOT_R][1] - stood.pos[J.FOOT_R][1])).toBeLessThan(0.015);
    }
  });

  it('bounds in over the dash: a dip, a push off the back foot, a stride in the air, the left foot down first', () => {
    // A gait that left his feet behind him, as a dash drawn on the ground does.
    const p = killer();
    const rot = p.rot.slice();
    for (const j of [J.THIGH_L, J.THIGH_R]) {
      rot[j] = mul(rot[j], axis([1, 0, 0], -0.7));
    }
    const behind = { ...p, rot };
    const dragged = solve(behind);
    const floor = solve(p).pos[J.FOOT_L][1];
    expect(Math.abs(dragged.pos[J.FOOT_L][2] - dragged.pos[J.PELVIS][2])).toBeGreaterThan(0.4);
    const at = (e: number) => solve(pummel(behind, e, prey)).pos;
    const { OFF, ON, TOP } = PUMMEL.LEAP;
    // The dip before the push, lower than he stands.
    expect(at(2)[J.PELVIS][1]).toBeLessThan(at(0)[J.PELVIS][1] - 0.05);
    // Pushing off: the right foot still on the floor, behind him.
    expect(at(OFF)[J.FOOT_R][1]).toBeCloseTo(floor, 2);
    expect(at(OFF)[J.FOOT_R][2]).toBeGreaterThan(0.3);
    // In the air: up by about TOP, the left knee driven up ahead, the right foot folded behind.
    const mid = at((OFF + ON) / 2);
    expect(mid[J.PELVIS][1]).toBeGreaterThan(at(0)[J.PELVIS][1] + TOP - 0.1);
    expect(mid[J.SHIN_L][2]).toBeLessThan(mid[J.PELVIS][2] - 0.25);
    expect(mid[J.FOOT_R][2]).toBeGreaterThan(mid[J.PELVIS][2] + 0.2);
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(mid[j][1]).toBeGreaterThan(floor + 0.4);
    }
    // Down on the left foot first, the right still coming in.
    expect(at(ON + 2)[J.FOOT_L][1]).toBeCloseTo(floor, 2);
    expect(at(ON + 2)[J.FOOT_R][1]).toBeGreaterThan(floor + 0.01);
    // The knees take it: lower after the landing than in his stance.
    expect(at(ON + 3)[J.PELVIS][1]).toBeLessThan(at(PUMMEL.LEAN.at(-1)![0] - 4)[J.PELVIS][1] - 0.1);
    // Then his stance, the feet under him facing the victim (-z): the left ahead, the right back.
    const [lead, trail] = [PUMMEL.LEAD.at(-1)!, PUMMEL.TRAIL.at(-1)!];
    for (const e of [ON + 6, PUMMEL.GUT[2], EXEC.TICKS]) {
      const s = at(e);
      expect(s[J.FOOT_L][1]).toBeCloseTo(floor, 2);
      expect(s[J.FOOT_R][1]).toBeCloseTo(floor, 2);
      expect(s[J.FOOT_L][2]).toBeCloseTo(-lead[1], 2);
      expect(s[J.FOOT_R][2]).toBeCloseTo(-trail[1], 2);
    }
  });

  it('drives the right fist into his belly on the cut down’s strike, and down on his head on the lock’s last tick', () => {
    expect(home).toBe(EXECUTE.KNEEL[0]);
    expect(smash).toBe(EXEC.TICKS);
    const fist = (e: number) => solve(pummel(killer(), e, prey)).pos[J.HAND_R];
    // On his belly, from the front: the fist a little short of its middle, toward the killer.
    expect(dist(fist(home), [belly[0], belly[1], belly[2] + PUMMEL.BELLY])).toBeLessThan(0.03);
    expect(dist(fist(held), [belly[0], belly[1], belly[2] + PUMMEL.BELLY])).toBeLessThan(0.03);
    // Cocked low and back before it, raised high over the shoulder before the smash.
    expect(fist(PUMMEL.GUT[1])[1]).toBeLessThan(1.05);
    expect(fist(PUMMEL.GUT[1])[2]).toBeGreaterThan(-0.05);
    expect(fist(raised)[1]).toBeGreaterThan(1.75);
    const top: Vec3 = [head[0], head[1] + PUMMEL.FACE[1], head[2] + PUMMEL.FACE[0]];
    expect(dist(fist(smash), top)).toBeLessThan(0.03);
    // Coming down, faster as it goes: more of the way in the second half.
    const y = (e: number) => fist(e)[1];
    expect(y(smash - 4) - y(smash)).toBeGreaterThan(y(PUMMEL.SMASH[2]) - y(smash - 4));
  });

  it('holds his head with the left hand for the smash, then lets go', () => {
    const hand = (e: number) => solve(pummel(killer(), e, prey)).pos[J.HAND_L];
    const nape: Vec3 = [head[0], head[1] + PUMMEL.NAPE[1], head[2] - PUMMEL.NAPE[0]];
    expect(dist(hand(PUMMEL.GRAB[0]), nape)).toBeGreaterThan(0.2);
    for (const e of [PUMMEL.GRAB[1], raised, smash]) {
      expect(dist(hand(e), nape)).toBeLessThan(0.03);
    }
    expect(dist(hand(smash + PUMMEL.AFTER[0]), nape)).toBeGreaterThan(0.2);
  });

  it('bends into each blow and leans back as the fist goes up', () => {
    const lean = (e: number) => {
      const s = solve(pummel(killer(), e, prey));
      return s.pos[J.NECK][2] - s.pos[J.PELVIS][2];
    };
    expect(lean(home)).toBeLessThan(lean(0) - 0.05);
    expect(lean(raised)).toBeGreaterThan(lean(0));
    expect(lean(smash)).toBeLessThan(lean(home));
  });

  it('lets go of the pose after the follow-through', () => {
    const p = killer();
    expect(pummel(p, EXEC.TICKS + PUMMEL.AFTER[0] + PUMMEL.AFTER[1], prey)).toBe(p);
    expect(pummeling({ exec: EXEC.KILLER, lock: 5, wield: false })).toBe(true);
    expect(pummeling({ exec: EXEC.KILLER, lock: 5, wield: true })).toBe(false);
    expect(pummeling({ exec: EXEC.VICTIM, lock: 5 })).toBe(false);
  });

  it('draws the two through animate() and stance(): the gut punch’s blood and no sparks, his head burst, the gun put away', () => {
    const [K, V] = [1, 2];
    const looks = new Map([
      [K, { role: ROLE.MARINE }],
      [V, { role: ROLE.MARINE }],
    ]);
    const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
      id,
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
    const gores: [Vec3, number][] = [];
    let shocks = 0;
    const tracer = {
      shock: () => shocks++,
      spit() {},
      gore: (p: Vec3, n: number) => gores.push([p, n]),
    };
    const book = new Map<number, Runner>();
    const at = (e: number) => EXEC.TICKS - e;
    const frame = (
      lock: number,
      over: Partial<PlayerState> = {},
      kill: Partial<PlayerState> = {},
    ) =>
      animate(
        book,
        [
          state(K, {
            z: 0,
            ammo: 20,
            mag: 10,
            lock,
            foe: V,
            exec: lock ? EXEC.KILLER : 0,
            ...kill,
          }),
          state(V, {
            z: -EXEC.FIST,
            yaw: Math.PI,
            lock,
            foe: K,
            exec: lock ? EXEC.VICTIM : 0,
            ...over,
          }),
        ],
        1 / 60,
        undefined,
        tracer,
        undefined,
        undefined,
        looks,
      );
    frame(at(1));
    for (let e = 2; e < EXEC.TICKS; e++) {
      frame(at(e));
      book.get(V)!.s = stance(book.get(V)!).s;
      if (e == PUMMEL.GUT[2] + 1) {
        // The fist in his belly as he goes down.
        const s = stance(book.get(K)!).s;
        const v = book.get(V)!.s!;
        expect(dist(s.pos[J.HAND_R], v.pos[J.SPINE])).toBeLessThan(PUMMEL.BELLY + 0.08);
      }
    }
    expect(grasp(book.get(K)!.p)).toEqual([0.45, 1]);
    // The gut punch: blood from the belly and the mouth, no sparks.
    expect(gores.map(g => g[1])).toEqual([PUMMEL.SPURT[0], PUMMEL.SPURT[1]]);
    expect(shocks).toBe(0);
    // His left hand on the head he holds, the right fist coming down on it.
    const v = book.get(V)!.s!;
    expect(dist(stance(book.get(K)!).s.pos[J.HAND_L], v.pos[J.HEAD])).toBeLessThan(0.2);
    expect(stance(book.get(K)!).s.pos[J.HAND_R][1]).toBeGreaterThan(v.pos[J.HEAD][1]);
    // The kill: the head bursts where it was drawn, a big burst, then the neck bleeds; the fist
    // is home on it.
    frame(0, { down: 100, lost: LIMB.BURST });
    expect(dist(stance(book.get(K)!).s.pos[J.HAND_R], v.pos[J.HEAD])).toBeLessThan(0.2);
    const burst = gores[2];
    expect(burst[1]).toBe(PUMMEL.BURST[0]);
    expect(dist(burst[0], [v.pos[J.HEAD][0], v.pos[J.HEAD][1] + 0.1, v.pos[J.HEAD][2]])).toBe(0);
    expect(shocks).toBe(0);
    expect(book.get(V)!.cut?.eaten).toBe(true);
    // The punch follows through, then he is back to himself.
    expect(book.get(K)!.pum).toBeGreaterThan(EXEC.TICKS - 1);
    for (let k = 0; k < 60; k++) {
      frame(0, { down: 100, lost: LIMB.BURST });
    }
    expect(book.get(K)!.pum).toBeUndefined();
    expect(book.get(V)!.bleed).toBeLessThan(EXECUTE.BLEEDING);
  });
});

describe('the beheaded victim', () => {
  const knelt = () => kneel(rest([0, 0, -1], 0), [0, 0, 0], 1);

  it('tips over from his knee, faster as he goes, a little bounce on the floor, then still', () => {
    const [T, A] = EXECUTE.FALL;
    expect(toppled(0)).toBe(0);
    expect(toppled(T / 2)).toBeCloseTo(A / 4, 6);
    expect(toppled(T)).toBeCloseTo(A, 6);
    expect(Math.max(...[0.05, 0.1, 0.15].map(d => toppled(T + d)))).toBeGreaterThan(A);
    expect(toppled(T + 3)).toBeCloseTo(A, 3);
  });

  it('starts where he knelt, and goes over onto his right side about his right knee', () => {
    const p = knelt();
    const [a, b] = [solve(p), solve(topple(p, 0))];
    a.pos.forEach((v, j) => expect(dist(v, b.pos[j])).toBeLessThan(1e-9));
    const down = solve(topple(p, 3));
    // His right knee stays where it was on the floor; he faces +z, so his right is -x.
    expect(dist(down.pos[J.SHIN_R], a.pos[J.SHIN_R])).toBeLessThan(1e-6);
    expect(down.pos[J.CHEST][0]).toBeLessThan(a.pos[J.CHEST][0] - 0.4);
    expect(down.pos[J.CHEST][1]).toBeLessThan(0.5);
  });

  it('goes limp: the raised leg stretches out, the arms fall along the body', () => {
    const [a, s] = [solve(knelt()), solve(topple(knelt(), 3))];
    const reach = (x: ReturnType<typeof solve>, j: number, k: number) => dist(x.pos[j], x.pos[k]);
    expect(reach(s, J.THIGH_L, J.FOOT_L)).toBeGreaterThan(reach(a, J.THIGH_L, J.FOOT_L) + 0.15);
    // The hands off the belly, out at the end of arms nearly straight.
    for (const [arm, hand] of [
      [J.ARM_L, J.HAND_L],
      [J.ARM_R, J.HAND_R],
    ]) {
      expect(reach(s, arm, hand)).toBeGreaterThan(0.5);
      expect(reach(a, arm, hand)).toBeLessThan(0.45);
    }
  });
});

describe('its crouch after the kill', () => {
  it('sinks its hips back and low, its feet where they were, its back bent, its claws ahead and low', () => {
    const p = { ...rest([0, 0, 0], 0), hips: [0, -0.1, 0] as Vec3 };
    const [a, s] = [solve(p), solve(crouch(p, 1))];
    const [sink, back] = FEAST.CROUCH;
    expect(s.pos[J.PELVIS][1]).toBeCloseTo(a.pos[J.PELVIS][1] - sink, 6);
    // Facing -z: back is +z.
    expect(s.pos[J.PELVIS][2]).toBeCloseTo(a.pos[J.PELVIS][2] + back, 6);
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(dist(s.pos[j], a.pos[j])).toBeLessThan(0.01);
    }
    // Its claws down by its hips and out ahead, as far as a man's arms reach from a straight back.
    for (const h of [J.HAND_L, J.HAND_R]) {
      expect(s.pos[h][1]).toBeLessThan(s.pos[J.PELVIS][1]);
      expect(s.pos[h][2]).toBeLessThan(s.pos[J.PELVIS][2] - 0.25);
    }
    expect(crouch(p, 0)).toBe(p);
  });
});

describe('the fight', () => {
  it('rocks the two together on the lock’s ticks, from nothing before it is on him', () => {
    expect(swaying(GLORY_TICKS - 10, 0)).toBe(0);
    const ts = Array.from({ length: 60 }, (_, k) => swaying(GLORY_TICKS - 40 - k, 1));
    expect(Math.max(...ts)).toBeGreaterThan(0.9);
    expect(Math.min(...ts)).toBeLessThan(-0.9);
    // It and his trunk go the same way in the world: its right is his left (they face).
    const x =
      solve(seize(xeno(), PREY, 1, 1)).pos[J.PELVIS][0] -
      solve(seize(xeno(), PREY, 1, 0)).pos[J.PELVIS][0];
    const p = rest([0, 0, -1], Math.PI);
    const y =
      solve(clutched(p, [0, 0, 0], 1, 0, undefined, 1)).pos[J.NECK][0] -
      solve(clutched(p, [0, 0, 0], 1, 0, undefined, 0)).pos[J.NECK][0];
    expect(x).toBeGreaterThan(0.05);
    expect(y).toBeGreaterThan(0.03);
  });
});
