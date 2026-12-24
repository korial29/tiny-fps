// A tactics match without its page (2026-12-20, so that a page other than demo/rts.html may play
// one: the conquest's next lot): the room and its bots, the tactics layer run after each of its
// ticks, the player's side, and the match's end told once. No DOM (match.test.ts); mount.ts puts
// the view, the controls and the game round it.
import { TEAM_COLOR } from '../constants/core';
import { MAPS, mapKey, mapOf } from '../maps';
import type { Perk } from '../perks/data';
import { Room } from '../room';
import type { Every } from '../types';
import type { WorldDef } from '../world';
import { tacticsOf } from './buildings/brushes';
import { siteIn, tacticsFor } from './buildings/site/brushes';
import { ALL, BUDGET, FOE_BUDGET, MATCH_TIME, SQUAD_TYPES, WIN_HOLD } from './data';
import type { Kinds } from './data';
import type { Force, Shop } from './force';
import { createEnd, endOf } from './result';
import type { Result, TacticsResult } from './result';
import type { ServerText } from '../protocol/text';
import { createTactics } from './tactics';
import { tacticsHook } from './hook';
import { openMap } from './open';
import { tacticsView } from './view';
import { warmFlights } from './dropship/seraph';
import { BODIES } from './vehicles/data';
import { stocked } from './vehicles/shop';

/** The enemy's budget's raise when the player defends (`defend`): +30 %. */
export const DEFEND_BONUS = 0.3;

/** A side's army: the kinds it picks from (SQUAD_TYPES), its budget (BUDGET) and, set, its force. */
export interface Army {
  kinds?: Kinds;
  budget?: number;
  /** The squads it starts with, for the tests and the camera harness (TacticsSetup.forces). */
  force?: Force;
}

/** What tinyFps() is handed on top of the page's own (the conquest's progression). */
export interface GameExtras {
  ranked?: boolean;
  perks?: Perk[];
  xpBonus?: number;
  quitNote?: string;
}

export interface TacticsOptions {
  /** The map's key in MAPS (mapKey(): Highline when unknown). */
  map?: string;
  /**
   * The definition played in place of the map's own: a generated variant (mapOf() with a seed).
   * Highline's own is played with the tactics' buildings (buildings/brushes.ts tacticsOf()), a
   * generated Highline with them where they fit (buildings/site/brushes.ts tacticsFor()); any
   * other definition without them, its points between the bases (points.ts pointsOf()).
   */
  def?: WorldDef;
  /**
   * The seed of a generated variant (Rules.seed), sent in the roster so that the game draws the
   * same map; its definition is `def`, else mapOf()'s, whose generators' chunk must then be in.
   */
  mapSeed?: number;
  /**
   * The seed of an open map (gen/open/, the user, 2026-12-22: large spaces to walk, no parkour),
   * played in place of the map's own where its key has a setting; the generators' chunk must then
   * be in (gen/load.ts), else tacticsDef() throws. The game takes it by the link's definition.
   */
  open?: number;
  /** The match's draws (tactics.ts createTactics()): random when unset. */
  seed?: number;
  /** The player's team, 0 (red) or 1: where the room seats him (red, about always) when unset. */
  side?: number;
  player?: Army;
  enemy?: Army;
  /** The player starts holding the point nearest his landing zone; the enemy's budget +DEFEND_BONUS. */
  defend?: boolean;
  /**
   * The level played, 0 to 7 (Rules.botSkill): the enemy's fighters' aim and its share of its budget
   * (data.ts FOE_BUDGET), the player's troops left as they are; 4, the full budget, when unset.
   */
  foeSkill?: number;
  /** The player's own body's rank (TacticsSetup.heroRank): his squad's kind's when unset. */
  heroRank?: number;
  /** Shows the readout of the view and the frame's draws (panels.ts createReadout()): on when unset. */
  readout?: boolean;
  /** Opens on the hero's eyes rather than the tactics view. */
  hero?: boolean;
  /** Passed to tinyFps() (mount.ts). */
  game?: GameExtras;
  /** The player's name in the room ('hero' when unset): a server's roster shows it. */
  name?: string;
  /** What the end screen says follows it, before its countdown: "Next match in" when unset. */
  next?: string;
}

/**
 * The definition a tactics match on `map` plays (`own`, else its open map of `open`, else the map's or its variant of `mapSeed`),
 * with its buildings where they stand: the room's and every page's, the host's or a remote one's.
 */
export const tacticsDef = (map: string, mapSeed?: number, own?: WorldDef, open?: number) => {
  // An open map asked is played or the match is not: never the hand-made one in its place, which
  // was drawn without a word when the generators gave none (the user, 2026-12-23).
  const wide = own || open === undefined ? undefined : openMap(map, open);
  const drawn = own ?? wide ?? (mapSeed === undefined ? MAPS[map] : mapOf(map, 'ctf', mapSeed));
  // Highline's control points are buildings on this page alone (buildings/, lot 2, 2026-12-20): a
  // definition of their own, handed to the room and to the game, so the host and the prediction
  // collide with the same brushes; Highline itself, every other page's, is left as it is.
  // A generated Highline gets them too where its layout has room (lot 3, 2026-12-20,
  // buildings/site/): a definition of its own as well, the variant left as it is.
  const def = tacticsFor(map, drawn);
  return {
    def,
    /** Whether the tactics' buildings stand on the map: Highline's own, or a generated Highline with room for them. */
    buildings: def === tacticsOf(MAPS.highline) || !!siteIn(def),
    /** Where they stand on a generated Highline (buildings/site/), none on Highline's own. */
    site: siteIn(def),
  };
};

/** The shop of `army`, its budget times `raise`. */
const shopOf = (army: Army | undefined, raise = 1): Shop => ({
  budget: Math.round((army?.budget ?? BUDGET) * raise),
  kinds: army?.kinds ?? SQUAD_TYPES,
});

/** The match: `every` drives the room's ticks (Room.start(), setInterval by default). */
export const createMatch = (o: TacticsOptions = {}, every?: Every) => {
  const map = mapKey(o.map);
  const side = o.side === undefined ? undefined : o.side === 1 ? 1 : 0;
  const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
  const { def, buildings, site } = tacticsDef(map, o.mapSeed, o.def, o.open);
  // The vehicles' crews are bodies of the room too, where the map has motor pools (vehicles/).
  const bodies = def.open?.pools ? BODIES : ALL;
  const room = new Room(
    {
      map,
      mode: 'ctf',
      bots: bodies,
      // The host's pick of the next map (his pause menu) would load another world under the squads.
      lockMap: true,
      ...(o.open === undefined ? {} : { tactics: { map, open: o.open, seed } }),
      maxPlayers: bodies,
      botSkill: 4,
      scoreLimit: WIN_HOLD,
      timeLimit: MATCH_TIME,
      ...(o.mapSeed === undefined ? {} : { seed: o.mapSeed }),
    },
    def,
  );
  // Seraphfall's space for the dropship's flights, built while the match loads, not at its first drop.
  warmFlights(room.world);
  const player = stocked(shopOf(o.player), def);
  const tactics = createTactics(room, map, seed, {
    mine: player,
    foe: shopOf(
      o.enemy,
      (o.defend ? 1 + DEFEND_BONUS : 1) * (o.foeSkill === undefined ? 1 : FOE_BUDGET[o.foeSkill]),
    ),
    ...(o.foeSkill === undefined ? {} : { foeSkill: o.foeSkill }),
    ...(o.player?.force || o.enemy?.force
      ? { forces: [o.player?.force, o.enemy?.force] as const }
      : {}),
    ...(o.defend ? { defend: true } : {}),
    ...(o.heroRank === undefined ? {} : { heroRank: o.heroRank }),
  });
  // Over the wire as for a remote page (multiplayer lot 5, 2026-12-21): each team's snapshot leaves
  // out the enemies in its fog, with its MSG_TACTICS frame; the commanders' messages are read for
  // their seats, and the match starts once each human seat is ready.
  room.view = tacticsView(room, tactics);
  // The match on: the roster tells each commander's page that the room no longer waits (lot 7).
  const hook = tacticsHook(room, tactics, () => {
    room.held = false;
    room.roster();
  });
  room.tactics = hook;
  const end = createEnd();
  /**
   * The room is held until its commanders are ready (Room.held): it ticks and sends its
   * snapshots, so the game joins and draws, but no bot moves, no shot flies, no clock runs; the
   * tactics wait too. Until #998's fix (2026-12-20) the room did not tick at all, and the page
   * never left "Joining the room".
   */
  room.held = true;
  let running = false;
  /** The last end told the pages. */
  let told: Result | undefined;
  // The tactics layer runs after each of the room's ticks; the first end is told.
  const roomTick = room.tick.bind(room);
  room.tick = () => {
    if (!running) {
      return;
    }
    roomTick();
    if (room.held) {
      return;
    }
    tactics.after();
    const r = tactics.result();
    if (r && r !== told) {
      // Each match's end to every page: a remote commander's end screen reads it (lot 7).
      told = r;
      const text = JSON.stringify({ t: 'tactics', end: r } satisfies ServerText);
      room.humans().forEach(p => p.conn.send(text));
    }
    if (r && !end.done()) {
      end.fire(endOf(r, tactics.team(), tactics.heroDowns()));
    }
  };

  return {
    map,
    def,
    buildings,
    site,
    seed,
    side,
    player,
    room,
    tactics,
    /** The room's side of the commanders' pages (hook.ts): its seats' ready, for a server's seats. */
    hook,
    human: () => room.players().find(p => !p.bot),
    /**
     * Puts the human on the player's side: a bot of that side, if any, takes his place on the
     * other. Before setup(), which spawns everyone on his side's base.
     */
    seat() {
      const me = room.players().find(p => !p.bot);
      if (!me || side === undefined || me.info.team === side) {
        return;
      }
      const swap = room.players().find(p => p.bot && p.info.team === side);
      if (swap) {
        swap.info = { ...swap.info, team: me.info.team, color: TEAM_COLOR[me.info.team] };
      }
      me.info = { ...me.info, team: side, color: TEAM_COLOR[side] };
      room.roster();
    },
    /** Starts the room's ticks (held till go()). */
    start() {
      running = true;
      room.start(every);
    },
    held: () => room.held,
    /** Unfreezes the room: the match is on. */
    go() {
      room.held = false;
    },
    /** `cb` is told the match's end once, the first match's (TacticsResult). */
    on(ev: 'end', cb: (r: TacticsResult) => void) {
      if (ev === 'end') {
        end.on(cb);
      }
    },
    /** Whether the room's ticks run. */
    running: () => running,
    /** Stops the room for good: its timer and the tactics after its ticks. */
    destroy() {
      running = false;
      room.stop();
    },
  };
};

export type Match = ReturnType<typeof createMatch>;
