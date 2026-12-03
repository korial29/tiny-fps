import { describe, expect, it } from 'vitest';
import { GLORY_DASH, GLORY_TICKS } from '../../../shared/constants/health';
import { BITE } from '../../body/motion';
import { FEAST } from './constants';
import { chew, clutched, crouch, eating, mounted, seize, swaying } from './xeno';
import type { Vec3 } from '../../mesh';
import { JOINT as J, rest, solve, turn } from '../../rig';
import { dist, PREY, xeno } from './testing';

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
