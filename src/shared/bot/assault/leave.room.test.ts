// The landing's bots on their way out: three places they stood at for good in the bench's matches (2027-01-02).
import { describe, expect, it } from 'vitest';
import { join } from '../../../../test/room';
import { gunSpot, gunsOf } from '../../assault/gun';
import { TICK_HZ } from '../../constants/core';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { MODE } from '../../types';
import { exitOf, insideOf } from '.';

const landing = (pick: (p: Player, attack: number) => boolean) => {
  const room = new Room({ mode: 'assault', bots: 11, map: 'landfall' });
  join(room, 'me');
  room.tick();
  const a = room.ctf.assault!;
  const all = [...room['peers'].values()] as Player[];
  const one = all.find(p => p.bot && pick(p, a.attack))!;
  /** `s` seconds with everyone else down. */
  const play = (s: number) => {
    for (let k = 0; k < s * TICK_HZ; k++) {
      all.filter(p => p !== one).forEach(p => (p.state.down = 999));
      room.tick();
    }
  };
  return { room, a, one, play };
};

describe('a bot on its way out', () => {
  it("lets go of the wall over the north casemate's door and walks out", () => {
    const { room, a, one, play } = landing(
      (p, attack) => p.info.team === attack && p.bot!['climbs'],
    );
    a.fallen[1] = true;
    const b = a.def.bunkers[1];
    Object.assign(one.state, { x: 107.6, y: 30.7, z: 84, vx: 0, vy: 0, vz: 0 });
    Object.assign(one.state, { mode: MODE.CLING, wall: 1, ground: false, down: 0, hp: 100 });
    const way = exitOf(room.world, b);
    Object.assign(one.bot!, { leaving: { k: 1, way }, goal: way[2], step: 1 });
    Object.assign(one.bot!, { steps: way.map(to => ({ to })) });
    play(4);
    expect(one.state.x).toBeGreaterThan(b.door[0]);
  }, 30_000);

  it("leaves a nest's gun once its bunker has fallen", () => {
    const { a, one, play } = landing((p, attack) => p.info.team !== attack && !p.bot!['climbs']);
    const nest = gunsOf(a.def).findIndex(g => g.nest);
    const g = gunsOf(a.def)[nest];
    const at = gunSpot(g.gun);
    Object.assign(one.state, { ...at, vx: 0, vy: 0, vz: 0, ground: true, mode: 0, down: 0 });
    Object.assign(one.bot!, { why: 'gun', gunPost: nest });
    a.fallen[g.of] = true;
    play(4);
    expect(Math.hypot(one.state.x - at.x, one.state.z - at.z)).toBeGreaterThan(3);
  }, 30_000);

  it('is out of a bunker in the passage behind its door', () => {
    const { room, a } = landing(() => true);
    a.def.bunkers.forEach(({ zone: { at } }, k) => {
      expect(insideOf(room.world, a.def, [at[0] + 3, at[1], at[2]])).toBe(k);
      for (const x of [6, 7]) {
        expect(insideOf(room.world, a.def, [at[0] + x, at[1], at[2]])).toBe(-1);
      }
    });
  });
});
