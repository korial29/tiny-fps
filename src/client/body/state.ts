import { createFlow } from '../katana/flow';
import type { Flow } from '../katana/flow';
import type { Bout } from '../gladius/motion/state';
import { createWard } from '../katana/ward/state';
import type { Ward } from '../katana/ward/state';
import { newClinch } from '../duel/clinch';
import type { Clinch } from '../duel/clinch';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { createGait } from '../gait/create';
import { firsts, pressAt } from '../gun/reload';
import type { Vec3 } from '../mesh';
import { createTrail } from '../katana/trail';
import type { BowView } from '../ninja/view';
import type { Lift } from '../hunter/repeater/lift';
import type { Wind } from '../ninja/clock';
import type { Chain, Reel } from '../ninja/kusarigama/beat';
import type { Held } from '../ninja/kusarigama/view';
import { THROW } from './constants';
import { WIDE } from './data/motion';
import { kit } from '../classes/kit';
import type { Fours } from '../xeno/fours';
import type { Swim } from '../xeno/swim/swim';
import type { Lope } from '../xeno/swipe/lope';
import type { Swiping } from '../xeno/swipe/swipe';
import type { Laid } from './types';
import { stepsOf } from './grip-steps';
import type { Steps } from './grip-steps';

/**
 * What a body remembers between frames: createBody() makes one, and update(), pose(), draw() and the
 * accessors each read and write it (update.ts, pose.ts, draw.ts, create.ts).
 */
export interface BodyState {
  readonly world: World | undefined;
  gait: ReturnType<typeof createGait>;
  /** Where the two hands were at the last draw() (Body.palms). */
  readonly palms: Float32Array;
  build: number;
  /** The skeleton its gait stands on (skeletonOf() in rig.ts): its build's, or the xeno's. */
  skeleton: number;
  tone: number[] | undefined;
  /** The ninja's black suit, with no armour (soldier.ts). */
  ninja: boolean;
  /** The xeno: its own body (beast()) in chitin, claws on its fingertips (hand()). */
  xeno: boolean;
  /** The Hunter's wrist blades use the same deterministic cut timing as the shared blade. */
  hunter: boolean;
  /** In a ranked room, his rank: he wears its armour (armor/rank/); absent elsewhere. */
  rank?: number;
  /** The own player as last seen. */
  me: PlayerState | undefined;
  /** The same with the sabre in his hand, which `me` has not (gladius/motion/bare.ts): what the others are drawn by, his victim first. */
  told: PlayerState | undefined;
  /**
   * The xeno on a wall: on all fours over it as the others see it (fours.ts), heading where it
   * looks, so the body turns with the mouse (the user, 2026-11-16); and until that has blended out.
   */
  readonly fours: Fours;
  /** The xeno swimming (xeno/swim/swim.ts): its own hands pinned back, not a man's stroke. */
  readonly swim: Swim;
  /** The xeno's claw swipe's play head (xeno/swipe/swipe.ts). */
  readonly swipe: Swiping;
  clung: boolean;
  readonly w: {
    amp: number;
    sprint: number;
    air: number;
    rise: number;
    dash: number;
    plant: number;
    wall: number;
    slide: number;
    stun: number;
    gun: number;
    blade: number;
    feast: number;
    swim: number;
  };
  /** The kick of the last shot, 0 to 1, and how much of the right hand's pose the gun and the katana take, as of the last pose(). */
  kick: number;
  /** How strongly the own Tesla bolt holds its target, 0 to 1 (Body.grip()). */
  held: number;
  /** What is laid over its pose (Body.lay()). */
  laid?: Laid;
  hold: number;
  grasp: number;
  wide: number;
  /** How far through its cut the katana is, -1 when it is not cutting; and the light it leaves. */
  prog: number;
  /** The saber lock he is in, or is just out of. */
  readonly clinch: Clinch;
  readonly trail: ReturnType<typeof createTrail>;
  /** Where the gun points, in the camera's space. */
  target: Vec3;
  /** How far the gun is pushed out of the trunk, in the camera's space, as of the last pose(). */
  lift: Vec3;
  /** How far a slide raises the weapon over the chest, metres, as of the last pose() (overLying()). */
  overChest: number;
  /** st.clock at the last pose(), for the fall of overChest (LYING_FALL). */
  overAt: number;
  /** Seconds, for the flailing of a stumble; and since the last parry. */
  clock: number;
  parry: number;
  /** Swimming: the phase of the stroke (0 to 1), the same rhythm as gait.ts's. */
  swimPh: number;
  /** How far into the parry the katana is (parrying()). */
  braced: number;
  /** Which hand the wall is on: -1 left, 1 right, eased. */
  side: number;
  /** The ledge the hands are on: the body's x and z, the height of its top, and the way the wall faces. */
  grip: { x: number; y: number; z: number; dx: number; dz: number } | undefined;
  /** How closed each hand is, left then right, as of the last pose(); how far the left index is out, pressing a button. */
  readonly curls: number[];
  pointing: number;
  /** How far the right index is out, on the wrist computer's fire key, as of the last pose(). */
  poking: number;
  /** How much the left hand cups the rifle's handguard, 0 to 1, as of the last pose(). */
  cupping: number;
  /** The katana's cut as the host's ticks have it (progress()); `prog` is it as drawn, held by `halt`. */
  cut: number;
  /** The own melee hit's hold (Body.halt()): seconds of it left, and the seconds the own view's play head lags the host's. */
  readonly halt: { left: number; lag: number };
  /** How his katana's cuts flow into each other (katana/flow.ts). */
  readonly flow: Flow;
  /** The marine's bout with his sabre and shield, in hand or being put away (gladius/bearer.ts). */
  bout?: Bout;
  /** Whether he has the sabre, in hand or not: its bracelet is on his arm. */
  sabre?: boolean;
  /** Its held guard as drawn (katana/ward/). */
  readonly ward: Ward;
  /** How much the xeno's own-view hands keep their guard (pose-hands.ts), for the claws' fan. */
  splay: number;
  /** The xeno's run as its own hands follow it (xeno/swipe/lope.ts): the pace, then how far the left's and the right's guard has yielded to the swing. */
  readonly lope: Lope;
  /** What each digit of the xeno's own hands adds to its curl, left then right (index to little, the thumb). */
  readonly digits: readonly [number[], number[]];
  /** How still the xeno stands, 0 to 1: its guard's gestures show by it (xeno/swipe/guard.ts). */
  calm: number;
  /** The own grip as last drawn, in steps (grip-steps.ts). */
  readonly steps: Steps;
  /** The team's colour whose bells are made in the Jarl's shade too (draw.ts); none till the first own view of his den. */
  shaded: string | undefined;
  /** The new battery in the left hand as it brings it from the pouch, in the world; undefined when it is not carrying one. */
  carried: [Vec3, Vec3[]] | undefined;
  /**
   * The weapon in hand as last seen (0 the gun, 1 the katana, 2 the rail gun, -1 none), and the
   * seconds since it came to hand or a swap put its new battery in: it lights up over them (power()).
   */
  drawn: number;
  harpoonDraw: number;
  /**
   * The kind (kindOf()) of the last gun in hand, and whether it was the Hunter's pistol: the one
   * the hand still holds while it is put away for the blades, the katana or the fists. The state
   * has no gun then, and its kindOf() is 0, the Hunter's harpoon.
   */
  gunKind: number;
  gunSided: boolean;
  /** Seconds since the harpoon's last shot: its bolt is drawn leaving the tube (HARPOON_OUT). */
  harpoonShot: number;
  /** Seconds since the own Hunter threw his disc, and since he caught it back; whether it is out (`clip`, gun.ts). */
  discThrow: number;
  discBack: number;
  discOut: boolean;
  /** Seconds since the disc came to his hand: its blades unfold over them (discOpen()). */
  discHeld: number;
  /** Whether the disc is drawn in his hand: not out, or still in it before the release of a throw. */
  discIn(): boolean;
  /** How far the Hunter's own shoulder cannon is folded out: 0 stowed, 1 out (unfold()). */
  cannon: number;
  /** Seconds since the own player's last shot (`shots`): the ninja's loose of an arrow. */
  loosed: number;
  /** Whether it was a rocket of the Hunter's wrist laser. */
  rocketed: boolean;
  /** How far the left fingers fan out (hands()' `fan`): the ninja's open guard (ninja/guard.ts). */
  fan: number;
  /** The clock of the ninja's throws, from the click that winds one up (ninja/wind.ts). */
  wind: Wind;
  /** His kusarigama's chain (kusarigama/beat.ts), its flight as the last frame had it, and the weapon as of the last pose(). */
  reel: Reel;
  chained: Chain | undefined;
  hook: Held | undefined;
  /** The ninja's yumi in view as of the last pose() (ninja/view.ts), undefined out of his hands. */
  bow: BowView | undefined;
  /** Whether the Hunter's own shoulder cannon is in use (the state drawn has it masked). */
  railed: boolean;
  /** The same of his wrist laser, how far its barrels are out, how far its arm is up (hunter/repeater/lift.ts) and its muzzle, the arm up (view space), as of the last pose(). */
  repeating: boolean;
  raised: number;
  readonly fist: Lift;
  wristMuzzle: Vec3 | undefined;
  since: number;
  /** Whether the weapon in hand came to it for the first time (firsts()): only then is it switched on, by hand (the user, 2026-11-09). */
  readonly fresh: ReturnType<typeof firsts>;
  first: boolean;
  /** When the weapon of `kind` in hand is switched on, seconds after it came; -1, at once, when it is not new. */
  pressOf(kind: number): number;
}

export const createState = (world?: World): BodyState => {
  const st: BodyState = {
    world,
    gait: createGait(0, 0, false, true),
    palms: new Float32Array(32),
    build: 0,
    skeleton: 0,
    tone: undefined,
    ninja: false,
    xeno: false,
    hunter: false,
    me: undefined,
    told: undefined,
    fours: kit.xeno.createFours(),
    swim: kit.xeno.createSwim(),
    swipe: kit.xeno.createSwiping(),
    clung: false,
    w: {
      amp: 0,
      sprint: 0,
      air: 0,
      rise: 0,
      dash: 0,
      plant: 0,
      wall: 0,
      slide: 0,
      stun: 0,
      gun: 0,
      blade: 0,
      feast: 0,
      swim: 0,
    },
    kick: 0,
    held: 0,
    hold: 0,
    grasp: 0,
    wide: WIDE,
    prog: -1,
    clinch: newClinch(),
    trail: createTrail(),
    target: [0, 0, 8],
    lift: [0, 0, 0],
    overChest: 0,
    overAt: 0,
    clock: 0,
    parry: Infinity,
    swimPh: 0,
    braced: 0,
    side: 0,
    grip: undefined,
    curls: [0, 0],
    pointing: 0,
    poking: 0,
    cupping: 0,
    cut: -1,
    halt: { left: 0, lag: 0 },
    flow: createFlow(),
    ward: createWard(0, false, true),
    splay: 0,
    lope: { to: 0, pace: 0, w: [0, 0] },
    digits: [
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ],
    calm: 0,
    steps: stepsOf(),
    shaded: undefined,
    carried: undefined,
    drawn: -1,
    harpoonDraw: 0,
    gunKind: 0,
    gunSided: false,
    harpoonShot: Infinity,
    discThrow: Infinity,
    discBack: Infinity,
    discOut: false,
    discHeld: 0,
    discIn: () => !st.discOut || st.discThrow < THROW.release,
    cannon: 0,
    railed: false,
    repeating: false,
    fist: { w: [0, 0, 0], fired: false, ready: 0 },
    raised: 0,
    wristMuzzle: undefined,
    loosed: Infinity,
    rocketed: false,
    fan: 1,
    wind: kit.ninja.newWind(),
    reel: kit.ninja.newReel(),
    chained: undefined,
    hook: undefined,
    bow: undefined,
    since: 9,
    fresh: firsts(),
    first: false,
    pressOf: (kind: number) => (st.first ? pressAt(kind) : -1),
  };
  return st;
};
