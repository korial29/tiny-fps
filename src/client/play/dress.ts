// What the roster's players wear (play/net.ts): each one's body, class and rank to the renderer, and
// the own player's to the body in his eyes.
import { ROLE, buildOf, roleOf } from '../../shared/kit';
import type { build } from '../../shared/world';
import { armourRank } from '../armor/rank/pieces';
import type { Body } from '../body/types';
import { TONES } from '../face/features';
import type { Look } from '../soldier/types';
import { officerId } from '../survival/look';
import type { Renderer } from '../render';
import type { NetState } from './net';

/** Dresses the roster of `st` on the map `world`: `you` the own player's id, `vip` escort's VIP. */
export const dress = (
  rd: Pick<Renderer, 'gild' | 'wear'> | undefined,
  body: Pick<Body, 'wear'>,
  world: ReturnType<typeof build>,
  { roster, colors, bars }: Pick<NetState, 'roster' | 'colors' | 'bars'>,
  you: number,
  vip?: number,
): void => {
  const own = roster.find(p => p.id == you);
  const role = roleOf(own?.role, world.def);
  // Once the renderer has built his class's hands and armour (render/late/): until then he keeps those he has.
  const worn = () =>
    body.wear(
      own ? buildOf(own, world.def) : 0,
      own?.tone === undefined ? undefined : TONES[own.tone],
      role == ROLE.NINJA,
      role == ROLE.XENO,
      role == ROLE.HUNTER,
      world.ranked ? (own?.rank ?? 1) : undefined,
    );
  if (!rd) {
    worn();
    return;
  }
  // The champion in gold (the user, 2026-12-18), and the officer as he is; not the VIP, whom
  // gold would mark as a foe's target (the main session, 2026-12-19).
  const gilded = new Set([...bars.keys()].filter(id => id !== vip));
  // The uprising's leader in gold from head to foot (the user, 2027-01-01): the champions' armour alone elsewhere.
  const leader = world.def.revolt ? officerId() : undefined;
  // The Dictator wears his own robes (dictator/), not the champions' gold; his bar is at the
  // top in place of one over his head.
  rd.gild(gilded);
  rd.wear(
    new Map(roster.map(p => [p.id, buildOf(p, world.def)])),
    new Map<number, Look>(
      // In a ranked room his rank too: he wears its armour (armor/rank/). The gilded wear all
      // of it, whatever their rank (the user, 2026-12-19: their armour is what is gold).
      roster.map(({ id, tone, hair, role, rank }) => [
        id,
        {
          tone,
          hair,
          role: roleOf(role, world.def),
          ...(world.ranked && { rank: armourRank(rank ?? 1, gilded.has(id)) }),
          ...(id === leader && { gold: true }),
        },
      ]),
    ),
    colors,
    { id: you, worn },
  );
};
