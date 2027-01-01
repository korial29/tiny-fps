// What a glory kill seen by its killer is made of (docs/WEAPON.md): a Move is numbers alone, keyed
// on the ticks of the lock, played by glory.ts.
import type { Vec3 } from '../mesh';
import type { Cue } from '../sfx/gloryfx';

/** Places are across (the killer's right), ahead (from him to his foe) and up, metres. */
export type Spot = readonly [number, number, number];

/** A key of a track: its tick, its values, and whether it is a blow's (reached at full speed, not eased into). */
export type Key = readonly [tick: number, value: readonly number[], hit?: boolean];
export type Track = readonly Key[];

/**
 * A body through the move, a track a part, each on its own ticks so that no two joints go together.
 * Places (Spot) are from the foe's feet; angles are degrees in the body's own terms: `turn` is the
 * pelvis's [yaw to his left, pitch forward, roll to his right], `waist`, `chest`, `neck`, `head`
 * each [bend forward, twist to his left, tip to his right].
 */
export interface Figure {
  /** The pelvis. The killer's hangs under the eye instead (Move.view) and has none. */
  hips?: Track;
  turn: Track;
  waist: Track;
  chest: Track;
  neck: Track;
  head: Track;
  /** The wrists, and the ways their elbows point. */
  handL: Track;
  handR: Track;
  elbowL: Track;
  elbowR: Track;
  /** How far the hands are turned palm down about their forearms, degrees from the thumb up. */
  rollL: Track;
  rollR: Track;
  /** How flat the palms lie on the floor, 0 to 1. */
  palmL?: Track;
  palmR?: Track;
  /** The ankles, the ways the knees point, and the soles: degrees the toes are up, and turned out. */
  footL: Track;
  footR: Track;
  kneeL: Track;
  kneeR: Track;
  soleL: Track;
  soleR: Track;
  /** How far the feet hang on their shins instead, off the floor or lying, 0 to 1, and how many degrees their toes point then. */
  hangL?: Track;
  hangR?: Track;
  /** Added to the right foot's place, its knee's way and its toes' bend back (degrees) on a xeno's bones, over what fits every move to them (data.ts XENO_FIT). */
  xeno?: { footR: Track; kneeR: Track; toeR: Track };
  /** His hands shut on something. */
  clenchL?: Clench;
  clenchR?: Clench;
  /** Added to the pelvis's and the hands' places where his joints are drawn on a Hunter's longer bones, which carry the hands past what they hold; and, instead of the figure's, the ways his elbows point and how his hands are shut. */
  hunter?: Pick<Figure, 'handL' | 'handR' | 'elbowL' | 'elbowR' | 'clenchL' | 'clenchR'> & {
    hips: Track;
  };
  /** Added to the parts of a dead foe of other bones than a man's as he lies: what stands off his back and his heels is thicker. */
  lies?: Partial<Record<Exclude<Kin, 'man'>, Partial<Record<Part, Track>>>>;
  /** How hard he strains (a tremor) and pants (his chest's heave), 0 to 1 each. */
  effort?: Track;
}

/** The parts of a Figure that `lies` adds to. */
export type Part =
  | 'hips'
  | 'turn'
  | 'waist'
  | 'chest'
  | 'neck'
  | 'head'
  | `${'hand' | 'elbow' | 'roll' | 'foot' | 'knee' | 'sole'}${'L' | 'R'}`;

/** A hand shut on something, on the stage: the ways its back faces and its fingers point, and by how much it is, 0 to 1. */
export interface Clench {
  back: Track;
  finger: Track;
  on: Track;
}

/**
 * A hand laid flat on the foe, in the own frame of the joint it holds (x to his right, y up, z behind
 * him; metres from the joint): the middle of the palm, the way the back of the hand faces, straight
 * out of him, and the way the fingers point along him.
 */
export interface Lay {
  palm: Track;
  back: Track;
  finger: Track;
  /** On another kin's head, how much farther out, up and back the palm lies than on a man's, from nothing where it is `from` metres off its middle to the whole at `out`. */
  wide?: { from: number; out: number } & Partial<
    Record<Kin, readonly [out: number, up: number, back: number]>
  >;
}

/** A limb of the killer's held on a joint of the foe's as drawn, by the share `on`: the root joint of the limb, the foe's joint, how far off it (a track where the hand travels on him), or how a hand is laid on it. */
export interface Touch {
  limb: number;
  joint: number;
  off?: Spot | Track;
  lay?: Lay;
  on: Track;
}

/** A blow through the view: the tick it lands on, the ticks it rings for and its beats, and how far it throws the view [yaw, pitch, roll, lens], degrees. */
export interface Knock {
  at: number;
  over: number;
  beats: number;
  throw: readonly [number, number, number, number];
}

/** Blood out of the foe, in the game's own drops (beams/ gore()), as his killer sees it; the others see it thrown wider (played.ts SEEN). */
export interface Spurt {
  /** The tick it starts on, the ticks it takes, and its drops: the renderer keeps 192 in all, the newest. */
  at: number;
  over: number;
  drops: number;
  /** The line its source runs along meanwhile: from this joint of the foe's, else from the stage's feet (out of his head, for the others). */
  joint?: number;
  path: readonly [Spot, Spot];
  /** The way it is thrown on the stage, m/s, and how far it scatters off it. */
  way: Spot;
  scatter: number;
  /** The least and the most of its size a drop keeps close to the lens, where the game's shrink to a tenth. */
  near?: readonly [number, number];
}

/** Whose head the steel goes through: a man's, a Hunter's on his own bones, a xenomorph's. */
export type Kin = 'man' | 'hunter' | 'xeno';

/** What a killer has in hand: a Hunter's wrist blades, the marine's sabre, anyone else's katana, or nothing. */
export type Arm = 'fists' | 'katana' | 'sabre' | 'claws';

/**
 * The blades in the killer's hand run through a joint of the foe's as drawn (steel.ts), by the share
 * `on`: through the spot `at` of the joint's own frame, by whose body it is, along `way` in that frame; their
 * points `tip` metres past the spot (short of it before they are in). By the share `slid` they are out `long`
 * times as far as in a fight and `past` metres farther through: a helmet is wider than a head.
 */
export interface Steel {
  joint: number;
  /** Until the tick `until`, in this joint of his instead: the first blow's place, off him before then. */
  first?: { joint: number; until: number };
  at: Readonly<Record<Kin, Spot>>;
  long?: Readonly<Record<Kin, number>>;
  past?: Readonly<Record<Kin, number>>;
  way: Readonly<Record<Kin, Spot>>;
  tip: Track;
  /** Laid across him instead: how far off the spot it goes by [across, ahead, up], metres, and the way it points [yaw to the left, pitch up], degrees, all on the stage. */
  drag?: Track;
  slid?: Track;
  on: Track;
}

/**
 * The katana in the killer's hands (hilt.ts), told instead of where his wrists are: the right hand's grip
 * on it (a Spot), the way its blade points [yaw to the left, pitch up], degrees, and how far the left
 * hand is on the hilt behind the right, 0 to 1. Steel in the foe takes it over by its own share.
 */
export interface Hilt {
  at: Track;
  aim: Track;
  left: Track;
  /** It is the marine's sabre, in the right hand alone (sabre/grip.ts): by how much it lies on the slant of the palm, as for a thrust, 0 straight across the fingers to 1 a katana's. */
  lean?: Track;
}

/**
 * The foe's head taken for a trophy (trophy.ts): the killer's left hand closed on it by the share `on`,
 * its wrist at `at` in the head's own frame, turned by `turn` [yaw to the left, pitch up, roll to the
 * right] from flat on its right side, by whose head it is. The host cuts it off at the kill (LIMB.HEAD):
 * from then on it hangs in that hand, `way` telling how far it goes from where it was cut [across,
 * ahead, up, then as `turn`], till the tick `drop`, or sooner if its killer walks off, goes down or
 * puts his weapon away.
 */
export interface Trophy {
  at: Readonly<Record<Kin, Spot>>;
  turn: Readonly<Record<Kin, Spot>>;
  /** How far the hand is turned on it about its own palm, degrees: it settles as it shuts, and gives as it lets go. */
  settle: Readonly<Record<Kin, Track>>;
  on: Track;
  way: Track;
  drop: number;
}

export interface Move {
  name: string;
  /**
   * Done on a boss (boss/marks.ts): his body is his own act's, and his joints here are the places he is
   * struck at. How far the view turns with him, 0 to 1 (`look` is off that way then), and where
   * to: his chest at 0, his face at 1.
   */
  boss?: { watch: Track };
  /** What it is done with, which stays in hand through it: the fists alone, when not told. */
  with?: readonly Arm[];
  /** Its blades through the foe. */
  steel?: Steel;
  hilt?: Hilt;
  /** How far the foe's mouth is open on a cry, 0 to 1. */
  cry?: Track;
  /** The tick a cigar falls from the foe's lips on (dropped() in played.ts), in a move that opens them while he lives. */
  spits?: number;
  /**
   * The tick the foe's neck breaks on, in a move that leaves him his head: it stays on, whole and with
   * its eyes open, where the host tells it burst (LIMB.BURST; keeps() in played.ts), and neck and
   * head are past a man's range from then on.
   */
  snapped?: number;
  /** He keeps his head as in a `snapped` move, his neck unbroken: he is killed otherwise. */
  whole?: boolean;
  /** How far he is thrown, his whole body on past his feet, metres from his killer's way: as far as the map leaves him room (room.ts). */
  fly?: Track;
  trophy?: Trophy;
  /** Over 0 while his hands are round the foe: they are drawn in the scene's depth, what is behind him hidden, as steel in him is. */
  round?: Track;
  /** The tick the killer goes back to his own pose and view from, if he stands still: SEEN.STAY and LED.OUT unless told. */
  stay?: number;
  /** Where a dead xeno's tail comes to rest (its Lash), when SEEN.TRAIL does not suit how he lies. */
  trail?: readonly number[];
  /** The view: the eye (Spot), the look off the way to the foe [yaw to the left, pitch up, roll to the right] and the lens added to the field of view, degrees; `lean`, the trunk's own way off the eye it hangs under (a Spot's axes): the shoulder brought behind an arm. */
  view: { eye: Track; look: Track; lens: Track; knocks: readonly Knock[]; lean?: Track };
  /** By how much the view and the hands go with the skull of a foe of other bones than a man's (a Hunter's), 0 to 1. */
  follow?: Track;
  /** How much farther off such a foe the eye is by the same share, and the killer's pelvis from outside, on the stage: his helmet is larger than a head. `look` and `lens` go on top of the view's. */
  taller?: { eye: Vec3; hips: Vec3; look?: Vec3; lens?: number };
  killer: Figure;
  /** What of the killer's body is otherwise for those who see it from outside: his pelvis's place, and what is only so for his own eyes. */
  outside: Partial<Figure> & { hips: Track };
  /** The foe's own; none on a boss. */
  foe?: Figure;
  touches: readonly Touch[];
  spurts: readonly Spurt[];
  /** The killer's hands, left and right: 0 flat to 1 a fist. */
  curls: Track;
  /** And the foe's. */
  foeCurls: Track;
  /** The sounds (sfx/gloryfx.ts), over the lock and after the kill. */
  cues: readonly Cue[];
  after: readonly (readonly [number, number, number, number, number])[];
}
