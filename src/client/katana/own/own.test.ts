import { describe, expect, it } from 'vitest';
import { chained } from '../../../shared/blade';
import { CUTS } from '../../../shared/constants/blade';
import { STILL } from '../../../shared/physics';
import { CUT } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { swordBody } from '../../../../test/swordsman';
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import { ends } from '../sword';
import { FROM, OWN, isOwn } from './data';
import { curve, sample } from './spline';
import { CURVES, WAYS, ownTrunk } from './track';

const DT = 1 / 60;
const man = (o: Partial<PlayerState>) =>
  ({
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ...STILL },
    ...{ wield: true, blade: true, ...o },
  }) as PlayerState;
const gap = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

/** A cut in his own view, tick by tick from the guard: the tip and the elbows before the eye (right, up, ahead), the view's roll. */
const swung = (cut: number, hunter = false) => {
  const body = swordBody();
  body.wear(0, undefined, !hunter, false, hunter);
  const at = (swing: number) => {
    body.update(man({ cut, swing }), DT);
    const s = body.pose([0, 1.6, 0], body.spun(), 0)!;
    const [c, n] = [Math.cos(body.spun()), Math.sin(body.spun())];
    const cam = (v: Vec3) => [v[0] * c - v[2] * n, v[1] - 1.6, -v[0] * n - v[2] * c];
    return {
      tip: cam(ends(s.pos[J.HAND_R], s.rot[J.HAND_R])[1]),
      elbows: [J.FOREARM_L, J.FOREARM_R].map(j => cam(s.pos[j] as Vec3)),
      roll: body.tilt(),
    };
  };
  for (let i = 0; i < 60; i++) {
    at(0);
  }
  return Array.from({ length: CUTS[cut].ticks + 1 }, (_, i) => at(CUTS[cut].ticks - i));
};

describe('the plain cuts in his own view (the user, 2026-12-26: fluid, ample, realistic)', () => {
  it.each([CUT.LEFT, CUT.RIGHT, CUT.SLASH])(
    'draws cut %i as one arc: one peak of speed near the strike, slow at both turns',
    cut => {
      const tips = swung(cut).map(v => v.tip);
      const speed = tips.slice(1).map((v, i) => gap(v, tips[i]) / DT);
      const { strike, ticks } = CUTS[cut];
      const peak = Math.max(...speed);
      const top = speed.indexOf(peak);
      expect(Math.abs(top + 1 - strike)).toBeLessThan(4);
      // An arc the eye can follow: 44 to 52 m/s was too fast.
      expect(peak).toBeLessThan(33);
      // From the top of the wind-up to the end of the follow-through, up to the peak and down from it.
      const low = (a: number, b: number) => speed.indexOf(Math.min(...speed.slice(a, b)), a);
      const [a, b] = [low(4, top), low(top, Math.min(top + 12, ticks))];
      for (let i = a + 1; i <= b; i++) {
        const back = i <= top ? speed[i - 1] - speed[i] : speed[i] - speed[i - 1];
        expect(back, `cut ${cut}, tick ${i}`).toBeLessThan(0.08 * peak);
      }
      expect(speed[a]).toBeLessThan(0.3 * peak);
      expect(speed[b]).toBeLessThan(0.3 * peak);
    },
  );

  it('takes the cuts across from one side of the view out to the other, the fists with them', () => {
    // The tip's share of the half width (the user, 2026-12-26: "ampler, further, even if the blade
    // leaves the screen").
    for (const [cut, way] of [
      [CUT.LEFT, 1],
      [CUT.RIGHT, -1],
    ]) {
      const across = swung(cut).map(({ tip }) => (way * tip[0]) / Math.max(tip[2], 0.05) / 1.244);
      expect(Math.min(...across.slice(0, CUTS[cut].strike))).toBeLessThan(-1);
      expect(Math.max(...across.slice(CUTS[cut].strike))).toBeGreaterThan(1);
    }
  });

  it('takes the slash from high on the right through the crosshair to low on the left, and rolls the view with it', () => {
    const f = swung(CUT.SLASH);
    const { strike } = CUTS[CUT.SLASH];
    expect(gap(f[strike].tip.slice(0, 2), [0, 0])).toBeLessThan(0.12);
    expect(f[8].tip[0]).toBeGreaterThan(0.25);
    expect(f[8].tip[1]).toBeGreaterThan(0.55);
    // Well past the target: out of the view, low on the left.
    expect(Math.min(...f.map(v => v.tip[0]))).toBeLessThan(-0.85);
    expect(Math.min(...f.map(v => v.tip[1]))).toBeLessThan(-0.75);
    const roll = f.map(v => v.roll);
    expect(Math.max(...roll) - Math.min(...roll)).toBeGreaterThan(0.02);
    expect(Math.max(...roll.map(Math.abs))).toBeLessThan(0.08);
  });

  it('keeps the elbows low, out of the middle of the view', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      for (const [i, { elbows }] of swung(cut).entries()) {
        for (const e of elbows) {
          // Under it by over half of the view's half height at its depth, or behind the eye.
          expect(e[2] < 0.05 || e[1] / e[2] < -0.4, `cut ${cut}, tick ${i}: ${e}`).toBe(true);
        }
      }
    }
  });

  it('brings the sleeves in with no jerk', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      const all = swung(cut).map(v => v.elbows);
      for (const side of [0, 1]) {
        // Metres a tick: no tick of an elbow's way stands out from the two beside it.
        const step = all.slice(1).map((v, i) => gap(v[side], all[i][side]));
        for (let i = 1; i < step.length - 1; i++) {
          // Beside the eye or behind it, he sees none of it.
          if (Math.min(all[i][side][2], all[i + 1][side][2]) < 0.1) {
            continue;
          }
          expect(step[i], `cut ${cut}, elbow ${side}, tick ${i}`).toBeLessThan(
            Math.max(step[i - 1], step[i + 1]) + 0.035,
          );
        }
      }
    }
  });

  it('carries the trunk forward behind the thrust', () => {
    expect(Math.max(...OWN[CUT.THRUST].lunge!.map(k => k[1]))).toBeGreaterThan(0.1);
  });

  it('staggers the trunk, the hands and the blade', () => {
    for (const { hands, blade, trunk } of OWN.slice(1)) {
      expect(trunk[0][0]).toBeLessThan(hands[0][0]);
      expect(hands[0][0]).toBeLessThan(blade[0][0] + 1.5);
    }
  });

  it("leaves the heavy cuts and the Hunter's blades to their own keys", () => {
    expect([CUT.ARC_L, CUT.ARC_R].some(isOwn)).toBe(false);
    expect(swung(CUT.SLASH, true).every(v => v.roll === 0)).toBe(true);
  });
});

describe('the ways from a cut into the next', () => {
  it('leaves one and meets the other in place and in speed', () => {
    WAYS.forEach((way, c) =>
      way.forEach((w, i) => {
        const { ticks } = CUTS[c];
        const from = CURVES[c][i];
        expect(gap(sample(w, (FROM - 1) * ticks, []), sample(from, FROM * ticks, []))).toBeLessThan(
          1e-9,
        );
        const e = 1e-3;
        const slope = (k: typeof w, t: number, d: number) =>
          sample(k, t + d, []).map((v, j) => (v - sample(k, t, [])[j]) / d);
        const to = w.keys.at(-1)![0];
        expect(gap(slope(w, to, -e), slope(CURVES[chained(c)][i], to, -e))).toBeLessThan(0.01);
      }),
    );
  });

  it('takes a plain cut out of one with no way here', () => {
    const flow = { from: 1, to: 0, before: 9 } as Parameters<typeof ownTrunk>[2];
    expect(ownTrunk(CUT.LEFT, 0.2, flow)).toEqual([...ownTrunk(CUT.LEFT, 0.2)]);
  });
});

describe('curve', () => {
  it('goes through its keys with no corner in its speed, at rest at its ends', () => {
    const c = curve([
      [0, 0],
      [1, 2],
      [3, -1],
      [4, 0],
    ]);
    expect([0, 1, 3, 4].map(t => sample(c, t, [])[0])).toEqual(
      [0, 2, -1, 0].map(v => expect.closeTo(v, 9)),
    );
    for (const t of [1, 3]) {
      const [a, b] = [t - 1e-6, t + 1e-6].map(u => sample(c, u, [], 0, true)[0]);
      expect(a).toBeCloseTo(b, 4);
    }
    expect(sample(c, 0, [], 0, true)[0]).toBeCloseTo(0, 6);
    expect(sample(c, 4, [], 0, true)[0]).toBeCloseTo(0, 6);
  });
});
