import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { HIGHLINE } from '../../shared/map';
import { STILL } from '../../shared/physics';
import { KIND, RISE } from '../../shared/survival/crawler/data';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { shaped } from '../body/glove';
import { filled } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { Verts } from '../verts';
import { crySamples } from './crawler/cry';
import { kindOf, setKin } from './crawler/kin';
import { createHorde } from './horde';
import { warmBrood } from './warm';

describe('survival’s warm-up', () => {
  it('builds at load what the first deaths by a crawler draw, once, and leaves no kind behind', () => {
    const play = () =>
      warmBrood(HIGHLINE).forEach(step => {
        while (step()) {}
      });
    play();
    const built = filled;
    expect(built).toBeGreaterThan(0);
    play();
    expect(filled).toBe(built);
    expect([-1, -2, -3].map(kindOf)).toEqual([0, 0, 0]);
    expect(crySamples()).toBe(crySamples());
  });

  // 2026-12-13: a hand or a rider built in a frame cost it 1 to 4 ms.
  it.each(['MARINE', 'NINJA'] as const)('leaves nothing to build in a %s’s rise', name => {
    warmBrood(HIGHLINE).forEach(step => {
      while (step()) {}
    });
    const [MAN, RISER] = [1, 2];
    setKin([{ id: RISER, kind: KIND.ZOMBIE, of: MAN }]);
    const world = build({ ...HIGHLINE, brushes: [] });
    const horde = createHorde(world);
    const book = new Map<number, Runner>();
    const look = { role: ROLE[name], tone: 0, hair: 0, body: 0 };
    const looks = new Map([MAN, RISER].map(id => [id, look]));
    const me = { ...STILL, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true } as PlayerState;
    const before = [filled, shaped];
    const late: string[] = [];
    const end = RISE + 2;
    for (let t = 0; t < end; t += 1 / 60) {
      const rise = Math.ceil(Math.max(0, RISE - t) * 60) || undefined;
      const crowd: PlayerState[] = [
        { ...me, id: MAN, hp: 0, down: 100 },
        { ...me, id: RISER, rise },
      ];
      animate(book, crowd, 1 / 60, world, undefined, [], undefined, looks);
      for (const [lod, away] of [
        [1, 6],
        [3, 2],
      ]) {
        horde.begin(crowd, undefined, [0, 1.6, away]);
        for (const p of crowd) {
          const [v, pieces, r] = [new Verts(), [], book.get(p.id)!];
          const s = soldier(v, r, [1, 1, 1], lod, false, true, pieces);
          horde.wears(p, s, r, pieces);
        }
      }
      if (filled !== before[0] || shaped !== before[1]) {
        late.push(`${t.toFixed(2)} s: ${filled - before[0]} floats, ${shaped - before[1]} hands`);
        [before[0], before[1]] = [filled, shaped];
      }
    }
    setKin([]);
    expect(late).toEqual([]);
  });
});
