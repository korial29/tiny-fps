import { describe, expect, it } from 'vitest';
import { PLAYER_H, PLAYER_R } from '../../shared/constants/core';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { BUILD, JOINT, JOINTS, PARENT, axis, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { body } from './pose';
import { FLESH, HAIR, draw, at, bend, dist, edges, piece } from '../../../test/skin';

const KNEE = Math.PI / 2;

describe('skin', () => {
  it('stays within the budgets: far under 1900 vertices drawn, near (the face carved) under 12000 (rings measured on the soldier), close (within CLOSE, the face finest) under 36000', () => {
    const [far, near, close] = [0, 1, 3].map(lod => draw(lod).length / STRIDE);
    // 1800 until the far head got its marks and its nose (31 vertices, 28 triangles).
    expect(far).toBeLessThan(1900);
    expect(near).toBeLessThanOrEqual(12000);
    // 26000 until the close head took 2.5 times the neck's sides and finer rows (the user, 2026-11-08).
    // 34000 until the close arms took 24 sides (the user, 2026-11-09).
    // 36000 until the ears were carved (the user, 2026-11-14).
    // 37100 for the premolars and the caruncles (the user, 2026-12-04).
    expect(close).toBeLessThanOrEqual(37100);
    expect(far).toBeLessThan(near * 0.3);
    // Near carries the measured rings too, so it is less far below close than it was.
    expect(near).toBeLessThan(close * 0.45);
    // The vertices skinned each frame, per level: 296, 1674 and 5292 before the eyes' balls, the
    // irises, the lids and the far marks; 327, 1826 and 5768 with them.
    expect(body(0).w.length).toBeLessThan(340);
    expect(body(1).w.length).toBeLessThan(2000);
    // 6000 until the ears were carved: a rim, the ridge and its branches, the bowl, the flaps (the user, 2026-11-14).
    // 6400 for the premolars and the caruncles (the user, 2026-12-04).
    expect(body(3).w.length).toBeLessThan(6400);
    // The eye's own body: no head; the close sides (a round chest looking down), its arms' rings
    // doubled, and a thin wrist (the user, 2026-11-09: fewer angles, whatever the budget).
    expect(draw(2).length / STRIDE).toBeLessThan(12000);
  });

  it('is a 1.8 m runner on the floor, narrower than the player cylinder', () => {
    for (const lod of [0, 1, 3]) {
      const v = draw(lod);
      const [xs, ys, zs] = [0, 1, 2].map(k => v.filter((_, i) => i % STRIDE == k));
      expect(Math.min(...ys)).toBeGreaterThan(-0.01);
      expect(Math.min(...ys)).toBeLessThan(0.01);
      expect(Math.max(...ys)).toBeCloseTo(PLAYER_H, 2);
      expect(Math.max(...xs.map(Math.abs))).toBeLessThan(PLAYER_R * 0.8);
      expect(Math.max(...zs.map(Math.abs))).toBeLessThan(PLAYER_R * 0.8);
      // Shoulders wider than the hips, the toes ahead (-z) of the heels.
      expect(Math.max(...xs)).toBeGreaterThan(0.2);
      expect(Math.min(...zs)).toBeLessThan(-0.2);
    }
  });

  it('weights each vertex to one joint or two that touch, on its own side, summing to one', () => {
    for (const lod of [0, 1, 3]) {
      const s = body(lod);
      const mean = new Array(JOINTS).fill(0);
      const count = new Array(JOINTS).fill(0);
      for (let i = 0; i < s.w.length; i++) {
        // The skin's own joints after the rig's are the upper arms without their twist.
        const real = (k: number) => (k == JOINTS ? JOINT.ARM_R : k == JOINTS + 1 ? JOINT.ARM_L : k);
        const [a, b, w] = [real(s.j[i * 2]), real(s.j[i * 2 + 1]), s.w[i]];
        expect(w).toBeGreaterThanOrEqual(0);
        expect(w).toBeLessThanOrEqual(1);
        // The shoulder's side hangs on the chest and the arm, across the clavicle.
        expect(
          a == b ||
            PARENT[a] == b ||
            PARENT[b] == a ||
            (a == JOINT.CHEST && PARENT[PARENT[b]] == a) ||
            (b == JOINT.CHEST && PARENT[PARENT[a]] == b),
        ).toBe(true);
        for (const j of [a, b]) {
          mean[j] += s.v[i * 6];
          count[j]++;
        }
      }
      for (const j of [JOINT.ARM_L, JOINT.FOREARM_L, JOINT.THIGH_L, JOINT.SHIN_L, JOINT.FOOT_L]) {
        expect(mean[j] / count[j]).toBeLessThan(-0.05);
        expect(mean[j + 4] / count[j + 4]).toBeGreaterThan(0.05);
      }
      // Every joint that bends has skin on it.
      for (const j of [
        JOINT.PELVIS,
        JOINT.SPINE,
        JOINT.CHEST,
        JOINT.NECK,
        JOINT.HEAD,
        JOINT.TOE_L,
      ]) {
        expect(count[j]).toBeGreaterThan(0);
      }
    }
  });

  it('is the rest mesh in the rest pose, with unit normals, and walks with the pose', () => {
    const s = body(1);
    const v = draw(1);
    for (let i = 0; i < s.t.length; i++) {
      const k = s.t[i] * 6;
      for (let r = 0; r < 6; r++) {
        expect(v[i * STRIDE + r]).toBeCloseTo(s.v[k + r], 5);
      }
      expect(Math.hypot(v[i * STRIDE + 3], v[i * STRIDE + 4], v[i * STRIDE + 5])).toBeCloseTo(1, 4);
    }
    // Moved to a place and turned: every vertex goes with the feet origin, a quarter turn about y.
    const [x, y, z] = [3, 2, -5];
    const w = draw(1, rest([x, y, z], Math.PI / 2));
    for (let i = 0; i < s.t.length; i += 97) {
      const k = s.t[i] * 6;
      expect(w[i * STRIDE]).toBeCloseTo(x + s.v[k + 2], 4);
      expect(w[i * STRIDE + 1]).toBeCloseTo(y + s.v[k + 1], 4);
      expect(w[i * STRIDE + 2]).toBeCloseTo(z - s.v[k], 4);
    }
  });

  it('has no head for the eye: the trunk ends in a closed cap on the shoulders', () => {
    const v = draw(2);
    const colors = new Set<string>();
    for (let i = 0; i < v.length; i += STRIDE) {
      colors.add([v[i + 6], v[i + 7], v[i + 9]].join());
    }
    for (const c of [FLESH, HAIR]) {
      expect(colors.has(c.join())).toBe(false);
    }
    expect(Math.max(...v.filter((_, i) => i % STRIDE == 1))).toBeLessThan(1.52);
    // Close sides like the close runner's (the user, 2026-11-09: a round chest looking down), its trunk's rings not doubled.
    expect(v.length).toBeLessThan(draw(3).length);
    const s = body(2);
    const seen = new Map<string, number>();
    for (let i = 0; i < s.t.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [s.t[i + k], s.t[i + ((k + 1) % 3)]];
        const key = a < b ? `${a} ${b}` : `${b} ${a}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }
    }
    expect([...seen.values()].every(n => n == 2)).toBe(true);
  });

  it('is one closed surface: every edge joins two triangles wound the same way round', () => {
    for (const lod of [0, 1, 2, 3]) {
      const s = body(lod);
      const dir = new Set<string>();
      for (let i = 0; i < s.t.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const key = `${s.t[i + k]} ${s.t[i + ((k + 1) % 3)]}`;
          // The same direction twice would be a fold or a second surface on top.
          expect(dir.has(key)).toBe(false);
          dir.add(key);
        }
      }
      for (const key of dir) {
        const [a, b] = key.split(' ');
        if (!dir.has(`${b} ${a}`)) {
          // Only the edges of the face's pieces: sheets laid on the head, their rims in it.
          for (const k of [a, b]) {
            expect(piece(s, +k)).toBe(true);
          }
        }
      }
      // Each vertex is its own: the limbs share the trunk's at the hips and the armpits.
      const places = new Set(
        Array.from({ length: s.w.length }, (_, i) =>
          [...s.v.slice(i * 6, i * 6 + 3)].map(v => v.toFixed(4)).join(),
        ),
      );
      expect(places.size).toBe(s.w.length);
    }
  });

  it('is a runner and not a heap of tubes: its volume is that of a person', () => {
    // The divergence theorem on the closed mesh: an overlap would count twice.
    const s = body(2);
    let volume = 0;
    for (let i = 0; i < s.t.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => [...s.v.slice(s.t[i + k] * 6, s.t[i + k] * 6 + 3)]);
      volume +=
        (a[0] * (b[1] * c[2] - b[2] * c[1]) -
          a[1] * (b[0] * c[2] - b[2] * c[0]) +
          a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6;
    }
    // A trunk, arms and legs of those widths, a soldier's build: about 0.095 m3 with no head.
    expect(volume).toBeGreaterThan(0.05);
    expect(volume).toBeLessThan(0.1);
  });

  it('shades the joins as one surface: the shoulders and the hips turn no more than the rest', () => {
    const s = body(1);
    const seen = new Set<string>();
    const turned = { join: 0, loft: 0 };
    for (let i = 0; i < s.t.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [s.t[i + k], s.t[i + ((k + 1) % 3)]];
        const key = a < b ? `${a} ${b}` : `${b} ${a}`;
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        const angle =
          (Math.acos(
            Math.min(
              1,
              s.v[a * 6 + 3] * s.v[b * 6 + 3] +
                s.v[a * 6 + 4] * s.v[b * 6 + 4] +
                s.v[a * 6 + 5] * s.v[b * 6 + 5],
            ),
          ) *
            180) /
          Math.PI;
        // The rings where the limbs hang: the top of the sleeves (outside the armpit) and the
        // pelvis' sides. The crotch and the armpit are creases on purpose.
        const at = (v: number, y: number, x: number) =>
          Math.abs(s.v[v * 6 + 1] - y) < 1e-4 && Math.abs(s.v[v * 6]) > x;
        const join = [a, b].some(v => at(v, 1.31, 0.2) || at(v, 0.93, 0.1));
        turned[join ? 'join' : 'loft'] = Math.max(turned[join ? 'join' : 'loft'], angle);
      }
    }
    expect(turned.join).toBeLessThan(turned.loft);
    // 62 degrees at the back of the armpit since the shoulders came in (the user, 2026-11-08).
    expect(turned.join).toBeLessThan(65);
  });

  it('relaxes the eye’s own shoulders once posed, and only its: no pole, unit normals', () => {
    const r = body(2).r!;
    expect(r.k.length).toBeGreaterThan(200);
    expect([0, 1, 3].every(lod => body(lod).r === undefined)).toBe(true);
    // The arms up before the eye, as a katana holds them: the shoulders bend hard.
    const p = bend(JOINT.ARM_R, axis([1, 0, 0], -1.4));
    const v = draw(2, p);
    for (let i = 0; i < v.length; i += STRIDE) {
      expect(Math.hypot(v[i + 3], v[i + 4], v[i + 5])).toBeCloseTo(1, 4);
    }
  });

  it('relaxes the close armpits into a fold: nothing in front of them turned back, no row crossed', () => {
    const s = body(3);
    const P = (k: number) => [0, 1, 2].map(d => s.v[k * 6 + d]);
    let n = 0;
    for (let i = 0; i < s.t.length; i += 3) {
      const t = [s.t[i], s.t[i + 1], s.t[i + 2]].map(P);
      const c = [0, 1, 2].map(d => (t[0][d] + t[1][d] + t[2][d]) / 3);
      if (
        Math.abs(c[0]) > 0.05 &&
        Math.abs(c[0]) < 0.13 &&
        c[1] > 1.38 &&
        c[1] < 1.44 &&
        c[2] < -0.08
      ) {
        const [u, v] = [1, 2].map(j => [0, 1, 2].map(d => t[j][d] - t[0][d]));
        const z = u[0] * v[1] - u[1] * v[0];
        const l = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], z);
        // The front of the chest faces forward (-z), wound outward.
        expect(z / l).toBeLessThan(-0.3);
        n++;
      }
    }
    // 21 of them until the chest widened by 7 mm a side under the armpits (the user, 2026-11-18):
    // the same triangles, three of them now with their middle past the 13 cm, where the fold's own
    // triangle (the sleeve's inside, facing back) is.
    expect(n).toBeGreaterThan(17);
  });

  it('stands the seat a little out behind the small of the back, not far, the front of the hips kept (the user, 2026-12-29)', () => {
    // How far out behind it stands, his and hers: 5.5 and 6.2 cm before; flat under the least.
    for (const [build, least, most] of [
      [BUILD.MALE, 0.035, 0.041],
      [BUILD.FEMALE, 0.042, 0.048],
    ]) {
      const [own, his] = [body(1, build), body(1)];
      /** The ring at the height `y` on his mesh, which hers keeps the vertices of: its back and its front. */
      const ring = (y: number) => {
        const zs = Array.from(his.w, (_, i) => i)
          .filter(i => Math.abs(his.v[i * 6 + 1] - y) < 1e-4 && Math.abs(his.v[i * 6]) < 0.2)
          .map(i => own.v[i * 6 + 2]);
        return [Math.max(...zs), -Math.min(...zs)];
      };
      const [small] = ring(1.03);
      const [seat, under, thigh] = [0.93, 0.85, 0.79].map(y => ring(y)[0]);
      expect(seat - small).toBeGreaterThan(least);
      expect(seat - small).toBeLessThan(most);
      // One line down into the back of the thigh.
      expect(Math.abs(seat - under)).toBeLessThan(0.003);
      expect(under).toBeGreaterThan(thigh + 0.01);
      // The belly and the front of the thighs where they were, within 2 mm.
      for (const [y, front] of [
        [0.99, build ? 0.1222 : 0.126],
        [0.93, 0.124],
        [0.85, 0.114],
        [0.79, 0.116],
      ]) {
        expect(Math.abs(ring(y)[1] - front)).toBeLessThan(0.002);
      }
    }
  });

  it('keeps the surface continuous when a joint bends 90 degrees, and creases the inside', () => {
    const base = draw(1);
    const rest0 = edges(base);
    const x = (a: number) => axis([1, 0, 0], a);
    for (const [j, q] of [
      [JOINT.SHIN_R, x(-KNEE)],
      [JOINT.THIGH_R, x(KNEE)],
      [JOINT.FOREARM_L, x(KNEE)],
      [JOINT.ARM_R, x(KNEE)],
      [JOINT.SPINE, x(-KNEE / 2)],
    ] as [number, Quat][]) {
      const v = draw(1, bend(j, q));
      const e = edges(v);
      // A neighbour stays a neighbour: no edge grows past twice its length and a few centimetres.
      // (the armpit's skin stretches more, as the arm leaves it)
      e.forEach((l, i) => expect(l).toBeLessThan(rest0[i] * (j == JOINT.ARM_R ? 4 : 2) + 0.03));
      for (let i = 0; i < v.length; i += STRIDE) {
        expect(v.slice(i, i + STRIDE).every(Number.isFinite)).toBe(true);
        expect(Math.hypot(v[i + 3], v[i + 4], v[i + 5])).toBeCloseTo(1, 4);
        expect(Math.hypot(...at(v, i / STRIDE))).toBeLessThan(2.2);
      }
    }
    // The knee: the calf swings back, so the backs of the thigh and the calf come together and
    // the fronts part.
    const s = body(1);
    const between = (v: number[], back: boolean) => {
      const pick = (lo: number, hi: number) =>
        Array.from(s.t, (_, i) => i).filter(i => {
          const [x, y, z] = [s.v[s.t[i] * 6], s.v[s.t[i] * 6 + 1], s.v[s.t[i] * 6 + 2]];
          return x > 0.05 && y > lo && y < hi && (back ? z > 0.04 : z < -0.04);
        });
      const [thigh, calf] = [pick(0.55, 0.8), pick(0.25, 0.42)];
      return Math.min(...thigh.flatMap(i => calf.map(k => dist(at(v, i), at(v, k)))));
    };
    const bent = draw(1, bend(JOINT.SHIN_R, x(-KNEE)));
    expect(between(bent, true)).toBeLessThan(between(base, true) * 0.5);
    expect(between(bent, false)).toBeGreaterThan(between(base, false) * 0.9);
  });

  it('keeps the thickness of a bent elbow and knee, where linear blending pinches them', () => {
    const s = body(1);
    const bind = solve(rest()).pos;
    const bound = (y: number) =>
      Array.from({ length: s.w.length }, (_, i) => i).filter(
        i => Math.abs(s.v[i * 6 + 1] - y) < 1e-4 && s.v[i * 6] > 0.02,
      );
    /** The ring of the right limb at the joint, in order round it. */
    const rings = [
      [1.18, JOINT.FOREARM_R, 1],
      [0.49, JOINT.SHIN_R, -1],
    ].map(([y, j, d]) => {
      const ids = bound(y);
      const mid = [0, 2].map(r => ids.reduce((m, i) => m + s.v[i * 6 + r], 0) / ids.length);
      ids.sort(
        (a, b) =>
          Math.atan2(s.v[a * 6 + 2] - mid[1], s.v[a * 6] - mid[0]) -
          Math.atan2(s.v[b * 6 + 2] - mid[1], s.v[b * 6] - mid[0]),
      );
      return { ids, j, d };
    });
    /** The area of the ring's polygon, whatever plane it lies in. */
    const area = (p: Vec3[]) => {
      const c = [0, 1, 2].map(r => p.reduce((m, q) => m + q[r], 0) / p.length);
      const n = [0, 0, 0];
      p.forEach((q, i) => {
        const [a, b] = [q, p[(i + 1) % p.length]].map(r => r.map((v, k) => v - c[k]));
        n[0] += a[1] * b[2] - a[2] * b[1];
        n[1] += a[2] * b[0] - a[0] * b[2];
        n[2] += a[0] * b[1] - a[1] * b[0];
      });
      return Math.hypot(...n) / 2;
    };
    for (const { ids, j, d } of rings) {
      const straight = area(ids.map(i => Array.from(s.v.slice(i * 6, i * 6 + 3)) as Vec3));
      for (const deg of [90, 140]) {
        const pose = bend(j, axis([1, 0, 0], (d * deg * Math.PI) / 180));
        const solved = solve(pose);
        const v = draw(1, pose);
        // Where each vertex goes: with the skin, and with plain linear blending.
        const dual = new Map<number, Vec3>();
        s.t.forEach((k, h) => dual.set(k, at(v, h)));
        const linear = (i: number): Vec3 => {
          // The skin's own joints after the rig's are the upper arms without their twist.
          const real = (k: number) =>
            k == JOINTS ? JOINT.ARM_R : k == JOINTS + 1 ? JOINT.ARM_L : k;
          const [a, b, w] = [real(s.j[i * 2]), real(s.j[i * 2 + 1]), s.w[i]];
          const p = Array.from(s.v.slice(i * 6, i * 6 + 3)) as Vec3;
          const to = (k: number) =>
            turn(solved.rot[k], p.map((c, r) => c - bind[k][r]) as Vec3).map(
              (c, r) => c + solved.pos[k][r],
            );
          const [pa, pb] = [to(a), to(b)];
          return pa.map((c, r) => c * (1 - w) + pb[r] * w) as Vec3;
        };
        const [kept, pinched] = [area(ids.map(i => dual.get(i)!)), area(ids.map(linear))];
        expect(kept / straight).toBeGreaterThan(0.85);
        expect(kept / straight).toBeLessThan(1.15);
        expect(pinched / straight).toBeLessThan(0.85);
      }
    }
  });
});
