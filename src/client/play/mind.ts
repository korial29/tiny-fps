import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { dashing, felled, strain } from '../face/expression';
import { mood } from '../face/mood';
import type { createHud } from '../hud/create';
import { FELL } from './constants';

/**
 * The face in the HUD: its mind, the own player as last framed, and how long the trigger has been
 * held. Also the others as last framed (a foe put down shows between two frames).
 */
export const createMind = (hud: ReturnType<typeof createHud>) => {
  const feel = mood();
  let [felt, firing]: [PlayerState | undefined, number] = [undefined, 0];
  let prior = new Map<number, PlayerState>();
  return {
    /**
     * One frame of the face: what hurt, what was got, the effort. `thud` is when the own player last
     * landed hard (ms), `won` that the own team has just captured, `keys` and `yaw` the inputs'.
     */
    frame(
      now: number,
      dt: number,
      me: PlayerState | undefined,
      others: PlayerState[],
      thud: number,
      carrying: boolean,
      hpMax: number,
      won: boolean,
      youTeam: number,
      yaw: number,
      keys: number,
      team: (id: number) => number | undefined,
    ) {
      if (me) {
        // A hit comes from the nearest foe up: the angle to him off the view, to the right.
        const worn = (q: PlayerState) => q.hp + (q.armor ?? 0);
        const lost = felt && !felt.down ? Math.max(0, worn(felt) - worn(me)) : 0;
        let from: number | undefined;
        if (lost && now - thud > FELL) {
          let near = Infinity;
          const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
          for (const p of others) {
            if (!p.down && team(p.id) !== youTeam) {
              const [dx, dz] = [p.x - me.x, p.z - me.z];
              const d = dx * dx + dz * dz;
              if (d < near) {
                [from, near] = [Math.atan2(dx * c - dz * s, -dx * s - dz * c), d];
              }
            }
          }
        }
        const has = (q?: PlayerState) =>
          q
            ? +(q.ammo >= 0) +
              +!!q.blade +
              +((q.rail ?? -1) >= 0) +
              +((q.rifle ?? -1) >= 0) +
              +((q.flak ?? -1) >= 0) +
              +((q.rockets ?? -1) >= 0)
            : 0;
        firing = keys & KEY.FIRE && !me.down ? firing + dt : 0;
        hud.face(
          feel(dt, {
            hp: me.hp,
            max: hpMax,
            down: me.down > 0,
            flag: carrying,
            lost,
            from,
            got: !!felt && has(me) > has(felt),
            firing,
            effort: strain(me) > 0.5,
            focus: firing > 0 || !!me.charge,
            shout: !me.down && (dashing(me) || !!me.swing),
            grin: won || (!!felt && felled(felt, me, id => prior.get(id), others)),
          }),
        );
      }
      felt = me && { ...me };
      prior = new Map(others.map(p => [p.id, p]));
    },
  };
};
