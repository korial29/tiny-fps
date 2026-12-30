import type { WorldDef } from '../../shared/world';
import type { Result } from '../../shared/protocol/text';
import type { BossKind } from '../../shared/boss/kinds';
import type { GameMode } from '../../shared/mode';
import type { PlayerInfo, SocketLike } from '../../shared/types';
import type { Factions } from '../emblem/crests';
import type { Perk } from '../../shared/perks/data';
import type { ClassKey } from '../catalog';
import type { NemesisReport } from '../conquest/nemesis';
import type { Clip, Sprite } from '../sfx/audio';
import type { Told } from '../survival/look';

export type { PlayerInfo, SocketLike } from '../../shared/types';

/** A call on the radio's screen: who speaks, his words shown beside it. */
export interface RadioCall {
  who: string;
  words: string;
  /** His face, once it is painted: the page's own picture. Static alone without it. */
  face?: Promise<CanvasImageSource | undefined>;
  /**
   * A caller nobody has painted, in place of `face`: his look, drawn from the game's own models at load, in the
   * player's colour (play/radio.ts).
   */
  look?: Pick<PlayerInfo, 'body' | 'tone' | 'hair' | 'role'>;
  /** His voice: the clip of a lazy sprite, whose length the screen then keeps to. Silent without it. */
  voice?: { sprite: Sprite; clip: Clip };
  /** The pilot of the ship he is called to, who presses him at its ramp (caves/pilot.ts). */
  pilot?: Pilot;
}

/**
 * Who presses him from the ship: his picture or a drawn face, as the call's, and the lines, one after the other while he is
 * not aboard, all in one lazy sprite.
 */
export interface Pilot extends Pick<RadioCall, 'who' | 'face' | 'look'> {
  sprite: Sprite;
  lines: readonly { words: string; clip: Clip }[];
}

export interface TinyFpsOptions {
  name: string;
  /** WebSocket URL, e.g. ws://localhost:8787/demo (the path picks the room). */
  url?: string;
  /** Any WebSocket-like socket, e.g. localSocket('room') from '@korial29/tiny-fps/local'. */
  socket?: SocketLike;
  /**
   * The map's key in MAPS ('highline', the default, 'tranquility', 'landfall' or 'seraphfall'),
   * built while the room is joined. The room's roster says the map it plays, and the game follows
   * it: the host picks it.
   */
  map?: string;
  /**
   * A definition played in place of `map`'s own, for that key alone and with `seed` alone (none
   * when unset): a page's variant of a map (the tactics demo's Highline with its buildings,
   * demo/rts/, 2026-12-20; a generated Highline with them, given with its seed, lot 3). The host's
   * room must play the same one (Room's `def`) so the prediction agrees. Absent: mapOf()'s.
   */
  def?: WorldDef;
  /**
   * The seed of a generated variant of the map (Rules.seed, gen/): the conquest's lesser
   * territories. The roster's word wins, as for the map.
   */
  seed?: number;
  /**
   * The game the room plays: 'ctf' (the default), 'survival', 'zone' (king of the hill) or 'deathmatch' (everyone for himself,
   * no flag, first to 20 frags). The roster's word wins, as for the map.
   */
  mode?: GameMode;
  /** In mode 'boss', who is fought (Rules.boss); absent, the Dictator. The roster's word wins. */
  boss?: BossKind;
  /** The character to play (BODY): the man (0, the default) or the woman (1). The look only. */
  body?: number;
  /**
   * The class to play: sent in the join, and preselected on the title screen and the character
   * screen. One the map or the mode does not offer falls back to the map's default, as in the game.
   */
  role?: ClassKey;
  /**
   * With `role`: the class is final. The character screen offers its tile alone and the pause menu
   * no other class (the conquest's, the user, 2026-12-16). Off by default.
   */
  lockRole?: boolean;
  /**
   * The room plays conquest's progression (Rules.ranked; the user, 2026-12-16): the rank panel on
   * the character screen, the rank's kit, no racks, the XP bar and the insignia. The roster's word
   * wins, as for the map. Off by default.
   */
  ranked?: boolean;
  /**
   * The conquest's region bonuses the player holds (perks/data.ts; the user, 2026-12-18), sent in
   * the join: only a ranked room plays them. None by default.
   */
  perks?: Perk[];
  /**
   * The conquest's win streak bonus on a won match's XP, a fraction (conquest/data.ts streakBonus();
   * the main session on the user's delegation, 2026-12-18). None by default.
   */
  xpBonus?: number;
  /**
   * The conquest's factions, whose emblems its bases show (emblem/crests.ts; the user,
   * 2026-12-23): the player's at red's, the rival's at blue's. None by default: capture the flag
   * alone then shows any, Krigare for red and Terran for blue.
   */
  factions?: Factions;
  /**
   * Who calls him to the ship out of the caves, on the radio's screen (docs/CAVES.md "The way out"): his
   * faction's mentor in the conquest. None by default: the HUD's goal alone tells him.
   */
  call?: RadioCall;
  /** A line under the pause menu's Quit, to warn of what it costs. None by default. */
  quitNote?: string;
  /**
   * The mode the HUD's Game mode panel tells, when it is not the one played (tactics, whose room
   * plays capture the flag: demo/rts/mount.ts, 2026-12-21; the conquest's caves). The mode played by default.
   */
  goal?: Told;
  /**
   * Opens on the character screen (lobby.ts): the room is joined and the map loads only once its
   * Start is pressed, with the character picked there. Without it, the room is joined at once.
   */
  cast?: boolean;
  /**
   * false: no spoken voice, neither the announcer's nor the players' (taunts, cries, radio). Their
   * sprites (about 190 KB of Opus, or 465 KB of MP3) are then never downloaded. The synth's sounds,
   * the music and the announcer's words on screen stay.
   */
  voices?: boolean;
  /**
   * false: every animation frame draws, whatever the display's refresh (play/pacing.ts). For the perf
   * harness, whose Chrome runs uncapped: its frames have no refresh period, and the pacing's 15 s
   * fall-back to 60 fps read as a second regime of ~24 ms frames in Fine (2026-12-18). On by default.
   */
  pacing?: boolean;
  /**
   * true: the display settings the player has not chosen are picked for his machine, measured behind
   * the loading screen of his first match (auto/; the user, 2026-12-29). Off by default: the game's
   * own pages ask for it, the perf and shots harnesses never do, so their settings stay fixed.
   */
  auto?: boolean;
}

/**
 * quit: the player left from the pause menu (Escape, then Quit); the page decides where he goes.
 * start: the character screen's Start (TinyFpsOptions.cast), the map loading from then on.
 * aboard: he is in the ship that takes him out of the caves: won, though the ship's leaving still plays.
 * frag: a player put another down (TinyFps.frags() is up to date). end: a match is over
 * (TinyFps.result() tells who won).
 */
export type TinyFpsEvent =
  | 'roster'
  | 'open'
  | 'close'
  | 'quit'
  | 'start'
  | 'frag'
  | 'aboard'
  | 'end';

/** How a match ended, as the host told it. */
export interface MatchResult {
  /** The captures of red and blue; [0, 0] in survival and deathmatch. */
  score: [number, number];
  /** Every player's result: `team` is his own (2 or more, unique) in deathmatch. */
  players: Result[];
  /** Deathmatch: the ids at the top, one for a win, several for a draw. */
  top?: number[];
  /** Survival: the wave the humans got to, and whether they were overrun. */
  wave?: number;
  lost?: boolean;
  /** Assassination: the winning team, which the score does not tell (winnerOf()). */
  win?: number;
}

/** What a scene (one map's match) offers its page, beside the room's own API. */
export interface Scene {
  destroy(): void;
  setRole(role: number): void;
  /** The stars the last match earned, as a bit mask (conquest/stars.ts); 0 outside conquest or before an end. */
  stars(): number;
  /** Says a line over the game's radio (Audio.radio()), unlocking the sound: it comes on a gesture. */
  radio(sprite: Sprite, clip: Clip): void;
}

export interface TinyFps {
  on(ev: TinyFpsEvent, cb: () => void): void;
  /** Everyone in the room, the own player included. */
  players(): PlayerInfo[];
  /** The own player's id in players(), undefined before the room's first roster. */
  you(): number | undefined;
  /**
   * Deathmatch: each player's frags this match by id, live; empty in the other modes. Follow it
   * with the 'frag' and 'roster' events.
   */
  frags(): ReadonlyMap<number, number>;
  /** How the last match ended (see MatchResult), undefined before the first one ends. Read it on the 'end' event. */
  result(): MatchResult | undefined;
  /** The conquest's grudge off this match's frags: the foe that downed the own player most, and whether he put the nemesis down. Read it on the 'end' event. */
  nemesis(): NemesisReport;
  /**
   * Changes the class at once, keeping the build, tone and hair. A class the map or the mode does
   * not offer falls back to the default. Once the character screen's Start has joined the room.
   */
  setRole(role: ClassKey): void;
  /** The stars the own player earned in the last match, as a bit mask (conquest/stars.ts), 0 when none. Read it on the 'end' event. */
  stars(): number;
  /**
   * Says `clip` of the lazy `sprite` over the game's radio, at the voices' level and through the
   * player's volume and mute, one speaker at a time with the announcer (Audio.radio()). Call it on
   * a gesture: it lets the sound start. Silent before the match's scene.
   */
  radio(sprite: Sprite, clip: Clip): void;
  /** Closes the socket, stops the loop and removes the canvas. */
  destroy(): void;
}
