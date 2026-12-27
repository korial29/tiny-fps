import { beforeAll, describe, expect, it } from 'vitest';
import { CUTS, GUARD_FULL, OPEN_TICKS } from '../../../shared/constants/blade';
import { EYE } from '../../../shared/constants/core';
import { CUT } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { DT, man, watch } from '../../../../test/body';
import { createBody } from '../../body/create';
import { grip } from '../../gun/reload';
import { load, replay } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import type { solve } from '../../rig';
import { axes } from '../sword';

import { createWard, fend, wardOn } from './state';

type Solved = ReturnType<typeof solve>;

beforeAll(load);

/** The grip and the way of the blade, right, up and ahead of yaw 0. */
const held = (s: Solved, [x, y, z]: number[]) => {
  const at = grip(s.pos[J.HAND_R], s.rot[J.HAND_R]);
  const d = axes(s.rot[J.HAND_R])[2];
  return { at: [at[0] - x, at[1] - y, z - at[2]], d: [d[0], d[1], -d[2]] };
};
const off = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

/** His own view frame by frame from the ready hold, the guard from frame 0 to `to`, `met` at a frame. */
const own = (to: number, met?: [number, 'block' | 'parry'], hunter = false) => {
  const body = createBody();
  body.wear(0, undefined, false, false, hunter);
  const p = man({ blade: true, wield: true }) as PlayerState;
  watch(p, 90, body);
  return Array.from({ length: to + 40 }, (_, k) => {
    p.guard = k < to ? Math.min(k + 1, GUARD_FULL) : 0;
    if (k === met?.[0]) {
      body.parried(met[1]);
    }
    body.update(p, DT);
    return held(body.pose([0, EYE, 0], 0, 0)!, [0, EYE, 0]);
  });
};
/** A move of the pose report as others see him, seen from his feet. */
const seen = (move: string, frames: number, role = 'marine') => {
  const out: { d: number[]; at: number[]; feet: number; pelvis: number; s: Solved }[] = [];
  replay({ role, move, frames, weapon: role === 'ninja' ? 'kit' : 'katana' }, ({ p, s }) => {
    out.push({
      ...held(s, [p.x, p.y, p.z]),
      feet: Math.min(s.pos[J.FOOT_L][1], s.pos[J.FOOT_R][1]) - p.y,
      pelvis: s.pos[J.PELVIS][1] - p.y,
      s: { pos: s.pos.map(v => [...v]), rot: s.rot.map(v => [...v]) } as Solved,
    });
  });
  return out;
};

describe("the katana's held guard", () => {
  it('is across his view within 0.1 s and still by 0.2, under the crosshair', () => {
    const f = own(60);
    expect(f[5].d[0]).toBeGreaterThan(0.6);
    expect(off(f[12].d, f[40].d)).toBeLessThan(0.1);
    for (const { at, d } of f.slice(6, 60)) {
      // Where the blade crosses the middle of the view, it is well below it.
      expect(at[1] - (at[0] / d[0]) * d[1]).toBeLessThan(-0.15);
    }
  });

  it('never throws his fists up before his eyes on its way up, down or back from a parry', () => {
    for (const { at } of [...own(60), ...own(60, [7, 'parry']).slice(24)]) {
      expect(at[1]).toBeLessThan(-0.2);
    }
  });

  it('gives under a block, and sweeps to the other side in a parry, then is back', () => {
    const [still, block, parry] = [own(80), own(80, [20, 'block']), own(80, [20, 'parry'])];
    expect(block[23].at[2]).toBeLessThan(still[23].at[2] - 0.04);
    expect(block[23].d[0]).toBeGreaterThan(0.4);
    // Across the middle within 0.1 s of the clash, well over to the other side by 0.17.
    expect(parry[26].d[0]).toBeLessThan(-0.1);
    expect(parry[30].d[0]).toBeLessThan(-0.55);
    // A deep give, and a parry wider than the guard's own half of the view.
    expect(Math.min(...block.slice(20, 40).map(v => v.at[2]))).toBeLessThan(still[23].at[2] - 0.1);
    expect(Math.min(...parry.slice(20, 50).map(v => v.d[0]))).toBeLessThan(-0.85);
    for (const f of [block, parry]) {
      expect(off(f[60].d, still[60].d)).toBeLessThan(0.05);
    }
  });

  it("leaves the Hunter's blades alone", () => {
    // Asked for from the frame 0, or never.
    const [asked, never] = [own(30, undefined, true), own(0, undefined, true)];
    asked.slice(0, 30).forEach(({ d }, k) => expect(off(d, never[k].d)).toBeLessThan(1e-6));
  });

  it('is up across his chest, low on his hips, both fists on the grip, alive', () => {
    for (const role of ['marine', 'ninja']) {
      const f = seen('guard', 240, role);
      const pelvis = f.map(v => v.pelvis);
      expect(Math.max(...pelvis) - Math.min(...pelvis)).toBeGreaterThan(0.005);
      for (const { d, s } of f) {
        expect(d[0]).toBeGreaterThan(0.35);
        expect(d[1]).toBeGreaterThan(0.4);
        expect(off(s.pos[J.HAND_L], s.pos[J.HAND_R])).toBeLessThan(0.3);
      }
    }
  });

  it('throws a parried attacker open on his feet', () => {
    const f = seen('cutparried', 120);
    for (const { feet } of f.slice(33)) {
      expect(feet).toBeGreaterThan(-0.02);
    }
    const { s, d } = f[45];
    expect(off(s.pos[J.HAND_L], s.pos[J.HAND_R])).toBeGreaterThan(0.9);
    // The point up and off the one who parried.
    expect(d[1]).toBeGreaterThan(0.5);
    expect(off(f[119].s.pos[J.HAND_L], f[119].s.pos[J.HAND_R])).toBeLessThan(0.3);
  });

  it('keeps the katana in his own right hand as his cut is parried, the left one off it', () => {
    const body = createBody();
    const p = man({ blade: true, wield: true }) as PlayerState;
    watch(p, 90, body);
    const { ticks } = CUTS[CUT.LEFT];
    for (let k = 0; k < 10; k++) {
      Object.assign(p, { cut: CUT.LEFT, swing: ticks - k });
      body.update(p, DT);
    }
    let before: number[] | undefined;
    for (let k = OPEN_TICKS; k > -30; k--) {
      Object.assign(p, { swing: 0, zap: k > 0, stun: Math.max(k, 0) });
      body.update(p, DT);
      const s = body.pose([0, EYE, 0], 0, 0)!;
      const { at } = held(s, [0, EYE, 0]);
      if (k === OPEN_TICKS - 9) {
        expect(at[0]).toBeGreaterThan(0.15);
        expect(off(s.pos[J.HAND_L], s.pos[J.HAND_R])).toBeGreaterThan(0.5);
      }
      // No jump as the stumble ends.
      if (before && k < 4) {
        expect(off(at, before)).toBeLessThan(0.12);
      }
      before = at;
    }
  });

  it('is the same from the same inputs, and holds a moment past a hit', () => {
    const [a, b] = [createWard(3), createWard(3)];
    const p = man({ blade: true, wield: true, guard: 5 }) as PlayerState;
    for (const w of [a, b]) {
      fend(w, 'parry', 0.1);
      for (let i = 0; i < 20; i++) {
        wardOn(w, p, -1, DT);
      }
    }
    expect(a).toEqual(b);
    const up = a.s[4];
    fend(a, 'block');
    for (let i = 0; i < 5; i++) {
      wardOn(a, { ...p, guard: 0 }, -1, DT);
    }
    expect(a.s[4]).toBeGreaterThan(up - 0.1);
  });
});
