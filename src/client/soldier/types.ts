import type { Attack } from '../guards/attack';
import type { Acted } from '../face/expression';
import type { Bearing } from '../guards/bearing';
import type { Flow } from '../katana/flow';
import type { Bout } from '../gladius/motion/state';
import type { Ward } from '../katana/ward/state';
import type { Swing } from '../hunter/hair';
import type { Hung } from '../hunter/strip';
import type { Ranked } from '../armor/rank/pieces';
import type { Hold } from '../ninja/pose';
import type { Wind } from '../ninja/clock';
import type { Reel } from '../ninja/kusarigama/beat';
import type { Held } from '../ninja/kusarigama/view';
import type { Clinch } from '../duel/clinch';
import type { Choice, PlayerState } from '../../shared/types';
import type { Livery } from '../deathmatch/livery';
import type { Face } from '../face/expression';
import type { Drawn, Played } from '../glory/played';
import type { Held as Trophy } from '../glory/trophy';
import type { Prey } from '../xeno/feast/pummel';
import type { Deed } from '../dictator/acts/deed';
import type { Giant } from '../jarl/acts/deed';
import type { Machine } from '../dread/acts/machine';
import type { Goddess } from '../kaze/acts/goddess';
import type { Stood } from '../jarl/state';
import type { Fours } from '../xeno/fours';
import type { Swim } from '../xeno/swim/swim';
import type { Swiping } from '../xeno/swipe/swipe';
import type { Gait, Seat } from '../gait/types';
import type { Ease } from '../hunter/motion';
import type { Lift } from '../hunter/repeater/lift';
import type { Piece } from '../ragdoll/limbs';
import type { Vec3 } from '../mesh';
import type { solve } from '../rig';
import type { Pose, Quat } from '../rig';
import type { Blow } from '../ragdoll/blows';
import type { Rag } from '../ragdoll/create';
import type { Pieces } from '../render/store';
import type { Trail } from '../katana/trail';
import type { Out } from '../verts';
import type { Shaft } from './harpoon';
import type { Loose } from './loose';
import type { stance } from './stance';

/**
 * What a runner is drawn as: the player's choice, and what only a picture asks for. `bare`: the
 * Hunter without his helmet, his own head shown (hunter/model/face.ts), in the conquest's character
 * picture alone, before his rank earns the helmet (the user, 2026-12-24); no roster sets it, so a match never does.
 * `gold`: the uprising's leader, his cloth and plates in gold (uprising/gold/gold.ts; the user, 2027-01-01).
 */
export type Look = Choice & { bare?: boolean; gold?: boolean };

/** What a runner keeps between frames. */
export interface Runner {
  /** A pose laid over all the others: a glory kill's foe as his killer sees him (glory/), the shots harness's posed scenes (demo/shots-pins.ts). */
  pin?: (pose: Pose, drawn?: Drawn, helm?: number) => Pose;
  /** And its hands' curls, left and right: empty, his gun put away. */
  pinned?: number[];
  /** And his weapon since, falling out of his hand (loose.ts). */
  loose?: Loose;
  /** The ninja's yumi as his hands hold it (ninja/pose.ts), none otherwise. */
  hold?: Hold;
  /** The player as last seen. */
  p: PlayerState;
  /** Seconds a survival xeno has lain in its pool of acid (survival/acid.ts); none while up. */
  pool?: number;
  gait: Gait;
  /** The xeno's gait on all fours (fours.ts): none for the others. */
  fours?: Fours;
  /** The xeno swimming (xeno/swim/swim.ts): none for the others. */
  swim?: Swim;
  /** The xeno's claw swipe's play head (xeno/swipe/swipe.ts): none for the others. */
  swipe?: Swiping;
  /** Posed to threaten, the xeno of the menu's picture (menace()). */
  menace?: boolean;
  /**
   * How much the xeno stands upright (prowl() in prowl.ts), eased toward its speed's share,
   * and the clock (r.t) it was last eased at: its run is off the mark in a frame or two.
   */
  stand?: [w: number, at: number];
  /** The Hunter's harpoon in both his hands (shafted() in harpoon.ts): none until he holds it. */
  shaft?: Shaft;
  /** How much of a dash it is in, eased from 0 to 1: the length of the streaks. */
  dash: number;
  /** Seconds since its last shot, and how far its gun arm is raised to aim, eased from 0 to 1. */
  since: number;
  aim: number;
  /** How much his hands are the ready stance's (ready/), 0 to 1: they give way to a shot and to a reload, and come back slowly. */
  guard?: number;
  /** Never in his class's combat-ready stance (createRunner()). */
  plain?: boolean;
  /** How far its weapon is put away (stowed()), eased from 0 to 1 at the first person's rate. */
  stow: number;
  /** The clock of a ninja's throws, from the click that winds one up (ninja/wind.ts). */
  wind: Wind;
  /** His kusarigama's chain (kusarigama/beat.ts), and the weapon as his hands hold it. */
  reel: Reel;
  hook?: Held;
  /** Where its last shot went, which its gun points at. */
  focus: Vec3;
  /** How far through its katana cut it is, -1 when it is not cutting, the light the blade leaves and the clock of its crackle. */
  prog: number;
  /** A guard's attack with his halberd (guards/attack.ts), undefined out of one: `prog` stays at -1. */
  pole?: Attack;
  /** How he bears it: his whole body with it, and where it lies once he is down (guards/bearing.ts). */
  bearing?: Bearing;
  /** How his cuts flow into each other (katana/flow.ts). */
  flow: Flow;
  /** The marine's bout with his sabre and shield, in hand or being put away (gladius/bearer.ts), and how far from the eye he is drawn, metres. */
  bout?: Bout;
  away?: number;
  /** His katana's held guard as drawn (katana/ward/). */
  ward: Ward;
  /** Seconds since his katana struck a ball back (DEFLECT, katana.ts), from below 0 when it is yet to be drawn. */
  parry: number;
  trail: Trail;
  t: number;
  /** The saber lock he is in, or is just out of (duel/clinch.ts). */
  clinch?: Clinch;
  /** How far the Hunter's shoulder cannon is folded out, 0 stowed to 1 along his look. */
  cannon: number;
  /** How far his wrist laser's barrels are slid out, 0 to 1. */
  laser: number;
  /** The Hunter's wrist laser is in use, the hand empty. */
  repeating?: boolean;
  /** How far his right arm is up to fire it (hunter/repeater/lift.ts). */
  lift?: Lift;
  /** His joints and their turns with that arm wholly up, while it is not: his shots leave from its muzzle. */
  fired?: [Vec3[], Quat[]];
  /** How far the Hunter's wrist blades are slid into the bracer, 0 out to 1: in while his wrist laser is chosen. */
  sheath?: number;
  /** Seconds since the Hunter's disc came to his hand: its blades unfold over them (discOpen()). */
  disc: number;
  /** The Hunter's arms: how much he stands at ease and how much they are his own (settle()). */
  ease?: Ease;
  /** The limb a katana's cut took off, while he is down (see limbs.ts). */
  cut?: Piece;
  /** A Hunter's kill took the head and all four limbs (PlayerState.shred): the limbs, `cut` the head. */
  rest?: Piece[];
  /** Seconds left of the grimace a hit puts on his face, and of the grin of a capture or of a foe put down. */
  hurt: number;
  grin: number;
  /** Seconds left of his anger: a hit, a tackle or a punch from a foe. */
  mad: number;
  /** How far out the fist of a punch is, 0 to 1, eased, and its blow (BLOW). */
  jab: number;
  /** How closed his hands are, left then right, eased toward grasp(). */
  curls: number[];
  blow: number;
  /** How far his head is still thrown back by a blow he took, 1 to 0. */
  flinch: number;
  /** A pistol's ball threw him: how far back, and which shoulder (combat/pistol.ts joltOf()); undefined for a fist. */
  jolt?: [number, number];
  /** The last ball's, which `jolt` turns to. */
  joltTo?: [number, number];
  /** An own melee blow's recoil once its hold is over (soldier/halt.ts): seconds in, and its way. */
  smote?: { t: number; way: [number, number] };
  /** An own melee blow on him (soldier/halt.ts): seconds he is held still, the way it throws him, and his skeleton and place at the impact. */
  halt?: { left: number; way: [number, number]; s: { pos: Vec3[]; rot: Quat[] }; at: Vec3 };
  /** How hard the Tesla gun shocks him, 0 to 1, dying down once it lets go (tesla/). */
  shock?: number;
  /** How strongly his Tesla bolt holds its target, 0 to 1 (Tracer.held()): his gun fights his arms harder (carry.ts). */
  zapHeld?: number;
  /** His face (expression.ts), and the seconds it has yet to live through: soldier() moves it once drawn, where the head's turn is known. */
  face: Face;
  /** The face and the turns of his head a scene has him play (caves/cast/speech.ts). */
  acted?: Acted;
  dt: number;
  /** The seat he rides in, when he does and his rover is known. */
  seat?: Seat;
  /** The head of the runner he looks at (watched()), and how far his own is turned to it, eased: to his right and up, radians. */
  watch?: Vec3;
  /** In the picture of a bare-headed Hunter (Look.bare), where it is seen from: he looks there, whoever is by. */
  viewer?: Vec3;
  /** No cigar, the mouth closed: the radio's face (render/shots.ts Shot.noCigar). */
  noCigar?: boolean;
  /** The id of the runner he looks at, kept while he can be followed. */
  watching?: number;
  gaze?: number[];
  /** With `viewer`: the turn his neck has reached behind the head's (`gaze`). */
  nape?: number[];
  /** The swing of a bare-headed Hunter's dreadlocks (hunter/hair.ts). */
  hair?: Swing;
  /** How the strips under the Hunter's belt hung on his last frame (hunter/strip.ts). */
  skirt?: Hung;
  /** The muzzle of the long gun in his hands as last drawn, from his feet: where its shots are seen to leave (combat.ts). */
  tip?: Vec3;
  /**
   * The floats of the vertex stream his armour took as last drawn, in pairs from and past: the
   * Hunter's gilt bands (HunterBand.gilt), drawn there rather than as pieces; fill.ts gilds them.
   */
  gilt?: number[];
  /** The BUILD of the body (rig.ts, PlayerInfo.body): the man's when absent. */
  build?: number;
  /** The skin and haircut the player picked (PlayerInfo.tone and hair): his id's when absent. */
  look?: Look;
  /**
   * A xeno's glory kill (feast.ts): the id of the other one, how far the xeno is on its
   * prey (mounted(), then down to 0 over FEAST.DROP once it has fed), and the other's feet.
   */
  mate?: number;
  mount?: number;
  /** The size of its prey's body to a man's (Kit size), for the xeno's holds on him. */
  size?: number;
  with?: Vec3;
  /** The xeno's belly as last drawn, for its prey's hands; the seconds it eats on after the kill. */
  bust?: Vec3;
  feed?: number;
  /** Where its prey's feet were as it last held him (FEAST.FEED); the seconds left of its head coming up after (FEAST.LOW). */
  fedOn?: Vec3;
  low?: number;
  /** The share of a drop of blood owed to the next frame (FEAST.GORE, EXECUTE.BLEED), the same from its prey's thighs (FEAST.GRIP), and the drops so far. */
  gore?: number;
  grip?: number;
  drops?: number;
  /** Seconds left of the blood from the neck of one the katana's execution beheaded. */
  bleed?: number;
  /** The execution's victim: the swordsman's feet while he kneels; once beheaded, them and the seconds since. */
  killer?: Vec3;
  slain?: { at: Vec3; t: number; pivot?: number };
  /** The execution's victim's pose as he last knelt, or the xeno's prey's as it last held him: the dead body tips over from it. */
  knelt?: Pose;
  /** Down: the pose as last drawn, lying, which a zombie rising from the body gets up from. */
  laid?: Pose;
  /** Up: the pose as last drawn, which one taken before he was down falls from (survival/rise/rouse.ts). */
  stood?: Pose;
  /** Drawn with no weapon in hand: a survival crawler's kill, its corpse and its zombie (disarm.ts). */
  empty?: boolean;
  /** A zombie rising from a man's body: its progress, 0 lying to 1 up (survival/rise/), and that body as last drawn. */
  rise?: number;
  corpse?: Pose;
  /** The standing pose that body still falls from, for its first moment. */
  felled?: Pose;
  /**
   * The fists' execution (feast.ts pummel()): its killer's ticks into the lock, smoothed between
   * snapshots and running on past it after the kill, and his victim as last drawn; its victim's
   * `fist`, set while he kneels to fists rather than a katana.
   */
  pum?: number;
  /** The fists' glory kill he is in, either of the two, and over which body (glory/played.ts): a boss's victim apart, whose killer has `pum`. */
  glory?: Played;
  /** How thick a helmet he wears in it, metres (glory/trophy.ts helmOf()). */
  helm?: number;
  /** Where his head hangs in his killer's hand, cut off (glory/trophy.ts): in that killer's own eyes, `pinned`'s. */
  trophy?: Trophy;
  /** That kill leaves him his head (glory/played.ts keeps()): no stump, his eyes open. */
  whole?: boolean;
  /** His pose as last drawn. */
  drawn?: Pose;
  prey?: Prey;
  /** The katana's execution (feast.ts lunge()): its swordsman's ticks into the lock, smoothed as `pum`, running on past it for his recovery. */
  exe?: number;
  /** The one he executes is on his knees already (dictator/acts/): his first cut goes lower. */
  stooped?: boolean;
  /** An execution's victim: his ticks into the lock, smoothed as `pum`. */
  doom?: number;
  /** The Dictator's act he is in, or is just out of (dictator/acts/): none for anyone else. */
  deed?: Deed;
  /** The Jarl's fight (jarl/acts/deed.ts): his whole body is its own; none for anyone else. */
  giant?: Giant;
  /** The Dreadnought's fight (dread/acts/deed.ts): its joints are its own; none for anyone else. */
  machine?: Machine;
  /** Kazehime's fight (kaze/acts/goddess.ts): her joints are her own; none for anyone else. */
  goddess?: Goddess;
  /** Held up by the Jarl's fist, or just out of it (jarl/acts/held.ts): that fist as last seen, and how much of him it has, 0 to 1. */
  hung?: { by: Stood; w: number };
  /** Where the small motions of the execution he is in, or was last in, start (feast/flex.ts fateOf()). */
  fate?: number;
  fist?: boolean;
  /** The xeno's glory kill, either of the two: its ticks into the lock, smoothed as `pum`; the xeno's run on past the kill. */
  maul?: number;
  /** The xeno's prey's joints as last drawn, for its holds on him. */
  held?: Vec3[];
  /** Where that prey is, as its eyes follow him (feast/glare.ts). */
  eyed?: Vec3;
  /** The arm a xeno lives without, burst by the rifle, and lies without once down (ragdoll/arm.ts). */
  arm?: Piece;
  /** Seconds since a kusarigama's chain let go of him: its sickle's cut is steel's (limbs.ts). */
  pulled?: number;
  /** The skeleton as last drawn: a limb cut off leaves from it (limbs.ts track()). */
  s?: ReturnType<typeof solve>;
  /** Down: how far he has burnt away in red, above 0 to 1, gone (ember/burns.ts); none while he is whole. */
  ember?: number;
  /** Down: his body never sinks into the floor (the user, 2027-01-01), for it burns away or stays for good (ember/burns.ts). */
  unsunk?: boolean;
  /** The skeleton drawn the frame before `s`: the speed a limp body starts with. */
  prev?: ReturnType<typeof solve>;
  /** Down: the seconds since, the ragdoll once he has gone limp (ragdoll/limp.ts), and whether the frag's weapon has thrown it. */
  limp?: {
    t: number;
    rag?: Rag;
    told?: boolean;
    /** The throw the body took, and whether the pieces cut off have taken it, and where they were last frame. */
    blow?: Blow;
    thrown?: boolean;
    was?: Vec3[];
  };
}

/** What soldier() hands the pieces it draws on the body (hands.ts, gear.ts, arms.ts). */
export interface Dress {
  out: Out;
  r: Runner;
  s: ReturnType<typeof solve>;
  /** The skeleton its head's gear is on: `s`, or a trophy's in its killer's hand (glory/trophy.ts); none on a head cut off as any other. */
  top?: Pick<ReturnType<typeof solve>, 'pos' | 'rot'>;
  colors: number[][];
  lod: number;
  /** The frame's pieces of the store, for a body posed by the shader. */
  gpu?: Pieces;
  /** A rigid piece on a joint (soldier()'s). */
  rigid: (
    key: string,
    at: Vec3,
    q: Quat,
    make: (o: Out, at: Vec3, q: Quat) => void,
    scale?: number,
    w?: boolean,
    thin?: boolean,
    g?: boolean,
  ) => unknown;
  /** How far a bolt has burnt the body away (fried()). */
  k: number;
  /** The same, or how far the dead man's embers have (Runner.ember). */
  burnt: number;
  color: number[];
  build: number;
  picked?: Look;
  ninja: boolean;
  xeno: boolean;
  isHunter: boolean;
  helmets: boolean;
  plated: boolean;
  /** A ranked marine's armour (rankedOf()): his rank's pieces; absent elsewhere. */
  ranked?: Ranked;
  /** The suit's plates worn (COVER): all but on a ranked marine. */
  cover: number;
  armored: boolean;
  plate?: number[];
  /** Where he wears `color`. */
  livery: Livery;
  marine: boolean;
  /** The katana in hand, out (soldier()'s). */
  blade?: boolean;
  carry: ReturnType<typeof stance>['carry'];
  /** The Dictator (dictator/): his robes, beard and throne, no cigar. */
  dictator: boolean;
  /** A guard of his (guards/): his own helmet and pauldrons, no cigar. */
  guarded: boolean;
}
