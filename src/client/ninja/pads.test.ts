import { describe, expect, it } from 'vitest';
import { SASH } from '../armor/regions/colours';
import { FORGED, GLOSS, STRIDE } from '../mesh';
import { BELL } from '../armor/bell/data';
import { BAND } from '../armor/bell/shape';
import { AFT, CROWN, FORE, LAMES, LIP, SLATE } from './data/pads';
import { LAME_QUADS, pads } from './pads';
import { COLLAR_CLOTH } from './collar';
import { JOINT as J, rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

describe("pads, the ninja's shoulder pads and collar", () => {
  const pose = solve(rest());
  const out: number[] = [];
  pads(out, pose, 0, [0.9, 0.1, 0.1]);
  const pts = Array.from({ length: out.length / STRIDE }, (_, i) =>
    out.slice(i * STRIDE, i * STRIDE + STRIDE),
  );
  const [arm, neck] = [pose.pos[J.ARM_R], pose.pos[J.NECK]];

  it('is whole triangles of finite points and unit normals, wound the way they face', () => {
    expect(pts.length % 3).toBe(0);
    for (let i = 0; i < pts.length; i += 3) {
      const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]];
      expect([...a, ...b, ...c].every(Number.isFinite)).toBe(true);
      expect(Math.hypot(a[3], a[4], a[5])).toBeCloseTo(1, 3);
      const [e, f] = [b.map((v, j) => v - a[j]), c.map((v, j) => v - a[j])];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      // Its corners turn about its normal: a piece mirrored without its order swapped would fail.
      expect(n[0] * a[3] + n[1] * a[4] + n[2] * a[5]).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('is the same on both shoulders, its ends out past the arms, turned down onto them and round (the user, 2026-11-17)', () => {
    const xs = pts.map(p => p[0]);
    expect(Math.max(...xs)).toBeCloseTo(-Math.min(...xs), 6);
    expect(Math.max(...xs)).toBeGreaterThan(arm[0] + 0.03);
    // It kicked up over the joint; it folds down onto the arm, under the top of the shoulder.
    const tip = pts.find(p => p[0] == Math.max(...xs))!;
    expect(tip[1]).toBeLessThan(arm[1] + 0.03);
    // The longest lame, drawn first, at its row nearest 5/6 of the way along (its rows end closer
    // round its rolled end): a straight taper to a point was 0.3 of its widest there, a round end is 0.7.
    const lame = pts.slice(0, LAME_QUADS * 6);
    const wide = (ps: number[][]) =>
      Math.max(...ps.map(p => p[2])) - Math.min(...ps.map(p => p[2]));
    const x = arm[0] + LAMES[0][0] + ((LAMES[0][1] - LAMES[0][0]) * 5) / 6;
    const row = lame.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b - x) ? p[0] : b), Infinity);
    expect(wide(lame.filter(p => Math.abs(p[0] - row) < 1e-6)) / wide(lame)).toBeGreaterThan(0.6);
  });

  it('wraps the front of the shoulder and the back too, low on it (the user, 2026-11-13, then 2026-11-17)', () => {
    expect(FORE.wide).toBeGreaterThanOrEqual(1.2);
    expect(AFT.wide).toBeGreaterThanOrEqual(1.1);
    // Round over the shoulder, and not plunging as steeply (the user, 2026-11-13).
    expect(CROWN).toBeGreaterThanOrEqual(2);
    expect(FORE.fall).toBeLessThan(1.6);
    // The right pad's edges fore and aft of its arm's joint, the collar left out: both reach well
    // past the joint and hang well under it, the back the lower (the user, 2026-11-17: round to
    // the back).
    // (2026-12-11: a cap over the deltoid, no longer a sode hanging well under it.)
    // The right pad's lames, drawn first: not the padding under them.
    const pad = pts
      .slice(0, LAMES.length * LAME_QUADS * 6)
      .filter(p => Math.abs(p[0] - arm[0]) < 0.06 && Math.abs(p[0]) > 0.13);
    const [fore, aft] = [
      pad.filter(p => p[2] < arm[2] - 0.05),
      pad.filter(p => p[2] > arm[2] + 0.05),
    ];
    const reach = (ps: number[][]) => Math.max(...ps.map(p => Math.abs(p[2] - arm[2])));
    const low = (ps: number[][]) => Math.min(...ps.map(p => p[1]));
    expect(reach(fore)).toBeGreaterThan(0.06);
    expect(reach(aft)).toBeGreaterThan(0.07);
    // No lower than the deltoid's middle (the user, 2026-12-25: smaller, close on the shoulder).
    expect(low(fore)).toBeLessThan(arm[1] + 0.02);
    expect(low(fore)).toBeGreaterThan(arm[1] - 0.045);
    // The front now the lower (the user, 2026-12-11: cover the shoulders a little more in front).
    expect(low(fore)).toBeLessThan(low(aft));
    // Close on the shoulder: its crest over the joint (it stood 9 cm over it).
    const over = pad.filter(p => Math.abs(p[0] - arm[0]) < 0.012);
    expect(Math.max(...over.map(p => p[1]))).toBeLessThan(arm[1] + 0.08);
  });

  it('is a small cap over the deltoid, not a sode (the user, 2026-12-11: less wide, closer to a ninja)', () => {
    // Smaller again (the user, 2026-12-25): the longest lame ends at most 3.8 cm past the arm's joint
    // (it was 5.5), the widest at most 6 cm each side of its crease (it was 7.5); the lowest still
    // the longest and the widest.
    expect(Math.max(...LAMES.map(l => l[1]))).toBeLessThanOrEqual(0.038);
    expect(Math.max(...LAMES.map(l => l[2]))).toBeLessThanOrEqual(0.06);
    LAMES.slice(1).forEach((l, i) => {
      expect(l[1]).toBeLessThan(LAMES[i][1]);
      expect(l[2]).toBeLessThan(LAMES[i][2]);
    });
    // As built, at rest: the right pad's lames end no further than that past the joint.
    const lames = pts.slice(0, LAMES.length * LAME_QUADS * 6);
    expect(Math.max(...lames.map(p => p[0] - arm[0]))).toBeLessThanOrEqual(0.0381);
    // Fore and aft, the front half FORE.wide and the back AFT.wide of that, round the crease 1 cm behind the joint.
    expect(Math.min(...lames.map(p => p[2] - arm[2]))).toBeGreaterThanOrEqual(
      -0.06 * FORE.wide + 0.01 - 1e-3,
    );
    expect(Math.max(...lames.map(p => p[2] - arm[2]))).toBeLessThanOrEqual(
      0.06 * AFT.wide + 0.01 + 1e-3,
    );
  });

  it("makes the collar of brown cloth, matte, whatever the pads' colour (the user, 2026-11-13)", () => {
    const worn: number[] = [];
    pads(worn, pose, 0, SASH);
    // The collar comes after both pads, their lames and their lacing.
    const shoulders: number[] = [];
    pads(shoulders, pose, 0, SASH, false, SASH, false, undefined, true);
    const from = shoulders.length;
    expect(worn.length).toBeGreaterThan(from);
    for (let i = from; i < worn.length; i += STRIDE) {
      expect(worn[i + 8]).toBe(-1);
      const k = worn[i + 6] / COLLAR_CLOTH[0];
      expect(worn[i + 7]).toBeCloseTo(COLLAR_CLOTH[1] * k, 6);
      expect(worn[i + 9]).toBeCloseTo(COLLAR_CLOTH[2] * k, 6);
    }
    // The pads' tops in their own slate whatever the colour given (the user, 2026-12-25), forged; the
    // marine's bells in the colour given, glossy.
    const tops = (v: number[], to: number, rgb: number[]) =>
      Array.from({ length: to / STRIDE }, (_, i) =>
        v.slice(i * STRIDE, i * STRIDE + STRIDE),
      ).filter(p => p[6] == rgb[0]);
    expect(tops(worn, from, SLATE).length).toBeGreaterThan(0);
    expect(tops(worn, from, SLATE).every(p => p[8] == FORGED)).toBe(true);
    const bells: number[] = [];
    pads(bells, pose, 0, SASH, true);
    expect(tops(bells, bells.length, SASH).length).toBeGreaterThan(0);
    expect(tops(bells, bells.length, SASH).every(p => p[8] == GLOSS)).toBe(true);
  });

  it('stands a collar round the back of the neck, open in front', () => {
    const near = pts.filter(p => Math.hypot(p[0], p[2] - neck[2]) < 0.13 && p[1] > neck[1] + 0.03);
    expect(Math.max(...near.map(p => p[2]))).toBeGreaterThan(neck[2] + 0.09);
    // Nothing of it before the throat.
    expect(near.some(p => Math.abs(p[0]) < 0.04 && p[2] < neck[2])).toBe(false);
  });

  it('stands clear of the shoulder under it, on him and on her (the user, 2026-11-13: it went into the shoulder)', () => {
    for (const build of [0, 1]) {
      const at = solve(rest([0, 0, 0], 0, build));
      const [worn, bare]: number[][] = [[], []];
      pads(worn, at, build);
      skin(bare, body(1, build), at, palette([1, 1, 1]));
      const joint = at.pos[J.ARM_R];
      // The skin's top round the joint, in cells of 1 cm.
      const top = new Map<string, number>();
      for (let i = 0; i < bare.length; i += 3 * STRIDE) {
        for (let u = 0; u <= 8; u++) {
          for (let w = 0; w <= 8 - u; w++) {
            const c = [u / 8, w / 8, 1 - (u + w) / 8];
            const p = [0, 1, 2].map(j =>
              c.reduce((sum, f, q) => sum + bare[i + q * STRIDE + j] * f, 0),
            );
            const key = `${Math.round(p[0] * 100)},${Math.round(p[2] * 100)}`;
            top.set(key, Math.max(top.get(key) ?? -9, p[1]));
          }
        }
      }
      let under = 0;
      // The right pad's lames, drawn first.
      for (let i = 0; i < LAMES.length * LAME_QUADS * 6 * STRIDE; i += STRIDE) {
        const [x, y, z] = [worn[i], worn[i + 1], worn[i + 2]];
        // But their inner ends, turned down onto it (the user, 2026-12-25: they floated).
        if (Math.abs(x - joint[0]) < 0.12 && x - joint[0] > LAMES[0][0] + LIP.len) {
          under += +(y < (top.get(`${Math.round(x * 100)},${Math.round(z * 100)}`) ?? -9) + 0.002);
        }
      }
      expect(under).toBe(0);
    }
  });
});

describe("the marine's shoulder bells (the user, 2026-11-13, on a picture of a trooper's armour)", () => {
  it('is a round shell over each shoulder, hanging over the top of the arm, clear of its skin', () => {
    const pose = solve(rest());
    const v: number[] = [];
    pads(v, pose, 0, [0.9, 0.9, 0.9], true);
    expect(v.length % (3 * STRIDE)).toBe(0);
    const skinV: number[] = [];
    skin(skinV, body(1), pose, palette([1, 0, 0]));
    for (const side of [1, -1]) {
      const at = pose.pos[side > 0 ? J.ARM_R : J.ARM_L];
      const mine: number[][] = [];
      for (let i = 0; i < v.length; i += STRIDE) {
        expect(Math.hypot(v[i + 3], v[i + 4], v[i + 5])).toBeCloseTo(1, 4);
        if (v[i] * side > 0) {
          mine.push([v[i] - at[0], v[i + 1] - at[1], v[i + 2] - at[2]]);
        }
      }
      // Over the joint, down the arm by BELL.len, out past the arm.
      // (its back swells over the shoulder blade: within 5 % of its length).
      const top = Math.max(...mine.map(p => p[1]));
      expect(top).toBeGreaterThanOrEqual(BELL.top - 1e-6);
      expect(top).toBeLessThan(BELL.top + 0.05 * BELL.len);
      expect(Math.min(...mine.map(p => p[1]))).toBeCloseTo(BELL.top - BELL.len, 3);
      expect(Math.max(...mine.map(p => p[0] * side))).toBeGreaterThan(0.08);
      // No skin of the arm comes through its outer half.
      for (let i = 0; i < skinV.length; i += STRIDE) {
        const [x, y, z] = [(skinV[i] - at[0]) * side, skinV[i + 1] - at[1], skinV[i + 2] - at[2]];
        if (x > 0.02 && y > BELL.top - BELL.len + 0.03 && y < BELL.top) {
          expect(((x - BELL.x) / BELL.r[0]) ** 2 + (z / BELL.r[1]) ** 2).toBeLessThan(1);
        }
      }
    }
  });
  it("has a band round each bell in its own colour: the astronaut's team colour on his white (the user, 2026-11-13)", () => {
    const v: number[] = [];
    pads(v, solve(rest()), 0, [0.85, 0.86, 0.88], true, [0.1, 0.9, 0.2]);
    const band = [];
    for (let i = 0; i < v.length; i += STRIDE) {
      if (v[i + 6] == 0.1 && v[i + 7] == 0.9) {
        band.push(v[i]);
      }
    }
    expect(BAND.rows.length).toBeGreaterThan(0);
    expect(band.some(x => x > 0)).toBe(true);
    expect(band.some(x => x < 0)).toBe(true);
    // Without a band colour of its own, the bell is all one colour.
    const plain: number[] = [];
    pads(plain, solve(rest()), 0, [0.9, 0.2, 0.1], true);
    for (let i = 0; i < plain.length; i += STRIDE) {
      expect(plain[i + 7] == 0.9).toBe(false);
    }
  });
});

describe('pads on a far runner (the user, 2026-11-14: lags in a match)', () => {
  const pose = solve(rest());
  const draw = (marine: boolean, far: boolean) => {
    const v: number[] = [];
    pads(v, pose, 0, [0.9, 0.9, 0.9], marine, [0.1, 0.9, 0.2], far);
    return Array.from({ length: v.length / STRIDE }, (_, i) =>
      v.slice(i * STRIDE, i * STRIDE + STRIDE),
    );
  };
  const box = (ps: number[][]) =>
    [0, 1, 2].flatMap(d => [Math.min(...ps.map(p => p[d])), Math.max(...ps.map(p => p[d]))]);

  it('takes under a third of the vertices, in the same place, the band still round the bell', () => {
    for (const marine of [false, true]) {
      const [near, far] = [draw(marine, false), draw(marine, true)];
      expect(far.length * 3).toBeLessThan(near.length);
      expect(far.length % 3).toBe(0);
      box(far).forEach((b, i) => expect(Math.abs(b - box(near)[i])).toBeLessThan(0.01));
      const band = (ps: number[][]) => ps.filter(p => p[6] == 0.1 && p[7] == 0.9);
      if (marine) {
        expect(band(far).length).toBeGreaterThan(0);
        const ys = (ps: number[][]) => ps.map(p => p[1]);
        expect(Math.min(...ys(band(far)))).toBeCloseTo(Math.min(...ys(band(near))), 4);
        expect(Math.max(...ys(band(far)))).toBeCloseTo(Math.max(...ys(band(near))), 4);
      }
    }
  });
});
