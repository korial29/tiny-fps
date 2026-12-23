import { describe, expect, it } from 'vitest';
import '../../../test/drawn';
import { EAST, Sim, WEST } from '../../../test/pilot';
import { level } from '../../client/render';
import { DASH_SPEED, SPRINT_SPEED } from '../constants/movement';
import { GRAVITY, JUMP_SPEED, PLAYER_R, RUN_SPEED, STEP_H, TICK_HZ } from '../constants/core';
import { LAYOUT, MOON, WEST_GAP, ZED } from '../moon';
import { EV, KEY } from '../types';
import { world, brushes, RILLE0, RILLE1, HALF, APEX, topAt } from '../../../test/moon';

const HANG = (2 * JUMP_SPEED) / HALF;
const RUN_JUMP = RUN_SPEED * HANG;
const SPRINT_JUMP = SPRINT_SPEED * HANG;
const DASH_BONUS = ((DASH_SPEED - SPRINT_SPEED) * 10) / TICK_HZ;

describe('MOON, the rim and the layout the scenery follows', () => {
  it('lays out what the scenery draws on its boxes: both halves, the blue one mirrored', () => {
    const { pads, masts } = LAYOUT;
    expect([pads.length, masts.length]).toEqual([4, 4]);
    expect(pads.slice(2)).toEqual([
      [40, ZED - 220, 13],
      [13.5, ZED - 220, 13],
    ]);
    // A ship stands on each pad, two a team (the user, 2026-11-20), blue's mirrored, noses toward
    // the other base.
    expect(MOON.ships).toEqual([
      [40, 0.25, 220, 0],
      [13.5, 0.25, 220, 0],
      [40, 0.25, ZED - 220, Math.PI],
      [13.5, 0.25, ZED - 220, Math.PI],
    ]);
    for (const [x, z] of masts) {
      expect(
        brushes.some(
          b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2] && b.max[1] >= 10,
        ),
      ).toBe(true);
    }
  });

  it('leaves the landing pads to the ships: no mast or anything else stands on them (the user, 2026-11-14)', () => {
    for (const [x, z, r] of LAYOUT.pads) {
      const on = brushes.filter(
        b =>
          b.max[1] > 0.25 &&
          b.min[1] >= 0 &&
          b.min[0] < x + r &&
          b.max[0] > x - r &&
          b.min[2] < z + r &&
          b.max[2] > z - r,
      );
      expect(on).toEqual([]);
    }
  });

  it('plugs the rille at both ends under the ground: a runner in it heading out stays in it', () => {
    // The two ghosts that go down to the rille's bottom, tops level with the ground: nothing to see.
    const plugs = brushes.filter(
      b =>
        b.ghost &&
        b.min[1] === -30 &&
        b.min[2] === RILLE0 &&
        b.max[2] === RILLE1 &&
        (b.max[0] <= 0 || b.min[0] >= 160),
    );
    expect(plugs.map(b => [...b.min, ...b.max])).toEqual([
      [-10, -30, RILLE0, 0, 0, RILLE1],
      [160, -30, RILLE0, 170, 0, RILLE1],
    ]);
    for (const [x, yaw] of [
      [1, WEST],
      [159, EAST],
    ]) {
      // Too deep to catch the plug's lip, as the rille's own walls are from there.
      const s = Sim.at(world).put(x, -8, 140, yaw);
      const k = s.until(
        p => {
          // Against the plug: out of the arena the ground would lift him to 0.
          expect(Math.abs(p.x - 80)).toBeLessThan(80 - PLAYER_R + 1e-3);
          return (p.ev & EV.RESPAWN) > 0;
        },
        KEY.FORWARD | KEY.SPRINT,
        yaw,
        300,
      );
      expect(k).toBeGreaterThan(30);
      expect(s.low).toBeLessThan(MOON.floor + 1);
    }
  });

  it('has no wall round the arena: what is drawn of the brushes stays in it, and no ghost stands on its edge', () => {
    const drawn = level(world);
    for (let i = 0; i < drawn.length; i += 10) {
      expect(drawn[i] >= 0 && drawn[i] <= 160 && drawn[i + 2] >= 0 && drawn[i + 2] <= ZED).toBe(
        true,
      );
    }
    for (const [x, z] of [
      [-5, 100],
      [165, 100],
      [80, -5],
      [80, 285],
    ]) {
      expect(topAt(x, z)).toBe(-Infinity);
    }
  });
});

describe('MOON, the rille', () => {
  it('is open to the kill floor from x 0 to 160, but at its three crossings and where its ends close', () => {
    let open = 0;
    let total = 0;
    for (let x = 0.25; x < 160; x += 0.5) {
      for (let z = RILLE0 + 2.1; z < RILLE1 - 2.1; z += 0.5) {
        total++;
        const top = topAt(x, z);
        if (top === 14) {
          continue;
        }
        if (top === -Infinity) {
          open++;
        } else {
          // Something solid in the middle of the rille: a crossing.
          const bridge = x > 74 && x < 86;
          const stones = x > 126 && x < 135;
          // The two spires with the power-ups.
          const spires = LAYOUT.spires.some(([x0, , x1]) => x > x0 && x < x1);
          // And the spurs that close its two ends.
          const ends = x < 8 || x > 152;
          expect(bridge || stones || spires || ends, `solid at ${x}, ${z}`).toBe(true);
        }
      }
    }
    expect(open / total).toBeGreaterThan(0.85);
    expect(MOON.floor).toBeLessThan(-topAt(0, 0) - 10);
  });

  it('has a central bridge 12 m wide, level with the floor, with a low wall on each side', () => {
    const deck = brushes.find(b => b.min[0] === 74 && b.max[0] === 86 && b.max[1] === 0)!;
    expect([deck.min[2], deck.max[2]]).toEqual([RILLE0, RILLE1]);
    const walls = brushes.filter(b => b.min[2] === RILLE0 && b.max[2] === RILLE1 && b.min[1] === 0);
    expect(walls).toHaveLength(2);
    for (const w of walls) {
      expect(w.max[1]).toBeGreaterThan(1);
      expect(w.max[1]).toBeLessThanOrEqual(1.2);
    }
  });

  it('leaves a west gap longer than a running or a sprinting jump at full gravity, a sprint away at half', () => {
    const spurs = brushes.filter(
      b => b.min[0] === 12 && b.max[0] === 24 && b.max[1] === 0 && b.tint,
    );
    expect(spurs).toHaveLength(2);
    const [blue, red] = spurs.sort((a, b) => a.min[2] - b.min[2]);
    expect(red.min[2] - blue.max[2]).toBeCloseTo(WEST_GAP, 9);
    // Half gravity: the jump hangs twice as long and rises twice as high.
    expect(APEX).toBeCloseTo(2.45, 9);
    expect(HANG).toBeCloseTo(1.4, 9);
    expect(RUN_JUMP).toBeCloseTo(8.4, 9);
    expect(SPRINT_JUMP).toBeCloseTo(12.6, 9);
    // A walk does not make it, a sprint jump does (a body is 0.8 m wide), and a dash only adds.
    expect(WEST_GAP).toBeGreaterThan(RUN_JUMP + 2 * PLAYER_R);
    expect(WEST_GAP).toBeLessThan(SPRINT_JUMP + 1);
    expect(WEST_GAP).toBeLessThan(SPRINT_JUMP + DASH_BONUS);
    // At full gravity the same sprint jump flies 6.3 m, a dash adds 1.2 m more: well short.
    expect(WEST_GAP).toBeGreaterThan(
      (SPRINT_SPEED * 2 * JUMP_SPEED) / GRAVITY + 2 * DASH_BONUS + 4,
    );
  });

  it('has east stones at three heights, each a short jump from the last', () => {
    const stones = brushes.filter(
      b =>
        b.min[0] >= 126 &&
        b.max[0] <= 135 &&
        b.min[1] === -30 &&
        b.max[1] > 0.5 &&
        Math.abs(b.min[2] + b.max[2] - 280) < 16,
    );
    expect(stones).toHaveLength(3);
    const tops = stones.map(b => b.max[1]).sort((a, b) => a - b);
    expect(new Set(tops).size).toBe(2);
    // From the lip (y 0): up 1.2, up 1.2, down 1.2, down 1.2; each rise within the half gravity apex.
    const ordered = [...stones].sort((a, b) => b.min[2] - a.min[2]);
    const heights = [0, ...ordered.map(b => b.max[1]), 0];
    for (let k = 1; k < heights.length; k++) {
      expect(heights[k] - heights[k - 1]).toBeLessThanOrEqual(APEX - 1);
      expect(Math.abs(heights[k] - heights[k - 1])).toBeGreaterThan(STEP_H);
    }
    // Gaps of 1 to 1.5 m between them and the lips, well under a walking jump.
    const edges = [RILLE1, ...ordered.flatMap(b => [b.max[2], b.min[2]]), RILLE0];
    for (let k = 0; k < edges.length; k += 2) {
      expect(edges[k] - edges[k + 1]).toBeGreaterThanOrEqual(0.9);
      expect(edges[k] - edges[k + 1]).toBeLessThan(RUN_JUMP / 2);
    }
  });
});
