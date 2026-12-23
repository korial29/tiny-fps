// @vitest-environment jsdom
// The cursor over the vehicles (the user, 2026-12-22): picked on the field or by their marker, ours
// to select, an enemy's to attack by its driver.
import { describe, expect, it, vi } from 'vitest';
import type { World } from '../../../src/shared/world';
import type { Side } from '../link/types';
import { projector } from '../marks';
import { markOf } from '../vehicles/marks';
import { createAim } from './aim';

const view = { pov: [0, 20, 20], yaw: 0, pitch: -0.8, fov: -20 } as const;

describe('the cursor over a vehicle', () => {
  const car = (team: number, x: number) => ({
    team,
    slot: 0,
    kind: 0,
    state: 'up',
    driver: 16 + team,
    at: [x, 0, 0] as [number, number, number],
  });
  const cars = [car(0, -6), car(1, 6)];
  const aimOf = (any: boolean) =>
    createAim({
      world: { def: { floor: 0 }, brushes: [] } as unknown as World,
      tactics: {
        squads: () => [],
        team: () => 0,
        alive: () => undefined,
        sees: () => true,
        vehicles: () => cars,
      } as unknown as Side,
      view: () => view as never,
      any: () => any,
    });

  it('picks it on its body or its marker, ours to select, an enemy’s to attack', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const to = projector(view as never);
    const [own, foe] = cars.map(c => to(c.at[0], 1, c.at[2])!);
    const aim = aimOf(true);
    expect(aim.under(...own)).toEqual({ ride: cars[0] });
    expect(aim.under(...to(-6, markOf(0), 0)!)).toEqual({ ride: cars[0] });
    expect(aim.aim(...foe)).toEqual({ kind: 'attack', id: 17 });
    expect(aimOf(false).aim(...foe)).toEqual({ kind: 'arrow' });
    expect(aim.under(own[0], own[1] + 200)).toBeUndefined();
    // Dragged round them, ours alone.
    expect(aim.inBox([0, 0, 1280, 720])).toEqual({ squads: [], slots: [0] });
    vi.unstubAllGlobals();
  });
});
