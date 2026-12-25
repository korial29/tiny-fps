// The stumbles the Jarl's grip, his leap and his rise give, as his reds' own clients tell them: nobody
// but him threw anyone. The wire's `by` was the player 0, the person at home: "Tackled <himself>!" stayed
// on his screen after each throw (2026-12-25).
import { expect, it } from 'vitest';
import { input, join, snap, ticks } from '../../../test/room';
import { ATTACKERS, ACT, PHASE } from '../../shared/boss/data';
import { SNAP_EVERY } from '../../shared/constants/core';
import { mapOf } from '../../shared/maps';
import { floorAt } from '../../shared/physics';
import { Room } from '../../shared/room';
import { beats, say } from './beats';

it('no red is told he tackled anyone when the Jarl throws one, lands by one or rises', () => {
  const room = new Room(
    { mode: 'boss', boss: 'jarl', bots: 0 },
    mapOf('landfall', 'boss', undefined, 'jarl'),
  );
  const conns = ['a', 'b'].map(n => join(room, n));
  conns.forEach(c => room.receive(c, input(0)));
  room.tick();
  const throne = room.ctf.boss!;
  const boss = room.players().find(p => p.info.id === throne.boss)!;
  const reds = room.players().filter(p => p.info.team === ATTACKERS);
  expect(reds.some(r => r.info.id === 0)).toBe(true);
  const thrown: string[] = [];
  const said: (string | undefined)[] = [];
  /** `act` done to the red `k` before him, watched for `n` ticks by the first red's page. */
  const watch = (name: string, k: number, n: number, act: () => void) => {
    const { x, y, z } = boss.state;
    reds.forEach((r, j) =>
      Object.assign(r.state, {
        ...{ x, y: floorAt(room.world, x, z + (j === k ? 1.8 : 14), y + 0.5) },
        ...{ z: z + (j === k ? 1.8 : 14), stun: 0, down: 0, hp: 8 },
      }),
    );
    [throne.foe, throne.aim] = [reds[k].info.id, Math.PI];
    ticks(room, SNAP_EVERY);
    let was = snap(conns[0]);
    act();
    for (let j = 0; j < n; j++) {
      room.tick();
      const now = snap(conns[0]);
      if (now.tick !== was.tick) {
        for (const beat of beats(was, now).filter(b => b.kind === 'tackle')) {
          thrown.push(name);
          said.push(...reds.map(r => say(beat, r.info, String)?.text));
        }
        was = now;
      }
    }
  };
  [0, 1].forEach(k => {
    watch('grab', k, 240, () => {
      throne.jarl.grabbed = -1;
      throne.go(ACT.GRAB_WIND, 1);
    });
    watch('leap', k, 60, () => {
      const { x, y, z } = reds[k].state;
      throne.jarl.from = [boss.state.x, y, boss.state.z];
      throne.jarl.mark = { x, y, z, t: 2 };
      throne.go(ACT.LEAP, 2);
    });
  });
  watch('rise', 0, 130, () => {
    throne.phase = PHASE.HUNT;
    throne.hp = 1;
    throne.go(ACT.FIGHT);
    room.harm(boss, 1000, reds[1]);
    throne.execute();
  });
  expect([...new Set(thrown)].sort()).toEqual(['grab', 'leap', 'rise']);
  expect(said.filter(Boolean)).toEqual([]);
});
