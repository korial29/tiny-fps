import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { FOG_R, RADAR_R, SIGHT_R } from './data';
import { seenBy } from './fog';
import type { Seen } from './fog';

const world = () => new Room({ map: 'highline' }).world;
const at = (id: number, team: number, x: number, y: number, z: number): Seen => ({
  id,
  team,
  x,
  y,
  z,
  down: 0,
});

describe('the fog of war', () => {
  it('shows an enemy near ours or in his sight, hides one behind a building or far off', () => {
    const w = world();
    // A tall brush: one of ours on one side of it, an enemy on the other, past FOG_R.
    const b = w.def.brushes.find(q => q.max[0] - q.min[0] > FOG_R + 4 && q.max[1] - q.min[1] > 10)!;
    const [y, z] = [b.min[1] + 2, (b.min[2] + b.max[2]) / 2];
    const ours = at(1, 0, b.min[0] - 2, y, z);
    const hidden = at(2, 1, b.max[0] + 2, y, z);
    const near = at(3, 1, ours.x - FOG_R + 1, y, z);
    const far = at(4, 1, ours.x, y + 300, z);
    const fighters = [ours, hidden, near, far];
    const seen = seenBy(w, 0, fighters, []);
    expect(seen.has(near.id)).toBe(true);
    expect(seen.has(hidden.id)).toBe(false);
    expect(seen.has(far.id)).toBe(false);
    expect(Math.hypot(ours.x - hidden.x)).toBeLessThan(SIGHT_R);
    // In the open, past FOG_R but within SIGHT_R: seen in the line of sight.
    const open = at(5, 1, ours.x, b.max[1] + 40, z);
    const high = at(6, 0, ours.x, b.max[1] + 40 + FOG_R + 20, z);
    expect(seenBy(w, 0, [high, open], []).has(open.id)).toBe(true);
  });

  it('shows the enemies up within RADAR_R of a flank held, across walls, none down', () => {
    const w = world();
    const flank: [number, number, number] = [32, 26, 40];
    const fighters = [
      at(1, 0, 32, 26, 224),
      at(2, 1, 32, 26 + 30, 40 + RADAR_R - 1),
      at(3, 1, 32, 26, 40 + RADAR_R + 1),
      { ...at(4, 1, 32, 26, 41), down: 5 },
    ];
    expect([...seenBy(w, 0, fighters, [])]).toEqual([]);
    expect([...seenBy(w, 0, fighters, [flank])]).toEqual([2]);
  });
});
