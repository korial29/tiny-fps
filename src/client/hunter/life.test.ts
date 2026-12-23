// The bare-headed Hunter alive in the conquest's character picture (the user, 2026-12-23: "take the
// Hunter's new head into account for the idle animation"): his dreadlocks, gaze and lids.
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { inv } from '../body/constants';
import { STRIDE, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { analyse } from '../pose/report/motion/analyse';
import { signals } from '../pose/report/motion/signals';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { createRunner } from '../soldier/runner';
import { HUNTER_GEAR } from '../soldier/data/hunter';
import type { Runner } from '../soldier/types';
import { hunterPose, hunterRig } from './animation';
import { HEAD_RISE } from './constants';
import { SEAT } from './data/face';
import { HANG, RODS } from './data/hair';
import { drawHair, hungNodes, swung } from './hair';
import { bareHead } from './model/bare';
import { lids } from './regard';
import { HUNTER_REST } from './rest';

const rig = hunterRig(1, undefined, false, undefined, true);
const { hair, eyes, shut } = rig.life!;
const log = (...a: unknown[]) =>
  appendFileSync('/private/tmp/claude-503/s/541893611382/scratchpad/r.txt', a.join(' ') + '\n');
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

interface Frame {
  t: number;
  pos: Vec3[];
  rot: Quat[];
  nodes: Vec3[][];
}
const MAN = {
  ...STILL,
  ...HUNTER_GEAR,
  ...{ x: 5, y: 500, z: -3, yaw: 0, pitch: 0, mode: MODE.GROUND, ground: true, wield: true },
};
/** The picture of the player `id` for `secs` at `fps`, as portrait() draws it: a look into the lens. */
const picture = (
  id: number,
  secs: number,
  fps = 60,
  look = true,
): { frames: Frame[]; r: Runner } => {
  const p = { ...MAN, id } as unknown as PlayerState;
  const looks = new Map([[id, { role: ROLE.HUNTER, rank: 5, bare: true }]]) as never;
  const book = new Map<number, Runner>();
  book.set(id, createRunner(p, undefined, 0, { role: ROLE.HUNTER, rank: 5, bare: true } as never));
  const frames: Frame[] = [];
  for (let i = 0; i < secs * fps; i++) {
    animate(book, [p], 1 / fps, undefined, undefined, [], undefined, looks);
    const r = book.get(id)!;
    // The picture's runner alone: what he wears.
    r.look = { role: ROLE.HUNTER, rank: 5, bare: true } as never;
    if (look) {
      r.viewer = [p.x + 1.2, p.y + 1.19, p.z - 4.4];
    }
    soldier([], r, [1, 0, 0], 1);
    const s = r.s!;
    const pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw).map(v => [...v] as Vec3);
    const rot = s.rot.map(q => [...q] as Quat);
    frames.push({ t: r.t, pos, rot, nodes: hungNodes(hair!, pos, rot, r.hair!) });
  }
  return { frames, r: book.get(id)! };
};

const runs = [1, 4].map(id => picture(id, 30));
const rest = hair!.locks.map(k => k.nodes);
const TIP = HANG.nodes - 1;
const yaw = (q: Quat) => {
  const f = turn(q, [0, 0, -1]);
  return Math.atan2(-f[0], -f[2]);
};

describe('the dreadlocks', () => {
  it('are drawn as sculpted with the head upright on the chest, vertex for vertex', () => {
    const upright = HUNTER_REST.map((): Quat => [0, 0, 0, 1]);
    const swing = swung(hair!, upright, undefined, 0, 7);
    swing.v.fill(0);
    const out: number[] = [];
    drawHair(out, hair!, HUNTER_REST, upright, swing);
    const parts = bareHead(1);
    const was = [...parts['Dreads-1'], ...parts['Dreads1']];
    expect(out).toHaveLength(was.length);
    expect(out.reduce((a, x, i) => Math.max(a, Math.abs(x - was[i])), 0)).toBeLessThan(2e-3);
  });

  it('stay rooted in the scalp and lag behind the head, the tips most, none like the next', () => {
    for (const { frames } of runs) {
      const lag = rest.map(() => 0);
      for (const { nodes } of frames) {
        nodes.forEach((at, n) => {
          expect(far(at[0], rest[n][0])).toBeLessThan(1e-9);
          lag[n] = Math.max(lag[n], far(at[TIP], rest[n][TIP]));
        });
        const mean = (i: number) => nodes.reduce((a, at, n) => a + far(at[i], rest[n][i]), 0);
        expect(mean(2)).toBeLessThan(mean(TIP));
      }
      log('lag', Math.min(...lag).toFixed(3), Math.max(...lag).toFixed(3));
      expect(Math.min(...lag)).toBeGreaterThan(0.02);
      expect(Math.max(...lag)).toBeLessThan(0.2);
      expect(new Set(lag.map(x => x.toFixed(4))).size).toBeGreaterThan(30);
    }
  });

  it('never go into the skull or the neck deeper than they were sculpted', () => {
    const half = [0.122 * SEAT.size[0], 0.15 * SEAT.size[2], 0.19 * SEAT.size[2]];
    const out = ([x, , z]: Vec3) => Math.hypot(x / half[0], z / half[z < 0 ? 1 : 2]);
    const jaw = SEAT.at + SEAT.lift + HEAD_RISE - HUNTER_REST[J.HEAD][1];
    const foot = sub([0, RODS.neck.foot, 0], HUNTER_REST[J.CHEST]);
    const top: Vec3 = [0, RODS.neck.top - HUNTER_REST[J.HEAD][1], 0];
    const off = (p: Vec3, a: Vec3) => {
      const [d, e] = [sub(top, a), sub(p, a)];
      const t = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
      return far(e, d.map(x => x * Math.min(1, Math.max(0, t))) as Vec3);
    };
    const still = sub([0, RODS.neck.foot, 0], HUNTER_REST[J.HEAD]);
    let [skull, neck] = [Infinity, Infinity];
    for (const { frames } of runs) {
      for (let i = 0; i < frames.length; i += 7) {
        const { pos, rot, nodes } = frames[i];
        const base = sub(
          turn(rot[J.CHEST], foot).map((v, k) => v + pos[J.CHEST][k]) as Vec3,
          pos[J.HEAD],
        );
        const at = turn(inv(rot[J.HEAD]), base);
        nodes.forEach((lock, n) =>
          lock.forEach((p, k) => {
            if (p[1] > jaw && rest[n][k][1] > jaw) {
              skull = Math.min(skull, out(p) - Math.min(1, out(rest[n][k])));
            }
            const least = Math.min(RODS.neck.radius, off(rest[n][k], still));
            neck = Math.min(neck, off(p, at) - least);
          }),
        );
      }
    }
    log('skull', skull, 'neck', neck);
    expect(skull).toBeGreaterThan(-1e-3);
    expect(neck).toBeGreaterThan(-1e-3);
  });

  it('bend like ropes: no corner sharper than sculpted by a tenth of a turn', () => {
    const corner = (at: Vec3[], i: number) => {
      const [a, b] = [unit(sub(at[i], at[i - 1])), unit(sub(at[i + 1], at[i]))];
      return Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    };
    let most = 0;
    for (const { frames } of runs) {
      for (let f = 0; f < frames.length; f += 7) {
        frames[f].nodes.forEach((at, n) => {
          for (let i = 1; i < TIP; i++) {
            const more = corner(at, i) - corner(rest[n], i);
            if (more > most) {
              most = more;
              log('corner', n, i, more.toFixed(3));
            }
          }
        });
      }
    }
    expect(most).toBeLessThan(0.36);
  });

  it('hang the same at any pace of the frames', () => {
    const [slow, fast] = [picture(4, 9, 30), runs[1]];
    const at = slow.frames[slow.frames.length - 1];
    const same = fast.frames.reduce((a, f) =>
      Math.abs(f.t - at.t) < Math.abs(a.t - at.t) ? f : a,
    );
    const gap = Math.max(...at.nodes.map((n, i) => far(n[TIP], same.nodes[i][TIP])));
    log('pace', gap);
    expect(gap).toBeLessThan(0.02);
  });
});

it('turns his head from the viewer and back, the neck after it, without a stiff joint', () => {
  for (const { frames } of runs) {
    const turned = frames.map(f => yaw(mul(inv(f.rot[J.CHEST]), f.rot[J.HEAD])));
    const { curves, ranges } = signals(frames as never);
    const flags = analyse(curves, 60, ranges).filter(v => ['head', 'neck'].includes(v.joint));
    log('turn', Math.min(...turned) * 57.3, Math.max(...turned) * 57.3, JSON.stringify(flags));
    expect(Math.max(...turned) - Math.min(...turned)).toBeGreaterThan(0.35);
    // A man's neck: well within what it turns, no jerk.
    expect(Math.max(...turned.map(Math.abs))).toBeLessThan(0.95);
    const step = Math.max(...turned.slice(60).map((x, i) => Math.abs(x - turned[i + 59])));
    expect(step * 60).toBeLessThan(0.8);
    expect(flags.flatMap(v => v.flags)).toEqual([]);
  }
});

it('blinks now and then, both eyes, slowly', () => {
  expect(shut).toHaveLength(eyes.length);
  const at = Array.from({ length: 6000 }, (_, i) => lids(i / 100, 7));
  const blinks = at.filter((x, i) => x > 0.99 && at[i - 1] <= 0.99).length;
  expect(blinks).toBeGreaterThanOrEqual(7);
  expect(blinks).toBeLessThanOrEqual(10);
  expect(at.filter(x => x > 0.05).length / at.length).toBeLessThan(0.1);
  // Open to under a fifth of its height.
  const high = (v: number[]) => {
    const y = v.filter((_, i) => i % STRIDE === 1);
    return Math.max(...y) - Math.min(...y);
  };
  expect(high(shut)).toBeLessThan(high(eyes));
});

it('leaves the helmeted Hunter of a match as he was: his locks rigid on the head, nothing alive', () => {
  const match = hunterRig(1);
  expect(match.life).toBeUndefined();
  const p = { ...MAN, id: 3 } as unknown as PlayerState;
  const looks = new Map([[3, { role: ROLE.HUNTER }]]) as never;
  const book = new Map<number, Runner>();
  for (let i = 0; i < 30; i++) {
    animate(book, [p], 1 / 60, undefined, undefined, [], undefined, looks);
  }
  const r = book.get(3)!;
  soldier([], r, [1, 0, 0], 1);
  expect([r.hair, r.nape]).toEqual([undefined, undefined]);
});
