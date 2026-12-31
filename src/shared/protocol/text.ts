import type { Weak } from '../infiltration/types';
import type { BotView } from '../bot';
import type { GameMode } from '../mode';
import type { BossKind } from '../boss/kinds';
import type { Choice, PlayerInfo } from '../types';
import type { Perk } from '../perks/data';
import type { Result as TacticsEnd } from '../tactics/result';

/**
 * join: the first frame of a peer, with what he picked on the title screen (Choice: the body, BODY,
 * the man without it; the skin, the haircut, the class). map: the host picks the map of the next
 * match (MAPS key). body: a joined player changes his choice, at once; in a ranked room
 * (Rules.ranked, conquest) between two matches only: the room keeps the class for the match.
 */
export type ClientText =
  /**
   * `rank`: the player's rank (rank/data.ts), 1 to RANK_MAX; absent or invalid reads 1. `perks`:
   * the conquest's region bonuses he holds (perks/data.ts); unknown keys are dropped.
   */
  | ({
      t: 'join';
      name: string;
      rank?: number;
      perks?: Perk[];
      /** A server's tactics room: the print of the map the page drew (`world`), which must be the room's. */
      world?: number;
    } & Choice)
  | { t: 'map'; map: string }
  /**
   * `rank`: the player's rank now (his profile may have climbed in the match): taken with a new
   * class, on the end screen, and ignored while a match is on.
   */
  | ({ t: 'body'; body: number; rank?: number } & Choice)
  /** Watch a bot (its id) and get what it is up to, or stop (no id). */
  | { t: 'watch'; id?: number };

/** What a player did in a match, for the end screen: it carries the name and the team, which a leaver takes out of the roster. */
export interface Result {
  id: number;
  name: string;
  team: number;
  caps: number;
  returns: number;
  /** Enemies he put down. */
  frags: number;
}

/** What put a player down, in a frag message. */
/** CLAW is all the xeno's: claws, tail, pounce, and its acid. */
export const FRAG = {
  GUN: 0,
  BLADE: 1,
  FIST: 2,
  RAIL: 3,
  NADE: 4,
  VEHICLE: 5,
  CLAW: 6,
  /** The xeno's pounce that ate his head (GLORY_HP). */
  GLORY: 7,
  /** The flak shotgun's shards or pellets (the user, 2026-12-01). */
  FLAK: 8,
  /** The rocket launcher's rockets and grenades. */
  ROCKET: 9,
} as const;

export type ServerText =
  /**
   * Everyone in the room, `you` among them, the map played (MAPS key), the host's id (who picks
   * the map) and the map he picked for the next match, when it is another one.
   */
  | {
      t: 'roster';
      you: number;
      players: PlayerInfo[];
      map?: string;
      host?: number;
      next?: string;
      /** The seed of the generated map played (Rules.seed); absent, the hand-made map. */
      seed?: number;
      /** The game played (Rules.mode); absent, capture the flag. */
      mode?: GameMode;
      /**
       * The room plays conquest's progression (Rules.ranked): rank kits, no racks. The predictor
       * builds the host's kit and world from it; absent, an unranked room.
       */
      ranked?: true;
      /** The score that wins a team match (Rules.scoreLimit); absent from an older host: the mode's default. */
      scoreLimit?: number;
      /** King of the hill: the zone's foot [x, y, z], to the centimetre; the client draws from it and never reads the nav. */
      zone?: [number, number, number];
      /** Assassination: the id of the defenders' officer (assassination/), drawn in gold with his health; absent before one is chosen. */
      officer?: number;
      /** The Dictator's fight: his id (boss/), drawn in gold with his bar at the top; absent before he comes in. */
      boss?: number;
      /** Who that boss is (Rules.boss); absent, the Dictator. */
      chief?: BossKind;
      /** Escort: the id of red's VIP (vip/), his health in view under his name; absent before one is chosen. */
      vip?: number;
      /** Escort: the extraction [x, y, z] (blue's flag stand), to the centimetre; the client never reads the nav. */
      extract?: [number, number, number];
      /** Survival's wave, from 1; 0 before the first. */
      wave?: number;
      /** Deathmatch: the frags of each player, by id, sent afresh at each new match. */
      frags?: [id: number, n: number][];
      /**
       * Tactics (Rules.tactics, the server's lot 6): the commander seat the receiver holds, his
       * team's (absent: none). The kit comes from the roster's classes.
       */
      tactics?: {
        seat?: number;
        /** The seed of the open map played (Rules.tactics.open), which the page was told before it joined (`world`). */
        open?: number;
        /** The room is held: the match starts once both commanders are ready (lot 7). */
        held?: true;
        /** Seconds left before it starts anyway, whoever is not ready. */
        wait?: number;
      };
    }
  /**
   * A server's tactics room to each page that connects, before its join (tactics/open.ts, the user,
   * 2026-12-23): the open map played, `map` a MAPS key drawn from the seed `open`, and the print of
   * its definition. The page draws it, compares, and joins with the print.
   */
  | { t: 'world'; map: string; open: number; print: number }
  /** The room has no place for one more: `why` tells it when it is not the player count (both commander seats taken). */
  /** Tactics (lot 7): a match's end, both sides' account of it, for a remote commander's end screen. */
  | { t: 'tactics'; end: TacticsEnd }
  | { t: 'full'; why?: string }
  /**
   * Player `by` put his enemy `who` down with `how` (FRAG), the weapon `arm` (ARM, protocol/arm.ts;
   * absent from an older host): his `n`th frag this match, and `first` when it is the match's first.
   * Not sent for a fall, an own blast or after the match.
   */
  | { t: 'frag'; by: number; who: number; how: number; arm?: number; n: number; first?: true }
  /**
   * The receiver took damage from another player, who stood at (`x`, `z`) in metres, rounded to 0.1,
   * when it landed: the HUD points its damage arcs there. Sent to the victim alone, never for a fall,
   * an own blast or a hit with no attacker. Presentation only.
   */
  | { t: 'hurt'; x: number; z: number }
  /** The katana's guard of `who` stopped the cut of `by`, or parried it (`parry`); or his sabre's shield, held up, a `shot` of his (gun/shield.ts): to all, presentation only. */
  | { t: 'fend'; by: number; who: number; parry?: true; shot?: true }
  /**
   * The infiltration's weak spot `k` (FortDef.weak), of `kind`, took a blow at `at`, metres, or is broken for good
   * (`open`): to all, for the sound and the debris. Its state is the snapshot's (SneakState.weak).
   */
  | {
      t: 'weak';
      k: number;
      kind: Weak['kind'];
      at: [number, number, number];
      open?: true;
      low?: true;
    }
  /**
   * The receiver's hit just landed on a foe's head (HEADSHOT, the user 2026-12-09): sent to the
   * shooter alone, before a frag it makes, so his HUD and sound tell it. Presentation only.
   */
  | { t: 'head' }
  /** The caves' prisoner is in the ship's bay: his win counts from now, before the match's end (room/caves.ts). */
  | { t: 'aboard' }
  /** The match is over: the final captures of red and blue, and every player's result. */
  | {
      t: 'end';
      score: [number, number];
      players: Result[];
      /** Survival: the wave the humans got to, and whether they were overrun before the clock ran out. */
      wave?: number;
      lost?: boolean;
      /** Deathmatch: the ids at the top, one for a win, more for a draw. */
      top?: number[];
      /**
       * The winning team when the score does not tell it: assassination's (red with the officer's
       * downs, else blue at the clock, whatever the score), escort's (red with the VIP out, else
       * blue) and the Dictator's fight's (red with him beaten, else blue). Absent: the higher score wins.
       */
      win?: number;
    }
  /** What the bot a player watches is up to, ten times a second. */
  | ({ t: 'bot' } & BotView);

/** The team a team match's end gives the win to (`win`, else the higher score), or -1 for a draw. */
export const winnerOf = ({
  score: [r, b],
  win,
}: {
  score: [number, number];
  win?: number;
}): number => win ?? (r > b ? 0 : b > r ? 1 : -1);

/** The text of a headshot told to its shooter, the same each time. */
export const HEAD_TEXT = JSON.stringify({ t: 'head' } satisfies ServerText);

/** Returns null on anything that is not a known text message. */
export const parseText = <T extends ClientText | ServerText>(raw: string): T | null => {
  try {
    const msg = JSON.parse(raw);
    return msg && typeof msg.t === 'string' ? msg : null;
  } catch {
    return null;
  }
};
