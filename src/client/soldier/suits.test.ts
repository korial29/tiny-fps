import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MOON } from '../../shared/moon';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { teamRgb } from '../flag/flag';
import { filled, used } from '../render/store';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import { suits } from './suits';
import type { Runner } from './types';

// 2026-12-18 (monkey test): boarding a ship on Tranquility shows the own runner from outside, and
// the first suited runner drawn near or close built his armour's plates for the shader, his helmet
// and his pack in that frame: 26 to 38 ms. The warm-up builds them for every build, team and level.
describe('the space suits at the warm-up', () => {
  it('leave nothing to build when a suited runner first comes near or close', () => {
    suits(!!MOON.armor).forEach(step => step());
    const [pieces0, texels0] = [filled, used];
    const late: string[] = [];
    for (const build of [0, 1]) {
      for (const team of [0, 1]) {
        const id = 10 + build * 2 + team;
        const book = new Map<number, Runner>();
        const builds = new Map([[id, build]]);
        const looks = new Map([[id, { role: ROLE.ASTRONAUT }]]);
        const me = { ...STILL, id, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true };
        let t = 0;
        for (let n = 0; n < 30; n++) {
          // An uneven time step, the runner walking.
          const dt = (1 / 60) * (0.7 + ((n * 7) % 11) / 18);
          t += dt;
          const p: PlayerState = { ...me, vx: 3, hp: 100 };
          animate(book, [p], dt, undefined, undefined, [], builds, looks);
          for (const lod of [0, 1, 3]) {
            const gpu: Pieces = [];
            soldier(new Verts(), book.get(id)!, teamRgb(team), lod, true, !!MOON.armor, gpu);
            if (filled !== pieces0 || used !== texels0) {
              late.push(`build ${build} team ${team} lod ${lod} at ${t.toFixed(2)} s`);
            }
          }
        }
      }
    }
    expect(late).toEqual([]);
  });
});
