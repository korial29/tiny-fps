// What the combat's stages share: its dependencies and the state it keeps from frame to frame.
import { climb, series } from './pistol';
import type { SabreHeard } from '../gladius/heard';
import type { Climb, Series } from './pistol';
import { lobbed } from '../../shared/plasma';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Audio, Loop } from '../sfx/audio';
import type { Balls } from './balls';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import type { Duel, DuelOut } from '../duel/cues';
import type { Hud } from '../hud/types';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';
import { createClaws } from './claws';
import { createCues } from './cues';
import { struck } from './impact';
import type { Struck } from './impact';
import type { Blade } from './types';
import { marked } from '../ninja/crossbow/marked';
import type { firsts } from '../gun/reload';
import { arms } from '../weapons/kit';
import { brood, landed } from '../survival/kit';
import type { Brood } from '../survival/survival';

export type CombatAudio = Pick<Audio, 'play'> & Partial<Pick<Audio, 'loop'>>;
export type CombatHud = Pick<Hud, 'vitals' | 'dry' | 'hit' | 'down' | 'banner'>;
export type CombatFx = Pick<
  Effects,
  'fire' | 'cut' | 'wound' | 'lie' | 'quake' | 'blow' | 'heave' | 'punch'
>;
export type CombatTracer = Pick<
  Tracer,
  | 'flash'
  | 'burst'
  | 'jolt'
  | 'impact'
  | 'blast'
  | 'smoke'
  | 'orbs'
  | 'update'
  | 'mount'
  | 'crackle'
  | 'laser'
  | 'rockets'
  | 'flak'
  | 'landed'
  | 'charging'
  | 'lightning'
  | 'electrify'
  | 'tesla'
> &
  Partial<Pick<Tracer, 'ricochet' | 'streak'>> &
  // A test's stub has none.
  Partial<Pick<Tracer, 'guns'>>;
export type CombatBalls = Pick<Balls, 'fire' | 'frame'> &
  Partial<Pick<Balls, 'flak' | 'volley' | 'bounced' | 'free'>>;

/** What the combat reads and moves of the controls (Controls, play/input.ts). */
export interface Aim {
  pitch: number;
  rocketless?: boolean;
}

/** The combat's dependencies (createCombat's arguments) and its state, made once per combat. */
export interface CombatState {
  world: World;
  audio: CombatAudio;
  hud: CombatHud;
  fx: CombatFx;
  tracer: CombatTracer;
  ctl: Aim;
  balls: CombatBalls;
  /** Whether a player is a xeno. */
  beast: (id: number) => boolean;
  /** Whether a player fires the Hunter's harpoon rather than a plasma ball. */
  hunter: (id: number) => boolean;
  /** Whether a player is a ninja. */
  ninja: (id: number) => boolean;
  /** Puts a hit's mark on the crosshair, or holds it back (glory/). */
  mark: (show: () => void) => void;
  /** The marine's sabre heard, in place of the katana (gladius/heard.ts). */
  sabre: SabreHeard | undefined;
  /** The sounds and beams of the shots, cuts and cries (createCues()). */
  cues: ReturnType<typeof createCues>;
  /** The xenos' claws raised and let go charged (claws.ts). */
  claws: ReturnType<typeof createClaws>;
  /** A ninja's throw or shot, heard from `at` (his own when undefined). */
  throwCue: (p: PlayerState, at?: Vec3) => void;
  /** The muzzle of a runner's gun (his rail gun's in hand), as he fires at what he looks at. */
  gun: (p: PlayerState) => Vec3;
  /** Whether the weapon in a player's hand has just come to it for the first time (firsts()). */
  fresh: ReturnType<typeof firsts>;
  /** The survival crawlers' cries as they leap (survival/crawler/cry.ts), once their chunk is in. */
  leaps: () => ReturnType<Brood['createLeapCries']> | undefined;
  /** The own player after each live step that fired, since the last frame, and how many balls it threw. */
  pending: PlayerState[];
  thrown: number[];
  /** When a flak shard's ping was last heard (ms), and how many. */
  pinged: { ping: number; n: number };
  /** When each material's impact was last heard (combat/impact.ts). */
  struck: Struck;
  before: PlayerState | undefined;
  /** When the own runner fell, by performance.now(); 0 while he is up. */
  fellAt: number;
  held: boolean;
  /** The saber locks under way, and what their cues drive (duel/cues.ts). */
  duels: Duel[];
  sparring: DuelOut;
  /** The `shots` of each other player at the last frame, and what the katana reads of him. */
  seen: Map<number, number>;
  /** The health of each other player at the last frame, whether he was down, his vertical speed and the arm a rifle burst off him (armOff()). */
  lives: Map<number, [number, boolean, number, number]>;
  blades: Map<number, Blade>;
  /** The own cuts started in the live steps since the last frame. */
  cuts: number[];
  /** Each other player's charge at the last frame: the strength of his next shot. */
  charges: Map<number, number>;
  /** Each other player's dash timer at the last frame: a xeno's dash is heard as it goes up. */
  dashed: Map<number, number>;
  /** The own rail gun's hum, its bolt's growl (BUZZ) and snarl, started when it is first in hand. */
  hum: Loop | undefined;
  buzzing: Loop | undefined;
  snarl: Loop | undefined;
  /** The ms of the own bolt's next random snap. */
  snapAt: number;
  charging: Loop | undefined;
  /** The own shoulder cannon's lock (lock()). */
  locked: Vec3 | undefined;
  /** The pistol's: the own look's climb, and the run of the own shots and of the own hits (pistol.ts). */
  climb: Climb;
  volley: Series;
  /** Whether a player's pistol and rifle are the marine's (combat/gunfire.ts). */
  marine: (id: number) => boolean;
  /** The last shot of the series whose tail was played (pistol.ts cooled()). */
  cooled: { at: number };
  combo: Series;
}

/** The weapon in the hand of `p`: 0 the gun, 1 the katana, 2 the rail gun, -1 none. */
/** Whether a player's swing is a blow of his fists: no weapon at all. */
export const fists = (p?: Blade) => !!p && (!p.blade || !!p.fists) && arms.handOf(p) < 0;

/** The combat's state at its start, around its dependencies (createCombat's arguments). */
export const createState = (
  world: World,
  audio: CombatAudio,
  hud: CombatHud,
  fx: CombatFx,
  tracer: CombatTracer,
  ctl: Aim,
  balls: CombatBalls,
  drawn: ((id: number) => Vec3 | undefined) | undefined,
  voice: (id: number) => number,
  bodyOf: (id: number) => number | undefined,
  beast: (id: number) => boolean,
  hunter: (id: number) => boolean,
  ninja: (id: number) => boolean,
  team: (id: number) => number | undefined,
  mark: (show: () => void) => void,
  sabre: SabreHeard | undefined,
): CombatState => {
  const marine = (id: number) => !hunter(id) && !ninja(id) && !beast(id);
  const cues = createCues(world, audio, tracer, balls, voice, bodyOf, beast, hunter, team, marine);
  const { rate } = cues;
  /**
   * A ninja's throw or shot, heard from `at` (his own when undefined): by the weapon in his hand
   * (the others' `power` is not on the wire), a smoke bomb tossed underhand.
   */
  const throwCue = (p: PlayerState, at?: Vec3) => {
    const [sound, db] = lobbed(p)
      ? [SOUND.NINJA_BOMB, -4]
      : p.sided
        ? [SOUND.NINJA_SHURIKEN, -1.5]
        : p.railed
          ? [SOUND.NINJA_CHAIN, -2]
          : p.rifled
            ? [SOUND.NINJA_BOMB, -1]
            : [SOUND.NINJA_BOW, 0];
    audio.play(sound, at, db, lobbed(p) ? 0.8 * rate() : rate());
  };
  /** The muzzle of a runner's gun (his rail gun's in hand), as he fires at what he looks at. */
  const gun = (q: PlayerState): Vec3 => {
    const p = marked(q, ninja(q.id));
    // A long gun is shouldered, which only the drawn runner knows (soldier.ts).
    const d = p.railed || p.rifled || p.flaked || p.rocketed ? drawn?.(p.id) : undefined;
    return d
      ? [p.x + d[0], p.y + d[1], p.z + d[2]]
      : arms.tip(
          // The marine's pistol in both hands, before his eyes (soldier/brace.ts).
          ...arms.aimed(p, arms.focus(p, world)[0], !hunter(p.id) && !ninja(p.id)),
          arms.kindOf(p),
          hunter(p.id) && !!p.sided,
        );
  };
  return {
    marine,
    world,
    audio,
    hud,
    fx,
    tracer,
    ctl,
    balls,
    beast,
    hunter,
    ninja,
    mark,
    sabre,
    cues,
    claws: createClaws(audio, beast, rate),
    throwCue,
    gun,
    fresh: arms.firsts(),
    leaps: landed(() => brood.createLeapCries?.(audio)),
    pending: [],
    climb: climb(),
    volley: series(),
    cooled: { at: -Infinity },
    combo: series(),
    thrown: [],
    pinged: { ping: -Infinity, n: 0 },
    struck: struck(),
    before: undefined,
    fellAt: 0,
    held: false,
    duels: [],
    sparring: {
      sabre: p => sabre?.of(p),
      play: (id, at, db, rate) => audio.play(id, at, db, rate),
      crackle: at => tracer.crackle(at),
      quake: k => k && fx.quake(k),
      rate,
    },
    seen: new Map<number, number>(),
    lives: new Map<number, [number, boolean, number, number]>(),
    blades: new Map<number, Blade>(),
    cuts: [],
    charges: new Map<number, number>(),
    dashed: new Map<number, number>(),
    hum: undefined,
    buzzing: undefined,
    snarl: undefined,
    snapAt: 0,
    charging: undefined,
    locked: undefined,
  };
};
