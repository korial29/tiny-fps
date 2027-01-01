import type { Row } from '../deathmatch/ranking';
import type { XpSummary } from '../profile/events';
import type { Result } from '../../shared/protocol/text';
import type { Choice, Snapshot } from '../../shared/types';
import type { Mark } from './marks';

/** What the end screen shows: the final captures and what each player did. */
export interface Summary {
  score: [number, number];
  players: Result[];
  /** Survival: the wave the humans got to, and whether they were overrun. */
  wave?: number;
  lost?: boolean;
  /** Deathmatch: the ids at the top, one for a win, more for a draw. */
  top?: number[];
  /** Assassination: the winning team, which the score does not tell (ServerText 'end'). */
  win?: number;
  /** The own XP of the match, by deed, with the bar before and after (profile/events.ts). */
  xp?: XpSummary;
  /** Each player's rank, by id (the roster's), for the insignia in front of his name. */
  ranks?: ReadonlyMap<number, number>;
}

export interface Hud {
  /**
   * The title screen with `status` on its button, "Click to play" or why not; '' hides it. `name`,
   * `tag` and `lore` are the map's (WorldDef).
   */
  title(status: string, name: string, tag?: string, lore?: string): void;
  /**
   * Whether the player has been in the game: then the title screen opens on the pause menu (PAUSE)
   * rather than the whole panel, until he plays again. `fresh`: he has not played yet (he comes from
   * the character screen), its first button reads Play.
   */
  paused(on: boolean, fresh?: boolean): void;
  /**
   * The character on the title screen: `pick` is told the whole choice (the body, the skin, the
   * haircut, the class) each time the player changes a part of it. Returns the canvas of his live
   * picture (SHOT pixels).
   */
  cast(
    pick: (c: Choice & { body: number }) => void,
    preview?: (active: boolean) => void,
  ): HTMLCanvasElement;
  /** Shows the loader over the character portrait while its deferred render is pending. */
  previewLoading(loading: boolean): void;
  /** The pictures of the haircuts on offer, in their order (HEAD_PX square): the own head with each. */
  heads(): HTMLCanvasElement[];
  /** The own player's magazines, as his class holds them (Kit's mag, cap, clip): the spare ones counted by them; and the most rockets of the Hunter's wrist laser, 0 while his rank locks them (REPEATER_ROCKETS when absent). */
  magazines(sizes: number[]): void;
  /** Shows or hides the muted mark. */
  mute(on: boolean): void;
  /**
   * The score and the clock at the top, and under them the state of both flags: at home, taken by
   * a player (`who` gives his name) or dropped with the seconds left. Over, the clock reads END.
   */
  match(
    m: Pick<
      Snapshot,
      'score' | 'clock' | 'over' | 'flags' | 'zone' | 'assault' | 'sneak' | 'revolt' | 'caves'
    >,
    who: (id: number) => string,
  ): void;
  /** The markers of this frame (see marks.ts), in the order given; the ones before are removed. */
  marks(list: Mark[]): void;
  /**
   * The orbital station's mission line (mission.ts), `hot` when urgent; none hides it. The landing's
   * objective too (assault/objective/), its frame filled by `share`, 0 to 1, of the hold done.
   */
  mission(text?: string, hot?: boolean, share?: number): void;
  /**
   * The Hunter's current local vision mode, `text` empty for the plain view; with `hint`, the V key
   * is shown with it, blinking in the plain view.
   */
  hunterVision(text?: string, scoped?: boolean, hint?: boolean, bow?: boolean): void;
  /** The shoulder-laser sight, at a screen point and progressing to a lock. */
  hunterAim(at?: [number, number], progress?: number, now?: number): void;
  /** The dark rim of a space helmet's visor around the screen: on while the own player wears one, off otherwise. */
  visor(on: boolean): void;
  /** The red vignette of a tackle, 0 (none) to 1 (full). */
  hurt(level: number): void;
  /** An enemy at (`sx`, `sz`) hit the own player: a red arc round the crosshair points to him. */
  hurtFrom(sx: number, sz: number): void;
  /** Each frame: ages the damage arcs and turns them to the own place and look; `alive` false drops them. */
  hurtArcs(dt: number, x: number, z: number, yaw: number, alive: boolean): void;
  /** Whether a double damage runs on the own player: a red word over the health. */
  fury(on: boolean): void;
  /** The orbital strike's light over the view, 0 (none) to 1 (all white), over the down screen. */
  glare(level: number): void;
  /**
   * The ninja's smoke bomb on the own view (the user, 2026-11-30), 0 (none) to 1: its cloud greying all of it.
   */
  haze(smoke: number): void;
  /**
   * The health as pips out of HP_MAX, and the weapon in hand: the ammo counter with the gun glyph,
   * the blade's glyph (the marine's sabre) when `wield` (or when it is all there is), or the rail gun's lightning left
   * (charge(), 99 full) with the gun glyph in violet when `railed`. -1 ammo is no gun, `blade` is a
   * blade carried, `rail` the rail gun's lightning (-1 none); two or more carried show their slots (1 gun, 2 sabre, 3 rail gun)
   * over the glyph, none hides it. `loaded` is what the battery or the capsule of the gun in hand
   * holds, in the same count: big, with the rest after it as the magazines it makes (an open one for
   * a part) over its count; faded while `swapping` it. `rifle` is the
   * laser rifle's rounds (-1 none), shown with the glyph in red when `rifled` (slot 4), with the
   * `nades` left in its launcher as dots after the count, hollow for the ones spent. `armor` shows
   * as gold pips after the health's, only the ones he has.
   */
  /** A shot just left the magazine in hand low or empty (a quarter of it, LOW_FRACTION): true once per shot. Absent in a stub. */
  dry?(): boolean;
  /**
   * How far the ninja's bomb throw held is charged (the user, 2026-12-10), 0 to 1: a small gauge
   * under the crosshair, hidden at 0. `draw` is the bow's (0 a tap, 1 half, 2 full: drawOf()), its
   * gauge upright on the right of the crosshair, notched at the half draw, green at the full one. Absent in a stub.
   */
  fling?(level: number, draw?: number): void;
  /** The air left in the own lungs, 0 to 1 (water/lungs.ts): the oxygen gauge over the face, hidden at 1, red and pulsing when low. Absent in a stub. */
  air?(left: number): void;
  /**
   * How far off the look the next shot may leave on each axis (the user, 2026-12-12), radians: four
   * ticks round the crosshair's dot, as far as it, hidden at 0. Absent in a stub.
   */
  spread?(by: number): void;
  vitals(
    hp: number,
    ammo: number,
    blade?: boolean,
    wield?: boolean,
    rail?: number,
    railed?: boolean,
    loaded?: number,
    swapping?: boolean,
    rifle?: number,
    rifled?: boolean,
    nades?: number,
    armor?: number,
    fists?: boolean,
    /** The Hunter's pistol is in hand: `ammo` and `loaded` are its own. */
    sided?: boolean,
    /**
     * The Hunter's other gun, out of hand: his harpoon's bolts when `sided`, else his pistol's
     * shots; -1 when he has not found it.
     */
    other?: number,
    /** The flak shotgun's shells carried, those in its barrels included (-1 none); `loaded` is what its barrels hold when `flaked`. */
    flak?: number,
    /** The flak shotgun is in hand (slot 6), or the Hunter's wrist laser (slot 3). */
    flaked?: boolean,
    /** The rocket launcher's rockets carried, those in its barrels included (-1 none); `loaded` is the barrels loaded when `rocketed`. The ninja's: his crossbow's bolts (PlayerState.flak), `loaded` its magazine (PlayerState.rockets). */
    rockets?: number,
    /** The rocket launcher is in hand (slot 7), or the ninja's crossbow (slot 6). */
    rocketed?: boolean,
  ): void;
  /** The health the own player's class has at most (Kit.hp): as many pips. */
  life(max: number): void;
  /**
   * A hit marker on the crosshair for a moment: a ball or a cut of the own player hit; `kill`, his
   * gun put the foe down (bigger, red, longer); `head`, his aimed shot hit the head (amber).
   */
  hit(kill?: boolean, head?: boolean): void;
  /** The face over the health, frame `n` of face.ts (-1 hides it). */
  face(n: number): void;
  /**
   * The own player's character (BODY): the face is hers when she is the woman. `c` is what the
   * roster says he picked, shown chosen on the title screen, and `roles` the classes the map offers
   * (ROLE): the others are hidden.
   */
  wear(body: number, c?: Choice, roles?: number[]): void;
  /**
   * A saber lock: the gauge of the tug of war under the crosshair, with `lead` the own side's, -1
   * (the foe wins) to 1 (he wins); undefined hides it. Under it CLICK! and the seconds `left`: no one
   * leaves a lock before it is settled (the user, 2026-12-04).
   */
  duel(lead: number | undefined, left?: number): void;
  /** The state of being down: `level` 0 (up) to 1 hides or greys the screen, `left` seconds till the respawn (NaN or Infinity: no count, `what` alone). */
  down(level: number, left: number, what?: string): void;
  /** A line in the middle of the top of the screen in `color`, else `team`'s colour, for a few seconds; a newer one replaces it. */
  banner(text: string, team?: number, color?: string): void;
  /**
   * Deathmatch: the ranking of every player by frags (deathmatch/ranking.ts): the own frags and
   * the leader's take the score's place, the top five and the own line show top left. Writes only what changed.
   */
  ranking(rows: readonly Row[], me: number): void;
  /** The own frags this match, top left. */
  frags(n: number): void;
  /**
   * Under the banner for FRAG_MS: `text` ("Bob killed!", '' for none) and the announcer's `award`
   * in gold under it; a newer one replaces both.
   */
  fragged(text: string, award?: string): void;
  /**
   * A line of the kill feed, top right: `by` put `who` down, each [name, team] in his team's
   * colour, the glyph of the weapon between them: `arm` (ARM), else the one of `how` (FRAG), else
   * the word "killed". The newest at the bottom, FEED_MAX at most, each gone after FEED_MS.
   */
  feed(by: [string, number], who: [string, number], how?: number, arm?: number): void;
  /** A line of the kill feed that is no frag, `text` in `team`'s colour ("Officer down (1/2)"). */
  note(text: string, team: number): void;
  /**
   * An ally on the radio: the small screen with `name` in `team`'s colour opens for `s` seconds
   * (and COMM_TAIL more), a newer one taking its place, and shows his `face` (COMM pixels square)
   * as a scrambled transmission with bad reception (signal.ts), static alone without one.
   * `words`, what he says, stand beside the screen meanwhile.
   */
  comm(name: string, team: number, s: number, face?: CanvasImageSource, words?: string): void;
  /** The radio's screen gone at once: a cinematic starts. */
  hush(): void;
  /**
   * The rover: `act` is what E does now ('drive', 'ride', 'get out', GLORY_ACT which pulses; '' hides the prompt), and
   * `speed` the km/h shown at the wheel, where the gun and the crosshair then hide; undefined off it.
   */
  rover(act: string, speed?: number): void;
  /** The camera out of the head for a glory kill (killcam.ts): the crosshair, the gun and the visor's rim go. */
  outside(on: boolean): void;
  /** A cinematic plays (caves/scene.ts): the face, the health and the gauges go; what outside() hides is its own to say. */
  film(on: boolean): void;
  /** The rover's reticle, where its lasers cross: `at` on screen in [0, 1] from the top left; undefined hides it. */
  aim(at?: [number, number]): void;
  /** The ship flown: its missiles and height, and how near its limits are (limits(), ship.ts); undefined hides it. */
  ship(s?: ShipPanel): void;
  /**
   * A vehicle's health, of VEHICLE.HP: `own` in pips for who is seated in it (undefined on foot),
   * and `near` as a small bar over a vehicle close by, `at` on screen in [0, 1] from the top left.
   */
  hull(own?: number, near?: { hp: number; at: [number, number] }): void;
  /** The end screen with the result and each player's captures, frags and returns, `next` seconds before the next match; undefined hides it. */
  end(sum: Summary | undefined, next: number): void;
}

/** What the ship's panel shows. */
export interface ShipPanel {
  nades: number;
  /** Metres over the crater's floor. */
  alt: number;
  /** limits(): the ceiling's and the edge's nearness, 1 at the limit. */
  up: number;
  out: number;
}
