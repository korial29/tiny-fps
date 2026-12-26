import type { Seat as GunSeat } from '../../shared/assault/types';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Deck } from './deck';
import { JOINT as J, RESTS, rest } from '../rig';
import type { Floor, Foot, Seat } from './types';
import type { World } from '../../shared/world';
import { ARM_M, FORE_M } from './maths';
import type { Key } from './moves';
import { MOVE, MOVES } from './moves';
import { W } from './constants';
import { fidget } from './fidget';
import type { Fidget } from './fidget';
import type { Plant } from '../render/prints';
import type { Pose } from '../rig';
import type { Stance } from '../ready/data';
import { cue } from '../clip/clip';
import type { Cue } from '../clip/clip';
import { createLeap } from './leap';
import type { Leap } from './leap';
import { createLand } from './land';
import type { Land } from './land';
import { createVault } from './vault';
import type { Vault } from './vault';
import { createLedge } from './ledge';
import type { Ledge } from './ledge';
import { createGunnery } from './gun';
import type { Gunnery } from './gun';
import { createStagger } from './stagger';
import type { Stagger } from './stagger';

/** What createGait keeps between frames, in one object made once: update, reach and build take it as `me` (the closure they were cut from). */
export interface State {
  bow: number;
  kind: number;
  fidgets: boolean;
  /** The eye's own body (createGait()). */
  own: boolean;
  out: Pose;
  REST: readonly Vec3[];
  ARM: number;
  FORE: number;
  P: Record<Key, number>;
  KEN: number;
  BARE: number;
  TRAIL: number;
  GO: number;
  READY: number;
  /** The class's combat-ready stance, if any (ready/), and the seconds before he may take it after a lock. */
  stance: Stance | undefined;
  tame: number;
  /** Whether he stood in it last frame. */
  braced: boolean;
  sp: number[];
  plant: { -readonly [K in keyof Plant]: Plant[K] };
  feet: Foot[];
  q: PlayerState;
  known: boolean;
  ph: number;
  steps: number;
  time: number;
  v: number;
  yaw: number;
  wall: number;
  kick: number;
  fall: number;
  flip: number;
  duty: number;
  gate: number;
  grounded: boolean;
  fresh: boolean;
  dirty: boolean;
  built: number;
  still: boolean;
  odd: number;
  strafe: number;
  loose: number;
  pace: number;
  stood: number;
  fid: Fidget;
  faced: number;
  who: number[];
  look: number;
  pitch: number;
  at: Vec3;
  side: number;
  wn: number[];
  lip: number[];
  held: boolean;
  cn: number[];
  cph: number;
  swimPh: number;
  swimRow: number[];
  sat: Seat | undefined;
  /**
   * At a bunker's gun (PlayerState.gun, assault/gun/rider.ts): its pivot and the cradle's yaw and
   * pitch as last seen, and how far the pose has gone onto it (0 to 1).
   */
  gun: { seat: GunSeat; yaw: number; pitch: number } | undefined;
  mount: number;
  /** At that gun: his brace and its recoil, as others see them (gun.ts). */
  gunnery: Gunnery;
  armed: boolean;
  how: number;
  dead: number;
  lay: number;
  far: number;
  y0: number;
  y1: number;
  /** The jump under way, if any: its clip and its flight (leap.ts). */
  leap: Leap;
  /** How much one of Kazehime's updrafts has him, 0 to 1 (borne.ts). */
  borne: number;
  /** The landing of a big drop under way, if any: a roll or a hard one (land.ts). */
  land: Land;
  /** The vault over a low obstacle under way, if any (vault.ts). */
  vault: Vault;
  /** The ledge's grab, hang and climb, if any (ledge.ts). */
  ledge: Ledge;
  /** A bump's stagger on his feet, if any (stagger.ts). */
  stagger: Stagger;
  /** Thrown to the ground by an arc of energy (floored()), not a parried attacker's stumble. */
  fallen: boolean;
  /** The wall-run's entry under way (clip/wallrun.ts ENTRY): its play head from the first foot on the wall. */
  wallIn: Cue;
  /** The last update's world and floor, which keep the feet over it after every clip (floor.ts). */
  world: World | undefined;
  floor: Floor | undefined;
  /** The landing barge's deck under him, set before each update (deck.ts); none on his own feet. */
  deck: Deck | undefined;
  /** How far he stands braced on a deck, 0 to 1, eased (data/deck.ts RIDE.ease). */
  aboard: number;
  /** The deck he was on in the last update. */
  decked: Deck | undefined;
}

export const createState = (bow: number, kind: number, fidgets: boolean, own = false): State => {
  const out = rest([0, 0, 0], 0, kind);
  /** The build's arm: the woman's is shorter (RESTS in rig.ts). */
  const REST = RESTS[kind];
  const [ARM, FORE] = kind
    ? [Math.hypot(...REST[J.FOREARM_R]), Math.hypot(...REST[J.HAND_R])]
    : [ARM_M, FORE_M];
  const P = {} as Record<Key, number>;
  /** After the moves' springs, the sword guard's. */
  const KEN = W + 2 * MOVES.length;
  /** After it, the bare fists' guard's. */
  const BARE = KEN + 2;
  /** After it, how far the hips trail the look (radians). */
  const TRAIL = BARE + 2;
  /** After it, the speed the stride runs at (update.ts). */
  const GO = TRAIL + 2;
  /** After it, how far he stands in his class's stance (ready/). */
  const READY = GO + 2;
  const sp = new Array<number>(READY + 2).fill(0);
  const plant = { n: 0, x: 0, y: 0, z: 0, yaw: 0, side: 1 };
  const feet: Foot[] = [0, 1].map(() => ({
    x: 0,
    y: 0,
    z: 0,
    px: 0,
    pz: 0,
    gy: 0,
    lx: 0,
    ly: 0,
    lz: 0,
    dl: 0,
    tg: 0,
    u: 0,
    x0: 0,
    w: 0,
    pw: 1,
    th: 0,
    tw: 1,
    fy: 0,
    la: 0,
    lt: 0,
    k: -1,
    on: true,
  }));
  /** The state of the last frame, once there is one. */
  const q = {} as PlayerState;
  const known = false;
  const [ph, steps, time, v, yaw, wall] = [0, 0, 0, 0, 0, 0];
  const [kick, fall, flip, duty, gate] = [0, 0, 0, 0.6, 0];
  const [grounded, fresh, dirty, built] = [false, true, true, -1];
  /** Standing last frame; how much of the travel is not ahead (0 forward, 1 sideways or back) and how much to the right; how much of the hips' trail shows. */
  const [still, odd, strafe, loose] = [true, 0, 0, 0];
  /** Strides a second of a step taken standing. */
  const pace = 1;
  /** Seconds standing still on the ground, and the gesture it makes now. */
  const stood = 0;
  const fid: Fidget = fidget(0, 0, false);
  /** The way the body faced last frame. */
  const faced = 0;
  /** Per player: cadence, arm swing of each side, mean tilt, toe-out, the phase of a hang's sway. */
  const who = [1, 1, 1, 0, 0.06, 0];
  const [look, pitch, at] = [0, 0, [0, 0, 0] as Vec3];
  /** The wall of a wall-run: its side of the runner (-1 left, 1 right) and its normal. The ledge held: where the hands took it, the normal and the height of its top. */
  const [side, wn, lip, held] = [1, [1, 0], [0, 0, 0, -1, 0], false];
  /** On a wall (MODE.CLING): the normal toward it, and the phase of the climb, which goes with the speed. */
  const [cn, cph] = [[0, -1], 0];
  /** Swimming: the phase of the stroke (0 to 1) and its pose. */
  const swimPh = 0;
  const swimRow = MOVES[MOVE.SWIM].slice();
  /** The seat he rides in, and whether a weapon keeps his right hand. */
  const sat: Seat | undefined = undefined;
  const gun: State['gun'] = undefined;
  const mount = 0;
  const armed = false;
  /**
   * Down shot or struck: the FALL (0 otherwise), the seconds since, its side (shot: 1 thrown face
   * first, -1 on his back; struck: 1 over to his right), the metres of throw the floor allows, the
   * yaw he went down at and the one he lands at.
   */
  const [how, dead, lay, far, y0, y1] = [0, 0, 1, 1, 0, 0];

  return {
    bow,
    kind,
    fidgets,
    own,
    out,
    REST,
    ARM,
    FORE,
    P,
    KEN,
    BARE,
    TRAIL,
    GO,
    READY,
    stance: undefined,
    tame: 0,
    braced: false,
    sp,
    plant,
    feet,
    q,
    known,
    ph,
    steps,
    time,
    v,
    yaw,
    wall,
    kick,
    fall,
    flip,
    duty,
    gate,
    grounded,
    fresh,
    dirty,
    built,
    still,
    odd,
    strafe,
    loose,
    pace,
    stood,
    fid,
    faced,
    who,
    look,
    pitch,
    at,
    side,
    wn,
    lip,
    held,
    cn,
    cph,
    swimPh,
    swimRow,
    sat,
    gun,
    mount,
    gunnery: createGunnery(),
    armed,
    how,
    dead,
    lay,
    far,
    y0,
    y1,
    leap: createLeap(),
    borne: 0,
    land: createLand(),
    vault: createVault(),
    ledge: createLedge(),
    stagger: createStagger(),
    fallen: false,
    wallIn: cue(),
    world: undefined,
    floor: undefined,
    deck: undefined,
    aboard: 0,
    decked: undefined,
  };
};
