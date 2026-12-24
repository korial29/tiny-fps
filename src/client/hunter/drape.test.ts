// The helmet's dreadlocks on the shoulders, the chest and the back (the user, 2026-12-24: "they do
// not follow the movement of the shoulders and the chest"; they were one rigid piece on the head).
import { beforeAll, describe, expect, it } from 'vitest';
import { STRIDE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { inv } from '../body/constants';
import { load, replay } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { hunterPieces } from '../soldier/hunter';
import { hunterPose, hunterRig } from './animation';
import { HANG, HELMED } from './data/hair';
import { clearOf } from './drape';
import { drawHair, hungNodes, swung } from './hair';
import type { Hair, Swing } from './hair';
import { hunter } from './model';
import { HUNTER_REST } from './rest';

beforeAll(load);

const TIP = HANG.nodes - 1;
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const hairNow = (): Hair => hunterRig(1).life!.hair!;

interface Frame {
  pos: Vec3[];
  rot: Quat[];
  nodes: Vec3[][];
}
/** The move `move` for `frames` at `fps`, the locks hung as soldier() hangs them. */
const played = (move: string, frames: number, fps = 60): Frame[] => {
  const hair = hairNow();
  const out: Frame[] = [];
  let swing: Swing | undefined;
  replay({ role: 'hunter', move, frames, fps }, ({ i, p, s }) => {
    const pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw).map(v => [...v] as Vec3);
    const rot = s.rot.map(q => [...q] as Quat);
    swing = swung(hair, rot, swing, (i + 1) / fps, 7, [p.vx, p.vy, p.vz]);
    out.push({ pos, rot, nodes: hungNodes(hair, pos, rot, swing) });
  });
  return out;
};
/** How deep in the trunk the locks' middles get, `nodes` in the head's frame, on a frame's body. */
const sunk = ({ pos, rot }: Frame, nodes: Vec3[][]): number => {
  const { trunk } = hairNow();
  let deep = 0;
  for (const p of nodes.flat()) {
    const at = turn(rot[J.HEAD], p).map((v, k) => v + pos[J.HEAD][k] - pos[J.CHEST][k]) as Vec3;
    const c = turn(inv(rot[J.CHEST]), at);
    // Inside the shoulders the chest carries: past them the arm has the skin.
    if (Math.abs(c[0]) < 0.21) {
      deep = Math.max(deep, -clearOf(trunk!, c));
    }
  }
  return deep;
};

describe("the helmet's dreadlocks", () => {
  it('lie on the back, the chest and the shoulders where rigid ones went through them', () => {
    const rest = hairNow().locks.map(k => k.nodes);
    let rigid = 0;
    for (const [move, frames] of [
      ['idle', 60],
      ['run', 60],
      ['jump', 60],
      ['crouch', 60],
      ['slide', 60],
    ] as [string, number][]) {
      for (const f of played(move, frames)) {
        expect(sunk(f, f.nodes), move).toBeLessThan(0.005);
        rigid = Math.max(rigid, sunk(f, rest));
      }
    }
    expect(rigid).toBeGreaterThan(0.03);
  }, 30_000);

  it('stay rooted under the shell and swing, none like the next', () => {
    const rest = hairNow().locks.map(k => k.nodes);
    const lag = rest.map(() => 0);
    for (const { nodes } of played('run', 90)) {
      nodes.forEach((at, n) => {
        expect(far(at[0], rest[n][0])).toBeLessThan(1e-9);
        lag[n] = Math.max(lag[n], far(at[TIP], rest[n][TIP]));
      });
    }
    expect(Math.min(...lag)).toBeGreaterThan(0.03);
    expect(new Set(lag.map(x => x.toFixed(3))).size).toBeGreaterThan(10);
  });

  it('lie still on him, without a shiver, while he keeps low', () => {
    const frames = played('crouch', 60);
    const trips = frames.map(({ nodes }) => nodes.map(at => at[TIP]));
    for (let i = 30; i < 60; i++) {
      trips[i].forEach((p, n) => {
        // There and back again in two frames.
        const [out, back] = [far(p, trips[i - 1][n]), far(p, trips[i - 2][n])];
        expect(Math.min(out, out - back)).toBeLessThan(2e-3);
      });
    }
  });

  it('hang the same at any pace of the frames, and through a long one', () => {
    const [slow, fast] = [played('run', 40, 30), played('run', 80, 60)];
    const gap = slow[39].nodes.map((n, i) => far(n[TIP], fast[79].nodes[i][TIP]));
    expect(Math.max(...gap)).toBeLessThan(0.03);
    const hair = hairNow();
    const { pos, rot } = fast[79];
    const swing = swung(hair, rot, undefined, 0, 7);
    hungNodes(hair, pos, rot, swing);
    // A second lost and a new place (a respawn): no further than they ever go.
    const there = pos.map(p => [p[0] + 50, p[1] - 8, p[2] + 30] as Vec3);
    const after = hungNodes(hair, there, rot, swung(hair, rot, swing, 1, 7, [0, -30, 0]));
    after.forEach((at, n) => expect(far(at[TIP], hair.locks[n].nodes[TIP])).toBeLessThan(0.35));
  });

  it('are drawn as sculpted with him upright and still, but where they were sunk in him', () => {
    const hair = hairNow();
    const upright = HUNTER_REST.map((): Quat => [0, 0, 0, 1]);
    const swing = swung(hair, upright, undefined, 0, 7);
    swing.v.fill(0);
    const out: number[] = [];
    drawHair(out, hair, HUNTER_REST, upright, swing);
    const parts = hunter(1);
    const was = [...parts['Dreads-1'], ...parts['Dreads1']];
    expect(out).toHaveLength(was.length);
    const off = out.map((x, i) => (i % STRIDE < 3 ? Math.abs(x - was[i]) : 0));
    expect(Math.max(...off)).toBeLessThan(HELMED.lie[1]);
    expect(off.filter(x => x > 2e-3).length / off.length).toBeLessThan(0.05);
  });

  it('are the same with every piece of armour, and left out far', () => {
    expect(hunterPieces(0).life).toBeUndefined();
    for (const cover of [undefined, 0, 1, 5]) {
      expect(hunterPieces(1, false, cover).life?.hair).toBe(hairNow());
    }
    expect(hunterPieces(1, true).life?.hair).toBe(hairNow());
  });
});
