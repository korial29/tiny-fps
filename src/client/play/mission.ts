import { orderOf } from '../assault/objective';
import type { Point } from '../assault/objective';
import { inside } from '../../shared/station';
import type { PlayerState, Snapshot } from '../../shared/types';
import type { build } from '../../shared/world';
import { brief, goal } from '../hud/mission';
import { marks } from '../hud/marks';
import { ATTACKERS } from '../../shared/assassination/data';
import { leaderOut } from '../../shared/uprising';
import { ALERT } from '../../shared/infiltration/types';
import { sneakLine } from '../hud/scorebar/sneak';
import { ESCORTS } from '../../shared/vip/data';
import {
  hasFlags,
  isAssassinationLook,
  isEscortLook,
  lookMode,
  officerId,
  zoneHeld,
} from '../survival/look';
import { extractAt, vipId } from '../vip/state';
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
  /** The landing's points at stake (assault/objective/). */
  points: readonly Point[] = [],
  /** What the caves ask for before the first play (frame/draw.ts TAKE): nothing else is told there. */
  take?: string,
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
    // Assassination: the attackers see where the officer is while he is up; in an infiltration, once
    // the player has seen him (docs/INFILTRATION.md).
    const { sneak } = match;
    // An uprising's leader, once his gate is open (the user, 2027-01-01).
    const known = match.revolt ? leaderOut(match.revolt) : !sneak || sneak.seen;
    const id = isAssassinationLook() && known && you.team === ATTACKERS ? officerId() : undefined;
    const officer = id === undefined || id === you.id ? undefined : who(id);
    // The infiltration's guard whose doubt is the most filled, and which way he is.
    const doubter = sneak && sneak.by >= 0 && !match.over ? who(sneak.by) : undefined;
    // Escort: the VIP's team sees where he is while he is up; everyone sees the extraction.
    const escort = isEscortLook();
    const vipAt = escort && you.team === ESCORTS ? vipId() : undefined;
    const vip = vipAt === undefined || vipAt === you.id ? undefined : who(vipAt);
    const extract = escort ? extractAt() : undefined;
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
            zone: zoneHeld(match.zone),
            points,
            ...(officer && !officer.down
              ? { [match.revolt ? 'leader' : 'officer']: [officer.x, officer.y, officer.z] }
              : {}),
            ...(sneak && doubter && !doubter.down
              ? {
                  doubt: {
                    at: [doubter.x, doubter.y, doubter.z],
                    share: sneak.doubt,
                    alarm: sneak.alert === ALERT.ALARM,
                  },
                }
              : {}),
            ...(vip && !vip.down ? { vip: [vip.x, vip.y, vip.z] } : {}),
            ...(extract ? { extract } : {}),
          })
        : [],
    );
    const order = aim ? undefined : orderOf(points, match.assault?.attack === you.team, me);
    const line = match.over ? undefined : take;
    hud.mission(
      (aim ?? order)?.text ?? line ?? sneakLine(match),
      (aim ?? order)?.hot,
      order?.share,
    );
    // A match that is over shows its result until the next one; its text arrives with the snapshot that says so.
    hud.end(match.over ? ended : undefined, match.clock);
  }
};
