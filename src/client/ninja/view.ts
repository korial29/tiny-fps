// The ninja's yumi in his own first-person view (the user, 2026-12-01; held as The Finals' recurve
// bow, the user, 2026-12-06): in the left hand low in the middle, its upper limb canted far to the
// right, the arrow nocked and its head forward. As he draws, the bow comes up to arm's length and
// cants further, and the right hand pulls the string to the anchor under his jaw, the arrow running
// from the lower right toward the middle of the view, the upper limb out past the top right corner.
// Let go, the string snaps, the right hand flies back, the bow kicks forward and settles in its aim,
// then drops to the lower right, canted further; the right hand fetches the next arrow from his hip, comes up into view from below,
// pinches it onto the string by the grip as the bow comes back to the middle, and draws again.
import { NOCK_TICKS } from '../../shared/ninja/constants';
import { TAU } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { idle } from '../body/idle';
import { wield } from '../body/wield';
import { ease, span } from '../gun/reload';
import { add, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { inv } from '../body/constants';
import { JOINT as J, mul, slerp, solve, turn as rotate } from '../rig';
import type { Pose } from '../rig';
import { ARROW_LONG, YUMI, rested } from './arms';
import { drawn, frameOf, settle } from './pose';
import { chargeOf, reloadOf } from './eased';
import type { Hold } from './pose';

/** The yumi in view: its hold in the world, and its arrow's head in the camera's space. */
export interface BowView extends Hold {
  tip: Vec3;
  /** How far the right fingers' last joints hook round the string (hands()' `hook`, radians). */
  hook: number;
  /** How far the right little finger curls in and the thumb tucks down (hands()' `little`, `push`), 0 to 1. */
  tuck: number;
}

/**
 * The right hand's draw on the string (the user, 2026-12-02, after The Finals' recurve bow): the
 * Mediterranean hook, three fingers barely closed at the knuckles and hooked at the last joints,
 * the string in the crease of the last joint, the nock between the index above and the middle
 * finger below, the back of the hand out to the right. `curl` and `hook` close the fingers
 * (phalanges()); `at` is where the string crosses the hand from the wrist, along the fingers and
 * toward the palm (wield()'s FIST); the little finger curled in and the thumb hanging relaxed toward
 * the palm, as in the video; `below` how far the hand's middle is under the nock, the string's way.
 */
export const DRAW = {
  curl: 0.3,
  hook: 1.3,
  at: [0.104, 0.043],
  below: 0.022,
  /** The little finger curled in off the string, and the thumb's tip toward the palm and the wrist, relaxed (hand space: x the thumb, y the back, z the fingers). */
  little: 0.85,
  /** How far the fingers close while the hand brings the next arrow up to the string: open, reaching. */
  open: 0.3,
  thumb: unit([-0.6, -0.6, -0.3]),
};

/** Camera space (right, up, forward), metres from the eye. */
export const VIEW = {
  /** The anchor, where the full draw brings the nock: under the jaw, right of the eye, out of the view. */
  anchor: [0.06, -0.12, -0.01] as Vec3,
  /**
   * How far the grip is from the anchor along the arrow, raised, and how much larger than its own
   * the bow is drawn in this view (the user, 2026-12-06: as big in view as The Finals' bow, whose
   * limbs fill the screen diagonally). Closer than the left arm's length and enlarged: the draw seen
   * is SEEN of the bow's own, which brings the nock to the anchor from there.
   */
  reach: 0.57,
  size: 1.75,
  /** At rest and nocking: the grip low in the middle, the arrow forward and a little down, the upper limb canted 45°. */
  low: [0.04, -0.17, 0.42] as Vec3,
  lowFwd: [0, -0.12, 1] as Vec3,
  lowUp: [1, 1, 0] as Vec3,
  /** After the loose, while the right hand fetches the next arrow: dropped to the lower right, canted over further. */
  down: [0.05, -0.18, 0.42] as Vec3,
  downFwd: [0.1, -0.25, 1] as Vec3,
  downUp: [1.7, 1, 0] as Vec3,
  /** Raised, the upper limb canted far to the right, out past the top right corner. */
  cant: [1.8, 1, 0] as Vec3,
  /**
   * Where the left fist's middle goes from the grip's middle, in the bow's frame (right, up,
   * forward): up the enlarged grip, so that the fist covers it and the arrow rests on its top (the
   * user, 2026-12-06: the fist sat under the grip, off the riser).
   */
  fist: [0, 0.03, 0] as Vec3,
  /** Ticks of draw (the gun's `charge`) that bring the bow up. */
  rise: 14,
  /** The own arrow's thickness against its own: near the cheek a true one would fill the view. */
  thin: 0.5,
  /** Where the right hand flies after the loose (from the anchor), and the quiver at the right hip. */
  fly: [0.1, 0.04, -0.08] as Vec3,
  quiver: [0.24, -0.5, 0.05] as Vec3,
  /** How far the bow tips forward on the loose (rad), and how it drops (down and out to the right). */
  tip: 0.35,
  drop: [0.03, -0.05, 0] as Vec3,
  /** Where the right hand brings the next arrow up into view from below, and the arrow's heading there. */
  bring: [0.02, -0.17, 0.3] as Vec3,
  bringFwd: [-0.1, 0.25, 1] as Vec3,
  /**
   * Where the right elbow goes (wield()'s `held`): out right with the bow low; down under the hand
   * as the draw folds the arm past the shoulder; down and back at the anchor. Out of the view all
   * along (out to the side or up, the forearm crossed it).
   */
  elbow: [
    [0.35, -0.34, 0.12],
    [0.35, -0.45, 0.15],
    [0.26, -0.48, -0.1],
  ] as Vec3[],
  /** How far ahead the look's end is when the sight is set (m): it sits on the look beyond that. */
  zero: 30,
};

/** The share of the bow's own draw seen in this view: what brings its nock from the grip to the anchor (bow.ts yumi()). */
export const SEEN =
  ((VIEW.reach + 0.03) / VIEW.size - YUMI.bend - 0.01) / (0.45 * YUMI.bend + YUMI.pull);

/**
 * The own arrow's length in this view, as a share of its own: at full draw its head sits a few
 * centimetres past the grip, as a real arrow does, not under the look (the bow's draw seen is short).
 */
export const SHAFT = (VIEW.reach + 0.03 + 0.07) / ARROW_LONG;

/** Where the holder is in his stride: its phase (0 to 1 a stride), its size and the body's clock. */
export interface Stride {
  phase: number;
  amp: number;
  clock: number;
}

/**
 * How the yumi moves with the stride (the user, 2026-12-01: it kept still walking and running), at
 * an amp of 1, low in the hand: metres across with each stride and down with each step, metres
 * forward, and a roll and a nod (rad). Raised, it keeps RAISED of that: the arms hold it steady.
 */
export const SWAY = { across: 0.03, down: 0.025, ahead: 0.012, roll: 0.1, nod: 0.06, raised: 0.35 };

/**
 * The strain of holding the draw (the user, 2026-12-02: small human wavers from the effort), at
 * `effort` 1, the bow at full draw: a slow drift of the arms (metres across and down, radians of
 * roll and nod) and a fine quick tremor on top, each as a share of the drift. The bead wanders
 * round the mark with them; the shot keeps to the look.
 */
export const STRAIN = { across: 0.004, down: 0.003, roll: 0.012, nod: 0.007, tremor: 0.2 };

/**
 * The strain's offset and turn at `clock` (s) for `effort` 0 to 1: sines of unrelated rates, a
 * drift under 1 Hz and a tremor near 8 Hz, so that it never repeats in a way the eye catches.
 */
export const strain = (clock: number, effort: number) => {
  const w = (a: number, b: number, c: number) =>
    effort *
    (0.6 * Math.sin(clock * a) +
      0.4 * Math.sin(clock * b + 1.7) +
      STRAIN.tremor * Math.sin(clock * c + 0.4));
  return {
    at: [STRAIN.across * w(2.1, 3.7, 47), -STRAIN.down * w(1.6, 4.3, 53)] as [number, number],
    roll: STRAIN.roll * w(1.3, 2.9, 41),
    nod: STRAIN.nod * w(1.9, 3.3, 59),
  };
};

/**
 * The yumi's sway in camera space for `stride`, raised `k` of the way: its offset, and a function
 * that turns a camera-space direction by its roll and nod. Standing still it breathes (idle());
 * drawn, it wavers with the `effort` (strain()).
 */
export const swayOf = (stride: Stride, k: number, effort = 0) => {
  const a = stride.amp * (1 - (1 - SWAY.raised) * k);
  const shake = strain(stride.clock, effort);
  const [s, c, c2] = [1, 1, 2].map((n, i) => (i ? Math.cos : Math.sin)(n * TAU * stride.phase));
  const rest = idle(stride.clock, 1 - Math.min(1, stride.amp * 4));
  // Across once a stride, as the hips carry it from foot to foot; down at each footfall.
  const off: Vec3 = [
    SWAY.across * a * s + rest.at[0] + shake.at[0],
    -SWAY.down * a * (1 - c2) * 0.5 + rest.at[1] + shake.at[1],
    SWAY.ahead * a * c,
  ];
  const roll = -SWAY.roll * a * s + rest.roll + shake.roll;
  const nod = SWAY.nod * a * c2 + rest.nose + shake.nod;
  const [rc, rs, nc, ns] = [Math.cos(roll), Math.sin(roll), Math.cos(nod), Math.sin(nod)];
  // Rolled about the look, then nodded about the camera's right.
  const spin = ([x, y, z]: Vec3): Vec3 => {
    const [x1, y1] = [x * rc - y * rs, x * rs + y * rc];
    return [x1, y1 * nc - z * ns, y1 * ns + z * nc];
  };
  return { off, spin };
};

/**
 * How far the string is drawn in the own view (0 to 1) after `charge` ticks: it comes back quickly
 * and slows toward the anchor, which it reaches at full charge (the shot's power is the charge's).
 */
export const pulled = (charge: number) => 1 - (1 - drawn(charge)) ** 1.6;

/** The loose's kick from `loosed` seconds on: 1 at the loose, swinging past 0 and settling by 0.45 s. */
const kick = (loosed: number) =>
  loosed > 0.45 ? 0 : Math.exp(-loosed / 0.09) * Math.cos(loosed * 11) * (1 - loosed / 0.45);

/** Whether `p` holds the yumi: the ninja's gun slot, not his shuriken (`sided`). */
export const bowIn = (p: PlayerState) =>
  !p.down && !p.fists && !p.wield && !p.rifled && !p.railed && !p.sided && p.ammo >= 0;

const at = (o: Vec3, v: Vec3, k: number): Vec3 => [
  o[0] + v[0] * k,
  o[1] + v[1] * k,
  o[2] + v[2] * k,
];

/**
 * The sight's bead in the bow's own frame (x right, y up, -z forward from the grip): where the look
 * crosses the grip's plane with the bow raised and the look's end VIEW.zero ahead.
 */
export const SIGHT: Vec3 = (() => {
  const aim = unit(sub([0, 0, VIEW.zero], VIEW.anchor));
  const [x, u, f] = frameOf(aim, VIEW.cant);
  const grip = at(at(VIEW.anchor, aim, VIEW.reach), u, -YUMI.nock * VIEW.size);
  const d = sub([0, 0, grip[2]], grip);
  return [dot(d, x), dot(d, u), -dot(d, f)];
})();

/**
 * Poses both arms of `q` on the yumi as `me` holds it, `take` of the way (the gun's share of the
 * right hand, Body's `hold`), for an eye at `eye` whose camera space `turn` maps to the world;
 * `target` is the look's end in camera space, `loosed` the seconds since the last arrow left.
 * Closes the hands in `curls` (left, right). It sways with `stride` about the grip.
 */
export const bowView = (
  q: Pose,
  me: PlayerState,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  target: Vec3,
  take: number,
  loosed: number,
  curls: number[],
  stride: Stride = { phase: 0, amp: 0, clock: 0 },
): BowView => {
  // Eased between ticks (eased.ts): drawn a whole tick at a time the string moved in steps.
  const charge = chargeOf(me);
  const draw = SEEN * pulled(charge);
  // The nock's progress (0 to 1) while the next arrow comes; 1 with one on the string.
  const t = me.reload ? 1 - reloadOf(me) / NOCK_TICKS : 1;
  // Up as he draws, a little past its place and back (settle()); after a loose it comes down at once.
  // After a loose it holds its aim a moment, the kick played out, then comes down.
  const k = charge ? settle(span(charge, 0, VIEW.rise)) : ease(1 - span(loosed, 0.12, 0.4));
  const aim = unit(sub(target, VIEW.anchor));
  // The loose: the bow drops a little toward the middle and comes back.
  const drop = ease(span(loosed, 0, 0.06)) * (1 - ease(span(loosed, 0.25, 0.55)));
  // Down to the lower right while the hand fetches the arrow, back to the middle as it nocks it.
  const dn = me.reload ? ease(span(loosed, 0.12, 0.35)) * (1 - ease(span(t, 0.5, 0.92))) : 0;
  const [low, lowFwd, lowUp] = [
    mix(VIEW.low, VIEW.down, dn),
    mix(VIEW.lowFwd, VIEW.downFwd, dn),
    mix(VIEW.lowUp, VIEW.downUp, dn),
  ];
  const [bx, u0, f0] = frameOf(mix(lowFwd, aim, k), mix(lowUp, VIEW.cant, k));
  // Raised, the grip sits the nock's height below the arrow, so that the drawn nock is on the anchor.
  const raised = at(at(VIEW.anchor, aim, VIEW.reach), u0, -YUMI.nock * VIEW.size);
  const grip = at(mix(low, raised, k), VIEW.drop, drop);
  // The stride's sway: a camera-space point turned about the grip and moved; a direction turned.
  // Held drawn, the arms waver with the effort (strain()), the more the further it is drawn.
  const { off, spin } = swayOf(stride, k, (k * draw) / SEEN);
  const P = (v: Vec3) => add(add(grip, spin(sub(v, grip))), off);
  const W = (v: Vec3) => add(eye, turn(P(v)));
  const T = (v: Vec3) => turn(spin(v));
  // The loose: the upper limb tips forward about the grip, swings back past upright and settles.
  const a = VIEW.tip * ease(span(loosed, 0, 0.035)) * kick(loosed);
  const bu = add(at([0, 0, 0], u0, Math.cos(a)), at([0, 0, 0], f0, Math.sin(a)));
  const bf = sub(at([0, 0, 0], f0, Math.cos(a)), at([0, 0, 0], u0, Math.sin(a)));
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()), the bow enlarged.
  const back = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
  const nock = add(at(grip, bf, -back * VIEW.size), at([0, 0, 0], bu, YUMI.nock * VIEW.size));
  // The right hand: on the string; thrown back off the anchor by the loose; over the shoulder for
  // the next arrow at the hip, then up into view with it from below, and it lays it on the string.
  const thrown = ease(span(loosed, 0, 0.04)) * (1 - ease(span(loosed, 0.25, 0.5)));
  const fetch = ease(span(t, 0.04, 0.3));
  const bring = ease(span(t, 0.32, 0.6));
  const lay = settle(span(t, 0.6, 0.92));
  // Just after the loose the hand starts from the anchor, where the full draw had it, not the string.
  const from = loosed < 0.6 ? VIEW.anchor : nock;
  const pinch = mix(
    mix(mix(mix(from, add(VIEW.anchor, VIEW.fly), thrown), VIEW.quiver, fetch), VIEW.bring, bring),
    nock,
    lay,
  );
  // On the string (nocked, or as it lays the next arrow there), the hook (DRAW), the hand's middle a
  // finger under the nock; off it, the pinch that carries the arrow.
  const on = me.mag ? 1 : Math.min(1, lay);
  const hand = at(pinch, bu, -DRAW.below * on);
  // The arrow: on the string once nocked, laid from the nock past the limb on its right (rested());
  // in the hand from the quiver until then.
  const carried = me.reload && t > 0.3;
  const [rx, , rz] = rested(back);
  const laid = add(at([0, 0, 0], bx, rx), at([0, 0, 0], bf, -rz));
  const arrow =
    me.mag || carried
      ? {
          at: W(pinch),
          axes: frameOf(mix(VIEW.bringFwd, laid, me.mag ? 1 : lay), bu).map(T) as Hold['axes'],
        }
      : null;
  // The right hand leaves the bow with no arrow left to nock.
  const right = take * Math.max(+!!me.mag, +!!me.reload, 1 - span(loosed, 0.3, 0.5));
  const held = { ...q, rot: q.rot.slice() };
  const up = T(bu);
  // At arm's length the shoulder comes forward after the hand (wield()'s `far`). The fist leans
  // along the grip as the arm does from the shoulder: the wrist straight in line with the forearm.
  const fistAt = W(
    add(
      add(at(grip, bx, VIEW.fist[0]), at([0, 0, 0], bu, VIEW.fist[1])),
      at([0, 0, 0], bf, VIEW.fist[2]),
    ),
  );
  const bowArm = dot(unit(sub(fistAt, solve(held).pos[J.ARM_L])), up);
  wield(
    held,
    solve(held),
    J.ARM_L,
    fistAt,
    up,
    T([-0.5, -1, -0.1 - 0.3 * k]),
    undefined,
    undefined,
    [bowArm, Math.sqrt(1 - bowArm * bowArm)],
    false,
    true,
    0,
    // Raised, the bow arm locks nearly straight toward the mark (the user, 2026-12-06).
    0.985 + 0.012 * k,
  );
  // The right elbow on its way down and back as the hand comes to the jaw (VIEW.elbow); the forearm runs from it to the hand, the fingers on its line. Along the arrow the forearm ran back into the head as the draw brought the hand
  // in (the user, 2026-12-02: the arm twisted).
  const near = Math.min(1, Math.max(0, (VIEW.low[2] - hand[2]) / (VIEW.low[2] - VIEW.anchor[2])));
  const [e0, e1, e2] = VIEW.elbow;
  const elbow = near < 0.7 ? mix(e0, e1, ease(near / 0.7)) : mix(e1, e2, ease((near - 0.7) / 0.3));
  const fore = unit(sub(W(hand), W(elbow)));
  const lean = dot(fore, up);
  wield(
    held,
    solve(held),
    J.ARM_R,
    W(hand),
    up,
    T([0.8, -0.5 + 0.2 * k, -0.6]),
    fore,
    DRAW.at,
    // The fingers' lean along the string (wield()'s [S, C]): on the forearm's line exactly.
    [lean, Math.sqrt(1 - lean * lean)],
  );
  for (const [arm, w] of [
    [J.ARM_L, take],
    [J.ARM_R, right],
  ]) {
    for (const j of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(q.rot[j], held.rot[j], w);
    }
  }
  // The left fist round the grip, the right fingers hooked on the string (DRAW).
  curls[0] += (0.95 - curls[0]) * take;
  // Reaching up for the string the fingers open round the arrow they carry (DRAW.open).
  curls[1] +=
    ((me.mag ? 0.6 : DRAW.open) + (DRAW.curl - (me.mag ? 0.6 : DRAW.open)) * on - curls[1]) * right;
  // Taken out or put away (`take` short of 1), the yumi rides in the left hand where the arm has
  // got to (the user, 2026-12-02: it stood still in the air as the hands came to it): the hand's
  // move from its grip, and its turn, carried onto the bow and the arrow.
  let [place, swing] = [(v: Vec3) => v, (v: Vec3) => v];
  if (take < 1) {
    const [now, to] = [solve(q), solve(held)];
    const d = mul(now.rot[J.HAND_L], inv(to.rot[J.HAND_L]));
    swing = v => rotate(d, v);
    place = v => add(now.pos[J.HAND_L], rotate(d, sub(v, to.pos[J.HAND_L])));
  }
  const axes = (a: Vec3[]) => a.map(swing) as Hold['axes'];
  return {
    at: place(W(grip)),
    axes: axes([T(bx), up, T(bf)]),
    arrow: arrow && { at: place(arrow.at), axes: axes(arrow.axes), size: SHAFT, width: VIEW.thin },
    // The shot's start: the camera's own, the hands on the bow by the time it leaves.
    tip: P(at(nock, laid, ARROW_LONG * SHAFT)),
    sight: SIGHT,
    draw,
    size: VIEW.size,
    hook: DRAW.hook * on * right,
    tuck: on * right,
  };
};
