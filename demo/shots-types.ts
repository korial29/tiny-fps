// The types of the page scripts/shots/ drives (demo/shots/main.ts): its cameras and its cfg.
import type { Downed } from '../src/client/pose/report/downed';
import type { Lock } from './shots-lock';
import type { GameMode } from '../src/shared/mode';
import type { Duel } from '../src/shared/caves/chief/state';
import type { KEY } from '../src/shared/types';
import type { Kind } from '../src/client/fauna/types';
import type { Detail } from '../src/client/details/data';
import type { STRUCK } from '../src/client/marks/types';
import type { Aa } from '../src/client/render/aa/data';

export type Vec3 = [number, number, number];
export type Cam =
  | {
      orbit: {
        away: number;
        fov: number;
        deg: number;
        eye?: number;
        at?: number;
        zoom?: number;
        level?: boolean;
        aside?: number;
      };
    }
  | { eye: Vec3; at: Vec3; fov: number; turn?: boolean }
  | { victim: { fov: number } }
  /** A fists' glory kill, or a xeno's when the runner is one (Config.glory, shots/feast.ts), in its killer's own eyes; `side` [metres to its right, up]: from there, the killer not drawn. */
  | { glory: { fov: number; side?: [number, number] } }
  /** The same from outside, both of them drawn: from `eye` to `at` [across, ahead, up] from the foe's feet, or his own kill camera (`victim`). */
  | { glory: { fov: number; eye?: Vec3; at?: Vec3; victim?: boolean } }
  /** From the eyes of the red the Jarl grabs (--move jarlgrab*). */
  | { held: { fov: number } }
  | {
      fp: {
        pitch: number;
        fov: number;
        turn?: boolean;
        sway?: boolean;
        aim?: [number, number];
        feel?: boolean;
        /** The view turns and rolls with the own katana's cut, and takes its strike's kick, as in a match. */
        cuts?: boolean;
        bare?: boolean;
        /** The crossbow's bolts, loosed by the key script, fly with their flash, the view's shake and its climb (shots-bolts.ts); `feel` with it. */
        bolts?: boolean;
      };
    }
  | { portrait: true }
  /** The speaker's face on the radio's screen (play/radio.ts), in this skin tone and haircut; `late`: come after the match's load. */
  | { radio: true; late?: boolean; tone?: number; hair?: number };
/** What a guard of a wave does (Fly.wave). */
export type Act = 'stand' | 'run' | 'thrust' | 'swing' | 'dead';

/**
 * A bomb in flight before the camera (Cam's `fly`), and PlayerState fields set `then[0]` seconds
 * after the reset (`then`). `see`: a vision on, the xeno's ('xeno') or the Hunter's mode (1, 2),
 * the scene's foe its prey. `fx`: effects set off in a `zap` scene, each [seconds after the reset,
 * 'smoke' (a ninja's smoke bomb's cloud) or 'boom' (a rocket's explosion), where in the map].
 */
export type Fly = {
  /**
   * The map's animals (src/client/fauna/): `see`, the camera `off` metres from the i-th of a kind, looking at it
   * wherever it goes (`eye` and `at` are not read); `me`, the own player comes to this place so many seconds after the reset.
   */
  fauna?: { see?: [Kind, number]; off?: Vec3; me?: [number, Vec3] };
  /** A free camera (`eye`, `at`) going at this speed from the reset: metres a second along x, y and z, and degrees a second to the left. */
  drift?: [number, number, number, number];
  /** The runner is the Jarl in this of his looks (shots-jarl.ts; jarl/state.ts LOOKS), standing as his model is judged. */
  jarl?: number;
  /** The runner is the Dreadnought in this of its looks (shots-dread.ts; dread/state.ts LOOKS). */
  dread?: number;
  /** The runner is Kazehime in this of her looks (shots-kaze.ts; kaze/state.ts LOOKS), or one of her shrines in this of its own. */
  kaze?: number;
  shrine?: number;
  /** The marine's gladius and his shield (Config.gladius), each this far deployed, 0 to 1: whole when absent. */
  gladius?: [number, number];
  fly?: Vec3;
  then?: [number, Record<string, number | boolean>];
  see?: 'xeno' | number;
  fx?: [number, 'smoke' | 'boom', Vec3][];
  /**
   * The map's crowd (Renderer.setCrowd(), the palace's stands): each [seconds after the reset, its
   * excitement 0 to 1, true to start its wave then].
   */
  crowd?: [number, number, boolean?][];
  /**
   * Marks of shots on the world (shots-marks.ts), laid before the camera's first frame: each hit [a
   * STRUCK or an explosion, across and up the frame from its middle (-1 to 1), times its size, metres for an
   * explosion], shot from the camera's eye or from `from`'s; `age` seconds old (5).
   */
  marks?: {
    hits: [keyof typeof STRUCK | 'BOOM', number, number, number?][];
    from?: { eye: Vec3; at: Vec3; fov: number };
    age?: number;
  };
  /** The runner wears the armour of this rank, as a ranked room's (armor/rank/); absent, the map's. */
  rank?: number;
  /** The haircut the runner picked (HAIR_NAMES); absent, his id's. */
  hair?: number;
  /** Every face held in one pose (expression.ts HOLD): speaking, the jaw open as on a syllable leant on, or the mouth shut. */
  says?: 'open' | 'shut';
  /** The skin tone the runner picked (an index of TONES); absent, his id's. */
  tone?: number;
  /** The Hunter without his helmet, his own head shown, as in the conquest's character picture (Look.bare, soldier/types.ts). */
  bare?: boolean;
  /** The runner dressed as another character than the page's (Config's role and body), for this camera. */
  as?: { role?: string; body?: number };
  /** The landing's round tick the barges are drawn at (CtfScene.landing, assault/barge/): none when absent. */
  landing?: number;
  /** The night fort's searchlights (CtfScene.pools, demo/shots-lamps.ts) `t` seconds along their ways at the first frame, `out` those shot out: none lit when absent. */
  lamps?: { t: number; out?: number[] };
  /** Its weak spots (CtfScene.weak, demo/shots-weak.ts): the melee blows each took, or all broken (or those listed), `after` seconds on, the clock held at the share `pulse` of the blink's period (0.5 its top); whole and without a blink when absent. */
  weak?: { blows?: number[]; open?: boolean | number[]; after?: number; pulse?: number };
  /** The team that holds the landing's bunkers (CtfScene.holder, beachhead/banners.ts): no banner when absent. */
  holder?: number;
  /**
   * The Dictator's storm (shots-storm.ts): the page's first fighter is he, at `him`; each bolt [x, z,
   * the seconds after the reset it falls at]; `rise`, when the shock wave of his rise leaves.
   */
  storm?: { him: Vec3; falls: [number, number, number][]; rise?: number };
  /**
   * The Dictator in his shell of stones (shots-shell.ts), the page's first fighter: his acts [the
   * seconds after the reset it starts at, ACT, seconds it lasts], the bursts of balls [when told, BURST,
   * yaw, pitch, seed] and the stones that break [when, stone; -1: all that are left; -2: the one a shot from the south breaks], `gone` those broken before.
   */
  shell?: {
    acts: [number, number, number][];
    bursts?: [number, number, number, number, number][];
    breaks?: [number, number][];
    gone?: number[];
  };
  /**
   * The Jarl's fight (shots-raid.ts), the page's first fighter: he stands at `him`, turned `yaw` degrees, his acts
   * [the seconds after the reset it starts at, ACT, seconds it lasts], where each leap lands (x, z), how far his
   * axe goes, the seconds his cuts feed him at, off the second fighter; `rage`, his last phase.
   */
  raid?: {
    him: Vec3;
    yaw: number;
    acts: [number, number, number][];
    marks?: [number, number][];
    out?: number;
    cuts?: number[];
    rage?: boolean;
    /** Seen from his cinematic's own camera (src/client/boss/intro/), played from its first tick. */
    film?: boolean;
  };
  /**
   * Kazehime's acts (shots-goddess.ts): the page's first fighter is she, over `at` on the floor, turned `yaw`
   * degrees, playing this move of the report's (src/client/pose/report/kaze.ts); the second her killer, if she has
   * one; `follow`: `eye` and `at` go with her, over the floor (1) or up and down too (2); `low`: she is on it.
   */
  goddess?: {
    move: string;
    at: Vec3;
    yaw: number;
    follow?: 1 | 2;
    low?: boolean;
    /** Her winds and her shrines too, as a match draws them (boss/kaze/): seconds each shrine loses its priest, then breaks; the storm closing from its start; seconds her updrafts are told. */
    fight?: { shrines?: [free: number, broken: number][]; closes?: boolean; drafts?: number[] };
  };
  /**
   * The caves' brood under the rock (shots-hang.ts): the page's first fighter plays these beats of
   * src/client/pose/report/hang.ts; `follow`: `eye` and `at` are off its feet and go with it.
   */
  hang?: {
    from: Vec3;
    yaw?: number;
    wall?: number;
    prey: Vec3;
    beats: object[];
    follow?: boolean;
  };
  /** A scene of the caves (shots-scenes.ts), `from` so many seconds into it; `own`: seen from its own camera, or with what it does to his own eyes' lens. */
  scene?: {
    kind: 'latched' | 'ceiling' | 'threat' | 'escape' | 'leave';
    from?: number;
    own?: boolean;
    /** Where the scene's own man of the room stands, x and z, the player then being at the eye (`escape`). */
    foe?: [x: number, z: number];
  };
  /**
   * The Dreadnought's acts (shots-machine.ts): the page's first fighter is it, at `at`, turned `yaw` degrees,
   * playing this move of the report's (src/client/pose/report/dread.ts); the second its killer, if it has one;
   * `follow`: `eye` and `at` go with it.
   */
  machine?: { move: string; at: Vec3; yaw: number; follow?: boolean };
  /** The page's clock (s) at the picture, or at a motion's first frame: a moment of the storm (src/client/weather/strikes.ts). */
  clock?: number;
  /** The barges' clock runs on from `landing` with the page's (a motion's frames); absent, it stands. */
  sail?: boolean;
  /**
   * The barges are the round's first (shared/assault LEAD): `landing` runs from 0 to 900, the shells falling in the sea
   * round them (src/client/assault/approach/); absent, the usual waves.
   */
  first?: boolean;
  /**
   * The leader at the bow of the round's first barge on `lane` (CtfScene.leader, src/client/assault/leader/) at `landing`'s tick, his
   * words begun at the tick `from`: `eye` and `at` are then in the hull's own frame, across, up and back of the bow, and go with it; the
   * page's fighters (Config.squad) are on the slots, but `seat`, the camera's. `bursts`: [tick, side] of shells in the water.
   */
  leader?: {
    faction: 'terran' | 'krigare' | 'hyoko';
    lane: number;
    from?: number;
    seat?: number;
    bursts?: [number, 1 | -1][];
  };
  /** The camera rides barge [lane, slot]: `eye` and `at` as at `landing`, carried with the slot. */
  ride?: [number, number];
  /**
   * The fighters (Config.squad) ride the barge on this lane, one a slot in their order, facing its
   * bow and carried as the room carries them (shared/assault carry()) at `landing`'s tick.
   */
  riders?: number;
  /**
   * The gun of the landing's bunker `k` (demo/shots-gun.ts): turned `aim` degrees off its seat (yaw
   * to the left, pitch up), `heat` (0 to 1) of the way to overheating; manned by the page's runner
   * when `man`, his own eyes on it for an `fp` camera. `play`: over the seconds since the reset, the
   * aim through its keys [seconds, yaw, pitch], eased between, and the heat of its burst [from, to].
   */
  gun?: {
    k: number;
    aim?: [number, number];
    heat?: number;
    man?: boolean;
    play?: { aim: [number, number, number][]; burst: [number, number] };
  };
  /** The rock that shuts the caves' gorge lies there already (src/client/caves/rockfall/); in the scene `threat` it falls. */
  fell?: true;
  /** The caves' ship called `from` seconds before the reset (0 when absent): it lands (src/client/caves/ship/arrival.ts). The eye runs to `run` at 9 m/s, a marine's sprint. */
  called?: { from?: number; run?: Vec3 };
  /** The own class's racks, as a match tells them (CtfScene.rackSet): whose ship waits in the caves' clearing. The standard ones when absent. */
  racks?: 'gear' | 'hunter' | 'ninja';
  /** With `rts`: the class (ROLE) whose faction's ships fly the page's `ships`; the Terrans' when absent. */
  fleet?: number;
  /** The evacuation ships (shots-evac.ts) this camera sees: a faction's ROLE, where it stands, its yaw in radians, its ramp down (0 to 1; down when absent); `lod`, as the tactics draw it: 2 near, 0 far, in `team`'s paint. */
  evac?: { role: number; at: Vec3; yaw: number; ramp?: number; lod?: 0 | 2; team?: number }[];
  /** What the guards' chief's special attacks leave (shots-special.ts; Duel's, shared/caves/chief/state.ts), `t` ticks old at the reset. */
  special?: Partial<Pick<Duel, 'rings' | 'blades'>>;
  /** One of them (SPECIAL) played by the page's first fighter, their chief (Config.lead), at a man standing at `foe` (x, z), `from` ticks into it at the reset; `low`: under half his health; `parry`: that man sends his crescents back, and he stumbles; `dies`: put down that many ticks in. */
  duel?: {
    act: number;
    foe: [number, number];
    from?: number;
    low?: boolean;
    parry?: boolean;
    dies?: number;
  };
  /** What each of a wave of guards (Config.wave) does, in the fighters' order, again from the first (shots-wave.ts). */
  wave?: readonly Act[];
  /** Their chief with them (Config.lead's fighter): where he stands and how he faces, degrees, and what he does; out of sight without. */
  captain?: { at: Vec3; deg: number; act?: Act };
  /** The overhead view's cut-away round the page's fighters (Config.squad), this radius in metres (render/cut/): none when absent. */
  cut?: number;
};
export type Config = {
  /** The played moves' bare yard (pose/report/yard.ts), lit as Highline, in place of the map. */
  yard?: boolean;
  /** The evacuation ships' chunk loaded, for the cameras that show them (Fly.evac). */
  evac?: boolean;
  /** Who holds the bases, a ROLE: his emblems and, at the night fort, his dress of it (fort/dress/). */
  holder?: number;
  /** The player's faction, a ROLE: the insurgent city's statue (revolt/statue/). The refs from before have none. */
  faction?: number;
  map?: string;
  /** With `mode` 'boss': whose fight's variant of the map (shared/maps.ts DENS); a ref from before has none. */
  den?: 'jarl' | 'dreadnought' | 'kazehime';
  /** A generated variant of the map, drawn from this seed (shared/gen/, mapOf()). */
  seed?: number;
  /** The tactics' open map of the seed, or of this one without a `seed` (shared/gen/open/). */
  open?: number;
  /** With `seed` on Highline, Tranquility, Landfall or Seraphfall: the seed's layout as drawn, unchecked, in this palette (gen/highline/data.ts, gen/moon/data.ts, gen/beach/data.ts, gen/seraph/data.ts PALETTES). */
  palette?: number;
  /** The map's rovers and ships parked on their spawns and pads, as a match starts (rover/park.ts). */
  park?: boolean;
  /** Highline with the tactics demo's buildings on its control points (demo/rts/buildings/), their lights in `owners`' colours (A, B, C; -1 nobody). */
  rts?: boolean;
  owners?: number[];
  /**
   * With `rts`: dropships (src/client/dropship/) set down at `at` (their centre on the ground),
   * heading `yaw` (radians), `t` seconds from their landing at the first frame (dropship/flight.ts).
   */
  ships?: { at: [number, number, number]; team: number; yaw: number; t: number }[];
  mode?: GameMode;
  role?: string;
  body?: number;
  color?: string;
  set?: Record<string, number | boolean>;
  w?: number;
  h?: number;
  move?: string;
  keys?: [keyof typeof KEY, number, number][];
  /**
   * A second katana (shots-duel.ts) `apart` metres ahead, facing the runner, on `keys` of his own
   * (as `keys`): both by the real rules, a cut met by a guard blocked or parried as the host has it.
   */
  duel?: {
    apart: number;
    role?: string;
    keys: [keyof typeof KEY, number, number][];
    /** Blade to blade (shots-lock.ts). */
    lock?: Lock;
  };
  /** Own melee blows landed by script, each [second after the reset, 0 hit | 1 heavy | 2 kill | 3 a parry | 4 a block and 5 a parry of the guard] (shots/smite.ts). */
  smites?: [number, number][];
  /**
   * `champion`: the foe is a conquest capital's champion (shots-champion.ts) of that rank, at `hp`
   * of his health: in gold, his name and health bar over him.
   */
  zap?: {
    foe: number;
    hits?: [number, number][];
    rifle?: boolean;
    champion?: { rank: number; hp: number };
    /** The foe's class (`role`'s names): a marine when absent. */
    role?: string;
  };
  /**
   * The runner kills a foe with his fists from 0.25 s after the reset (shots/glory.ts): the foe's class (`role`), the
   * metres to him, the radians the runner looks aside of him, the move (glory/moves.ts) it plays, and
   * whether it is one of the Hunter's blades.
   */
  glory?: {
    /** The foe is this boss, broken, who lives through it (pose/report/downed.ts). */
    boss?: Downed;
    move?: string;
    role?: string;
    /** Metres across and ahead the foe runs from the lock's start to where he is stopped. */
    run?: [number, number];
    from?: number;
    aim?: number;
    blades?: boolean;
    katana?: boolean;
  };
  /** A survival kind the runner is drawn as (survival/crawler/): the crawler's stand-in. */
  kind?: 'crawler' | 'zombie';
  /** A crawler latched on the runner's face from the reset (survival/crawler/grip.ts), its 2 s lock running. */
  latch?: boolean;
  /** A xeno feasting on the runner from the reset, beside him on his right: its glory kill's lock running. */
  feast?: boolean;
  /**
   * The runner down from the reset, his body taken by a crawler: at ZOMBIE_RISE seconds it is the
   * zombie lying in his place, which rises over RISE (survival/rise/).
   */
  rise?: boolean;
  /** The runner on his spawn's floor, not high over the map: what falls off him lands (survival/burst/). */
  floor?: boolean;
  /** Fighters standing in the map (shots-squad.ts): each [x, y over its floor, z, team, yaw in degrees, role (ROLE index, marine by default), speed m/s]. */
  squad?: [number, number, number, number, number, number?, number?][];
  /** A fixed pose laid over the runner, by name (shots-pins.ts). */
  pin?: string;
  /** The pixel-art mode on (Renderer.pixel(), render/pixel/): a ref from before it draws the classic picture. */
  pixel?: boolean;
  /** The anti-aliasing mode (Renderer.aa(), render/aa/): none keeps the renderer's own default. */
  aa?: Aa;
  /** The level of detail (src/client/details/data.ts), for the marks of shots (Fly.marks) and the sun's light in the air: High when absent. */
  detail?: Detail;
  /** The sun's shadows (Renderer.shadows(), render/cascade/): none keeps the standard ones; the harness asks for fine unless told. */
  shadows?: 'standard' | 'fine';
  /** The runner is the Dictator in this phase of his fight (shots-boss.ts; shared/boss/data.ts PHASE). */
  boss?: number;
  /** The marine's gladius and shield of light in his hands, posed on him (shots-gladius.ts), not yet a weapon of the game. */
  gladius?: boolean;
  /** The runner is one of the Dictator's guards (shots-guard.ts; src/client/guards/). */
  guard?: boolean;
  /** That guard is their chief. */
  chief?: boolean;
  /** The `squad` is a wave of the Dictator's guards, their halberds in their hands (shots-wave.ts). */
  wave?: boolean;
  /** The first of the `squad`, or the one of this rank from 0, is their chief, his halberd in his hands. */
  lead?: boolean | number;
  /** That guard's halberd, in one hand or in two: posed on it (guards/hold.ts), not yet a weapon of the game. */
  halberd?: 1 | 2;
  /** The Jarl's chunk loaded and built, for the cameras that show him (Fly.jarl). */
  jarl?: boolean;
  /** The Dreadnought's chunk loaded and built, for the cameras that show it (Fly.dread). */
  dread?: boolean;
  /** Kazehime's chunk loaded and built, for the cameras that show her or a shrine (Fly.kaze, Fly.shrine). */
  kaze?: boolean;
};
