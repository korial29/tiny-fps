import { describe, expect, it } from 'vitest';
import { MUZZLE, gun } from './sidearm';
import { AXIS, SCREEN } from './plasma/body';
import { AXIS_AT } from './plasma/data';
import { GILT, SHINE, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { near, verts } from './testing';

const far = verts(gun(0));

describe('the gun model', () => {
  it('stays within the budget: a gun near is a few thousand vertices, one far about a third of that', () => {
    expect(near.length).toBeGreaterThan(400);
    // 2600 until the printed circuit on its flanks (the user, 2026-11-09); 3400 until the shaped
    // grip, its trigger, the details round the nose, the smooth hull and the grooved strips, the
    // hull's own line (the user, 2026-12-06); 5100 until the body after a reference picture, its
    // deck's panel, rod, sight, fins and wheels (the user, 2026-12-15); 6600 until its small
    // details, the lit pills, status lights, vents, screws and seams (the user, 2026-12-15); 7400
    // until the chrome's scratches (the user, 2026-12-15); 8600 until the details on its back, the
    // end cap, its plate, strip and port, the heat-sink fins and the rear sight (2026-12-15).
    expect(near.length).toBeLessThan(9800);
    expect(near.length % 3).toBe(0);
    expect(far.length).toBeGreaterThan(300);
    expect(far.length).toBeLessThan(near.length * 0.5);
  });

  it('has a long flat deck along its axis, a dark panel let into it, and a rod along its top left edge', () => {
    const up = AXIS[1];
    const fwd = (p: Vec3) => -p[2];
    // Faces square to the axis's up, over the receiver: the deck, from the screen's housing to the
    // front block, 10 cm and more of it.
    const deck = near.filter(v => dot(v.n, up) > 0.999 && Math.abs(v.p[0]) < 0.021 && v.p[1] > 0.1);
    expect(
      Math.max(...deck.map(v => fwd(v.p))) - Math.min(...deck.map(v => fwd(v.p))),
    ).toBeGreaterThan(0.1);
    // The panel's plate: dark, within the deck, from the screen's housing to the front block.
    const plate = deck.filter(v => Math.max(...v.c) < 0.13 && v.layer == SHINE);
    expect(plate.length).toBeGreaterThan(10);
    expect(Math.max(...plate.map(v => Math.abs(v.p[0])))).toBeLessThan(0.0165);
    expect(
      Math.max(...plate.map(v => fwd(v.p))) - Math.min(...plate.map(v => fwd(v.p))),
    ).toBeGreaterThan(0.1);
    // The rod: round, on the left only, over the deck's edge.
    const rod = near.filter(
      v => v.p[0] < -0.024 && v.p[0] > -0.037 && dot(v.n, up) > 0.3 && Math.abs(v.n[0]) > 0.3,
    );
    expect(rod.length).toBeGreaterThan(40);
    expect(
      near.filter(v => v.p[0] > 0.024 && v.p[0] < 0.037 && v.p[1] > 0.12 && fwd(v.p) > 0).length,
    ).toBeLessThan(rod.length / 4);
  });

  it('is built once per level', () => {
    expect(gun(1)).toBe(gun(1));
    expect(gun(0)).not.toBe(gun(1));
  });

  it('is finite, with unit normals', () => {
    for (const v of [...near, ...far]) {
      expect([...v.p, ...v.n, ...v.c].every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...v.n)).toBeCloseTo(1, 3);
    }
  });

  it('has its normals on the outside of every triangle: lit from its faces, not its insides', () => {
    for (let i = 0; i < near.length; i += 3) {
      const [a, b, c] = [near[i], near[i + 1], near[i + 2]];
      const [u, w] = [0, 1, 2].map(k => [b.p[k] - a.p[k], c.p[k] - a.p[k]]);
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const area = Math.hypot(...f);
      if (area > 1e-7) {
        // The mean of the vertex normals agrees with the face the triangle is wound to.
        const n = [0, 1, 2].map(k => a.n[k] + b.n[k] + c.n[k]);
        expect(f[0] * n[0] + f[1] * n[1] + f[2] * n[2]).toBeGreaterThan(0);
      }
    }
  });

  it('is chrome grey metal with cyan glow: unlit parts above 1 for the bloom, lit parts below it', () => {
    const glow = near.filter(v => v.layer == -2);
    // Polished, or satin (the slim hull under the gun and its groove, the user, 2026-12-06).
    const metal = near.filter(v => v.layer == SHINE || v.layer == GILT || v.layer == -1);
    expect(glow.length).toBeGreaterThan(60);
    expect(metal.length + glow.length).toBe(near.length);
    for (const v of glow) {
      // Cyan: green and blue over red; the hull's thin line dimmer, under the bloom (2026-12-06).
      expect(v.c[1]).toBeGreaterThan(0.8);
      expect(v.c[2]).toBeGreaterThan(v.c[0] * 2);
    }
    expect(glow.filter(v => v.c[1] > 1).length).toBeGreaterThan(glow.length / 2);
    for (const v of metal) {
      expect(Math.max(...v.c)).toBeLessThanOrEqual(1);
    }
    // Most of the metal is chrome grey (the user, 2026-12-15), no longer violet: its blue not over
    // its red (its sides a little warm, to read grey under the sky's blue); and polished, lit from
    // dark facing down to bright facing up.
    const grey = metal.filter(v => v.c[2] <= v.c[0] + 0.02 && Math.abs(v.c[1] - v.c[0]) < 0.08);
    expect(grey.length).toBeGreaterThan(metal.length * 0.7);
    const reds = metal.map(v => v.c[0]);
    expect(Math.max(...reds) - Math.min(...reds)).toBeGreaterThan(0.5);
  });

  it('has the screen at its back, dark, in a housing above the deck, facing back and up to the eye', () => {
    const n = unit(SCREEN.n);
    // Back and up, some 35 degrees up from straight back.
    expect(n[2]).toBeGreaterThan(0.75);
    expect(n[1]).toBeGreaterThan(0.45);
    // On it, the near black screen facing out of it (the status lights under it glow).
    const out = (p: Vec3) => dot(sub(p, SCREEN.at), n);
    const screen = near.filter(
      v => Math.abs(out(v.p) - 0.0003) < 1e-6 && dot(v.n, n) > 0.999 && v.layer != -2,
    );
    expect(screen.length).toBe(6);
    for (const v of screen) {
      expect(Math.max(...v.c)).toBeLessThan(0.03);
      expect(Math.abs(v.p[0])).toBeCloseTo(SCREEN.half[0], 6);
    }
    // Nothing of the gun in front of it, between it and the eye.
    expect(
      near.filter(
        v =>
          out(v.p) > 0.001 &&
          Math.abs(v.p[0]) < SCREEN.half[0] &&
          Math.abs(dot(sub(v.p, SCREEN.at), SCREEN.up)) < SCREEN.half[1],
      ),
    ).toHaveLength(0);
    // The housing is the highest of the gun, over the front block's sight, behind the deck's middle.
    const top = Math.max(...near.map(v => v.p[1]));
    expect(near.find(v => v.p[1] == top)!.p[2]).toBeGreaterThan(-0.02);
  });

  it('has a front block taller than the deck, a two-prong sight on it and glowing fins on its flanks', () => {
    const block = near.filter(v => -v.p[2] > 0.14 && -v.p[2] < 0.2);
    const deck = near.filter(v => -v.p[2] > 0.06 && -v.p[2] < 0.12 && Math.abs(v.p[0]) < 0.02);
    // The block's top over the deck at the same place along the axis (it falls 7.4 mm a decimetre).
    const top = (v: typeof near) =>
      Math.max(...v.filter(x => x.layer == GILT).map(x => dot(sub(x.p, AXIS_AT), AXIS[1])));
    expect(top(block)).toBeGreaterThan(top(deck) + 0.006);
    // The sight's two prongs: metal above the block's top on both sides of the middle, none in it.
    const prongs = block.filter(x => dot(sub(x.p, AXIS_AT), AXIS[1]) > 0.04);
    expect(prongs.some(x => x.p[0] > 0.0025) && prongs.some(x => x.p[0] < -0.0025)).toBe(true);
    expect(prongs.filter(x => Math.abs(x.p[0]) < 0.0025)).toHaveLength(0);
    // The fins' glow, on both flanks of the block.
    const fins = block.filter(x => x.layer == -2 && Math.abs(x.p[0]) > 0.04);
    expect(fins.some(x => x.p[0] > 0) && fins.some(x => x.p[0] < 0)).toBe(true);
  });

  it('is about a hand and a half long, with the muzzle on the tip of its nose', () => {
    const [x, y, z] = [0, 1, 2].map(k => [
      Math.min(...near.map(v => v.p[k])),
      Math.max(...near.map(v => v.p[k])),
    ]);
    expect(z[1] - z[0]).toBeGreaterThan(0.22);
    expect(z[1] - z[0]).toBeLessThan(0.35);
    expect(y[1] - y[0]).toBeGreaterThan(0.15);
    expect(y[1] - y[0]).toBeLessThan(0.3);
    expect(x[1] - x[0]).toBeLessThan(0.12);
    // The middle of the grip is the origin; the emitter glows on the muzzle.
    expect(
      Math.min(
        ...near
          .filter(v => v.layer == -2)
          .map(v => Math.hypot(v.p[0] - MUZZLE[0], v.p[1] - MUZZLE[1], v.p[2] - MUZZLE[2])),
      ),
    ).toBeLessThan(0.01);
  });

  it('has nothing ahead of the muzzle above the hull’s tip', () => {
    expect(near.filter(v => v.p[2] < MUZZLE[2] - 0.005 && v.p[1] > 0.07)).toHaveLength(0);
  });
});
