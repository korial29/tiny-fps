// Conquests to look at a screen with (?conquest=<screen>, dev server only): played from fixed
// seeds, not saved.
import { CAPITAL } from '../../src/client/conquest/data';
import { infiltrationOn } from '../../src/client/conquest/enemy';
import { exile } from '../../src/client/conquest/caves';
import { enterPalace, recordPalace } from '../../src/client/conquest/palace';
import { attack, begin, done, record, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { OPENING } from './view';
import type { View } from './view';

/** What ?conquest= takes: a screen, or a match waiting at the map or at its briefing. */
export type Sample =
  | View
  | 'defence'
  | 'offensive'
  | 'uprising'
  | 'raid'
  | 'frontier'
  | 'infiltration'
  | 'landing'
  | 'jarl'
  | 'dreadnought'
  | 'kazehime';

const START = (seed: number, role: number = ROLE.MARINE) => begin(role, 3, seed);

/** The factions by the names of ?faction=. */
const FACTION: Readonly<Record<string, number>> = {
  terran: ROLE.MARINE,
  hyoko: ROLE.NINJA,
  krigare: ROLE.HUNTER,
};

/** Plays turns from a seed, the first target each turn: attacks won, defences lost or won as told. */
const play = (c: Conquest, until: (c: Conquest) => boolean, holdDefence: boolean): Conquest => {
  for (let i = 0; i < 400 && !until(c) && c.phase != 'over' && !done(c); i++) {
    if (c.phase == 'pick') {
      c = attack(c, targets(c)[0]);
      c = record(c, true);
    } else {
      c = record(c, holdDefence);
    }
  }
  return c;
};

/** A conquest a few turns in, waiting for the player's pick. */
const mid = (): Conquest => play(START(7), c => c.turn >= 4 && c.phase == 'pick', true);

/** The first conquest of `role` whose enemy phase set a defence, from a seed. */
const defence = (role: number): Conquest => {
  for (let seed = 1; ; seed++) {
    const c = play(START(seed, role), c => c.phase == 'fight', true);
    if (c.phase == 'fight' && c.pending?.kind == 'counter') {
      return c;
    }
  }
};

/**
 * An offensive waiting (?conquest=offensive): the Hyōkō's attack on a Highline land of the Terran's
 * (a Terran's, &faction=terran, is a counter-attack by the Hyōkō there), at its briefing;
 * &territory=<id> plays it on that territory instead (e.g. dust-basin, a Tranquility land).
 */
const offensive = (role: number, id = 'antenna-row'): Conquest => {
  const c = START(29, role);
  const enemy = role == ROLE.MARINE ? ROLE.NINJA : ROLE.MARINE;
  return {
    ...c,
    phase: 'fight',
    offered: [],
    pending:
      role == ROLE.MARINE
        ? { territory: id, kind: 'counter', mode: 'offensive', enemy }
        : { territory: id, kind: 'attack', mode: 'offensive', enemy },
  };
};

/**
 * The night infiltration waiting (?conquest=infiltration): an assassination on a rival's lesser
 * land, at its briefing: the Krigare's Salt Flats, for &faction=krigare the Terran's Antenna Row;
 * &territory=<id> another land of any rival, whose faction's fort it then is.
 */
const infiltration = (role: number, id?: string): Conquest => {
  const c = START(29, role);
  const own = role == ROLE.HUNTER ? 'antenna-row' : 'salt-flats';
  const holder = c.owners[id ?? own] ?? role;
  const territory = id && holder != role && id != CAPITAL[holder] && infiltrationOn(id) ? id : own;
  const enemy = c.owners[territory];
  return {
    ...c,
    phase: 'fight',
    offered: [],
    pending: { territory, kind: 'attack', mode: 'assassination', enemy },
  };
};

/**
 * The Jarl's fight waiting (?conquest=jarl): the attack on Driftwood Cove, at its briefing. The
 * Krigare do not attack their own capital: &faction=krigare plays the Terran.
 */
const jarl = (role: number): Conquest => ({
  ...START(29, role == ROLE.HUNTER ? ROLE.MARINE : role),
  phase: 'fight',
  offered: [],
  pending: { territory: CAPITAL[ROLE.HUNTER], kind: 'attack', mode: 'boss', enemy: ROLE.HUNTER },
});

/** The landing waiting (?conquest=landing): the player's side lands on Driftwood Cove, held by a rival, at its briefing. */
const landing = (role: number): Conquest => ({
  ...START(29, role),
  phase: 'fight',
  offered: [],
  pending: {
    territory: CAPITAL[ROLE.HUNTER],
    kind: 'attack',
    mode: 'assault',
    enemy: role == ROLE.HUNTER ? ROLE.MARINE : ROLE.HUNTER,
  },
});

/** The Dreadnought's waiting (?conquest=dreadnought): the attack on the Terran's capital; &faction=terran plays the Hyōkō. */
const dreadnought = (role: number): Conquest => ({
  ...START(29, role == ROLE.MARINE ? ROLE.NINJA : role),
  phase: 'fight',
  offered: [],
  pending: { territory: CAPITAL[ROLE.MARINE], kind: 'attack', mode: 'boss', enemy: ROLE.MARINE },
});

/** Kazehime's waiting (?conquest=kazehime): the attack on the Hyōkō's capital; &faction=hyoko plays the Krigare. */
const kazehime = (role: number): Conquest => ({
  ...START(29, role == ROLE.NINJA ? ROLE.HUNTER : role),
  phase: 'fight',
  offered: [],
  pending: { territory: CAPITAL[ROLE.NINJA], kind: 'attack', mode: 'boss', enemy: ROLE.NINJA },
});

/** The first conquest, from a seed, whose capital falls with every defence lost. */
const lost = (): Conquest => {
  for (let seed = 3; ; seed++) {
    const c = play(START(seed), () => false, false);
    if (c.phase == 'over') {
      return c;
    }
  }
};

/** The sample conquest of a screen, the intro's and the briefing's of `faction` (Terran by default); `target` tells the target the briefing is for. */
export const sample = (
  want: Sample,
  faction?: string,
  territory?: string,
): { c?: Conquest; target?: string } => {
  if (want == 'offensive') {
    return { c: offensive(FACTION[faction ?? ''] ?? ROLE.NINJA, territory) };
  }
  const role = FACTION[faction ?? ''] ?? ROLE.MARINE;
  if (want == 'escape') {
    // Played at once (index.ts debug()): nothing of the conquest waits.
    return { c: exile(START(29, role)) };
  }
  if (want == 'promotion') {
    return { c: START(29, role) };
  }
  if (want == 'infiltration') {
    return { c: infiltration(role, territory) };
  }
  if (want == 'landing') {
    return { c: landing(role) };
  }
  if (want == 'jarl') {
    return { c: jarl(role) };
  }
  if (want == 'dreadnought') {
    return { c: dreadnought(role) };
  }
  if (want == 'kazehime') {
    return { c: kazehime(role) };
  }
  if (want == 'uprising' || want == 'raid') {
    const pending = {
      territory: territory ?? 'antenna-row',
      kind: want,
      mode: want == 'raid' ? 'survival' : 'deathmatch',
    } as const;
    return { c: { ...START(29, role), phase: 'fight', offered: [], pending } };
  }
  if (want == 'frontier') {
    const pending = {
      territory: territory ?? 'antenna-row',
      kind: 'attack',
      mode: 'deathmatch',
    } as const;
    return { c: { ...START(29, role), phase: 'fight', offered: [], pending } };
  }
  if (want == 'level' || want == 'faction') {
    return {};
  }
  if (OPENING.includes(want as View)) {
    return { c: START(29, role) };
  }
  if (want == 'briefing') {
    const c = START(29, role);
    const near = targets(c);
    return { c, target: near.find(id => id == territory) ?? near[0] };
  }
  if (want == 'defence') {
    return { c: defence(role) };
  }
  if (want == 'over') {
    return { c: lost() };
  }
  if (want == 'done' || want == 'palace') {
    return { c: play(START(5, role), () => false, true) };
  }
  // The palace after a defeat: the Dictator laughs.
  if (want == 'retry') {
    return { c: recordPalace(enterPalace(play(START(5, role), () => false, true)), false) };
  }
  if (want == 'victory' || want == 'credits') {
    return {
      c: recordPalace(enterPalace(play(START(5, role), () => false, true)), true, 0b011),
    };
  }
  return { c: mid() };
};
