import { inside } from '../../shared/station';
import type { PlayerState, Snapshot } from '../../shared/types';
import type { build } from '../../shared/world';
import { brief, goal } from '../hud/mission';
import { marks } from '../hud/marks';
import { hasFlags, lookMode } from '../survival/look';
import { zoneOf } from '../../shared/zone';
import type { createHud } from '../hud/create';
import type { Summary } from '../hud/types';
import type { Renderer } from '../render';

/**
 * The HUD that follows the match: the orbital mission, the scores and the marks over the flags, the
 * result of a match that is over.
 */
export const matchHud = (
  hud: ReturnType<typeof createHud>,
  world: ReturnType<typeof build>,
  match: Snapshot | undefined,
  me: PlayerState | undefined,
  rd: Renderer | undefined,
  you: { id: number; team: number },
  riding: boolean,
  eye: [number, number, number],
  view: number,
  bases: Parameters<typeof marks>[0]['bases'],
  who: (id: number) => PlayerState | undefined,
  names: Map<number, string>,
  ended: Summary | undefined,
) => {
  const st = match?.station;
  // The orbital mission: to a pilot, to who is in the station, to everyone while a strike is armed;
  // in deathmatch too, where it serves once a match in all (the user, 2026-12-11).
  const def = world.def.station;
  const aim =
    me && def
      ? brief(st, you.team, riding, inside(def, me.x, me.y, me.z), def.kind, lookMode())
      : undefined;
  if (match) {
    hud.match(match, id => names.get(id) ?? '?');
    hud.marks(
      me && rd
        ? marks({
            eye,
            id: you.id,
            team: you.team,
            yaw: view,
            // Only capture the flag has flags to take: no mark over them elsewhere.
            flags: hasFlags() ? match.flags : [],
            bases,
            where: id => {
              const p = who(id);
              return p && [p.x, p.y, p.z];
            },
            project: rd.project,
            goal: aim?.to && { kind: aim.to, at: goal(world.def.station!, aim.to) },
            zone: match.zone === undefined ? undefined : { at: zoneOf(world), holder: match.zone },
          })
        : [],
    );
    hud.mission(aim?.text, aim?.hot);
    // A match that is over shows its result until the next one; its text arrives with the snapshot that says so.
    hud.end(match.over ? ended : undefined, match.clock);
  }
};
