// The ninja's yumi in his own first-person view (the user, 2026-12-01; held as The Finals' recurve
// bow, the user, 2026-12-06): in the left hand at the bottom of the view (2026-12-14), its upper limb canted far to the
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
import { rotate as rotateBy, wield } from '../body/wield';
import { ease, span } from '../gun/reload';
import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { inv } from '../body/constants';
import { JOINT as J, mul, slerp, solve, turn as rotate } from '../rig';
import type { Pose } from '../rig';
import { bowed, drawn, frameOf, gather, lifted, settle, turned } from './pose';
import { AIM_BEND, ARCHER } from './data/pose';
import { chargeOf, reloadOf } from './eased';
import type { Hold } from './pose';
import { BRACE, NOCK_BEND, YUMI, ARROW_LONG } from './data/bow';
import {
  BEATS,
  BOW_ELBOW,
  BOW_LEAN,
  DRAW_POLE,
  FIST_CURL,
  HEAD_PAST,
  HOOK_DRAW,
  KNEE,
  LOCK,
  NOCKED_CURL,
  NOCK_OFF,
  DRAW_HAND,
  REST_HAND,
  STRAIN,
  SWAY,
  VIEW,
  WALK_STILL,
  ALONG,
  STRAINS_SHARES,
  STRAINS_PHASES,
  STRAINS_ACROSS,
  STRAINS_DOWN,
  STRAINS_ROLL,
  STRAINS_NOD,
  KICK_END,
  KICK_DECAY,
  KICK_RATE,
} from './data/view';
import { kit } from '../classes/kit';

/** The yumi in view: its hold in the world, and its arrow's head in the camera's space. */
export interface BowView extends Hold {
  tip: Vec3;
  /** How far the right fingers' last joints hook round the string (hands()' `hook`, radians). */
  hook: number;
  /** How far the right little finger curls in and the thumb tucks down (hands()' `little`, `push`), 0 to 1. */
  tuck: number;
}

export const DRAW = { ...HOOK_DRAW, thumb: unit(HOOK_DRAW.thumb) };

/** The share of the bow's own draw seen in this view: what brings its nock from the grip to the anchor (bow.ts yumi()). */
export const SEEN =
  ((VIEW.reach + NOCK_OFF) / VIEW.size - YUMI.bend - BRACE) / (NOCK_BEND * YUMI.bend + YUMI.pull);

/**
 * The own arrow's length in this view, as a share of its own: at full draw its head sits a few
 * centimetres past the grip, as a real arrow does, not under the look (the bow's draw seen is short).
 */
export const SHAFT = (VIEW.reach + NOCK_OFF + HEAD_PAST) / ARROW_LONG;

/** Where the holder is in his stride: its phase (0 to 1 a stride), its size and the body's clock. */
export interface Stride {
  phase: number;
  amp: number;
  clock: number;
}

/**
 * The strain's offset and turn at `clock` (s) for `effort` 0 to 1: sines of unrelated rates, a
 * drift under 1 Hz and a tremor near 8 Hz, so that it never repeats in a way the eye catches.
 */
export const strain = (clock: number, effort: number) => {
  const [[s0, s1], [p1, p2]] = [STRAINS_SHARES, STRAINS_PHASES];
  const w = ([a, b, c]: number[]) =>
    effort *
    (s0 * Math.sin(clock * a) +
      s1 * Math.sin(clock * b + p1) +
      STRAIN.tremor * Math.sin(clock * c + p2));
  return {
    at: [STRAIN.across * w(STRAINS_ACROSS), -STRAIN.down * w(STRAINS_DOWN)] as [number, number],
    roll: STRAIN.roll * w(STRAINS_ROLL),
    nod: STRAIN.nod * w(STRAINS_NOD),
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
  const rest = idle(stride.clock, 1 - Math.min(1, stride.amp * WALK_STILL));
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
 * How far the string is drawn in the own view (0 to 1) after `charge` ticks: as the others see it
 * (drawn()), the anchor reached by full charge (the shot's power is the charge's).
 */
export const pulled = (charge: number) => drawn(charge);

/** The loose's kick from `loosed` seconds on: 1 at the loose, swinging past 0 and settling by 0.45 s. */
const kick = (loosed: number) =>
  loosed > KICK_END
    ? 0
    : Math.exp(-loosed / KICK_DECAY) * Math.cos(loosed * KICK_RATE) * (1 - loosed / KICK_END);

/** Whether `p` holds the yumi: the ninja's gun slot, not his shuriken (`sided`). */
export const bowIn = (p: PlayerState) =>
  !p.down &&
  !p.fists &&
  !p.wield &&
  !p.rifled &&
  !p.railed &&
  !p.rocketed &&
  !p.sided &&
  p.ammo >= 0;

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
 * The forearm's line to the hand at `hand` from the shoulder at `sh`: from the way `ways[0]` at `t`
 * 0 to the way `ways[1]` at 1, the elbow swung round the shoulder-to-hand axis (the arm's swivel)
 * the way that turns the forearm through its middle, under the hand, not over the shoulder. Blended
 * straight, the elbow's way crossed that axis and the arm flipped over: the forearm read turned
 * 150 degrees one frame and -110 the next.
 */
const swivel = (sh: Vec3, hand: Vec3, ways: Vec3[], t: number, dip: Vec3): Vec3 => {
  const n = unit(sub(hand, sh));
  const [a, b] = ways.map(w => {
    const d = sub(w, sh);
    return { along: dot(d, n), off: sub(d, n.map(v => v * dot(d, n)) as Vec3) };
  });
  const [ra, rb] = [Math.hypot(...a.off), Math.hypot(...b.off)];
  const [ua, ub] = [unit(a.off), unit(b.off)];
  const short = Math.atan2(dot(cross(ua, ub), n), dot(ua, ub));
  // Always the one way round (negative about the axis): the forearm turns from pronation at rest to
  // supination drawn; the way round the other side (the nearer one, by 140 to 177 degrees) turned
  // it on past 180.
  const angle = short > 0 ? short - 2 * Math.PI : short;
  const off = rotateBy(ua, n.map(v => v * angle * t) as Vec3).map(
    v => v * (ra + (rb - ra) * t),
  ) as Vec3;
  const way = add(add(sh, n.map(v => v * (a.along + (b.along - a.along) * t)) as Vec3), off);
  return unit(sub(hand, add(way, dip.map(v => v * 4 * t * (1 - t)) as Vec3)));
};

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
  const B = BEATS;
  const charge = chargeOf(me);
  const draw = SEEN * pulled(charge);
  // The nock's progress (0 to 1) while the next arrow comes; 1 with one on the string.
  const t = me.reload ? 1 - reloadOf(me) / NOCK_TICKS : 1;
  // Up as he draws, a little past its place and back (settle()); after a loose it comes down at once.
  // After a loose it holds its aim a moment, the kick played out, then comes down.
  // The raise gathers speed from rest (gather()): its speed jumping as the draw began read as a jerk.
  const r = span(charge, 0, VIEW.rise);
  const k = charge ? settle(r * r * (2 - r)) : ease(1 - span(loosed, B.lower[0], B.lower[1]));
  const aim = unit(sub(target, VIEW.anchor));
  // The loose: the bow drops a little toward the middle and comes back.
  const drop = ease(span(loosed, 0, B.drop[0])) * (1 - ease(span(loosed, B.drop[1], B.drop[2])));
  // Down to the lower right while the hand fetches the arrow, back to the middle as it nocks it.
  const dn = me.reload
    ? ease(span(loosed, B.down[0], B.down[1])) * (1 - ease(span(t, B.back[0], B.back[1])))
    : 0;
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
  const a = VIEW.tip * ease(span(loosed, 0, B.tip)) * kick(loosed);
  const bu = add(at([0, 0, 0], u0, Math.cos(a)), at([0, 0, 0], f0, Math.sin(a)));
  const bf = sub(at([0, 0, 0], f0, Math.cos(a)), at([0, 0, 0], u0, Math.sin(a)));
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()), the bow at VIEW.size.
  const back = YUMI.bend * (1 + NOCK_BEND * draw) + YUMI.pull * draw + BRACE;
  const nock = add(at(grip, bf, -back * VIEW.size), at([0, 0, 0], bu, YUMI.nock * VIEW.size));
  // The right hand: on the string; thrown back off the anchor by the loose; over the shoulder for
  // the next arrow at the hip, then up into view with it from below, and it lays it on the string.
  const thrown =
    ease(span(loosed, 0, B.thrown[0])) * (1 - ease(span(loosed, B.thrown[1], B.thrown[2])));
  const fetch = ease(span(t, B.fetch[0], B.fetch[1]));
  const bring = ease(span(t, B.bring[0], B.bring[1]));
  const lay = settle(gather(span(t, B.lay[0], B.lay[1])));
  // Just after the loose the hand starts from the anchor, where the full draw had it, not the string.
  const from = loosed < B.anchor ? VIEW.anchor : nock;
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
  const carried = me.reload && t > B.shows;
  const [rx, , rz] = kit.ninja.rested(back);
  const laid = add(at([0, 0, 0], bx, rx), at([0, 0, 0], bf, -rz));
  const arrow =
    me.mag || carried
      ? {
          at: W(pinch),
          axes: frameOf(mix(VIEW.bringFwd, laid, me.mag ? 1 : lay), bu).map(T) as Hold['axes'],
        }
      : null;
  // The right hand leaves the bow with no arrow left to nock.
  const right = take * Math.max(+!!me.mag, +!!me.reload, 1 - span(loosed, B.leave[0], B.leave[1]));
  const held = { ...q, rot: q.rot.slice() };
  // Raised, the body turns side-on under the eye as the others see it (pose.ts turned()), the hips
  // first, and the right collarbone lifts and draws back (lifted()): with the chest square to the
  // look the drawn elbow went straight back from the shoulder, past a man's reach behind him.
  const s0 = solve(held);
  // The turn comes late in the raise, the shoulder held right while the elbow swings under.
  turned(held, s0, ARCHER.turn * k * k);
  const pitch = Math.asin(Math.max(-1, Math.min(1, turn([0, 0, 1])[1])));
  bowed(held, s0, turn([1, 0, 0]), AIM_BEND * pitch * k);
  const sh = lifted(held, k);
  const up = T(bu);
  // At arm's length the shoulder comes forward after the hand (wield()'s `far`). The fist leans
  // along the grip as the arm does from the shoulder: the wrist straight in line with the forearm.
  const fistAt = W(
    add(
      add(at(grip, bx, VIEW.fist[0]), at([0, 0, 0], bu, VIEW.fist[1])),
      at([0, 0, 0], bf, VIEW.fist[2]),
    ),
  );
  // Raised, side-on, the arm reaches out to his left: the fist leans BOW_LEAN further along the grip.
  const bowArm = Math.sin(
    Math.asin(dot(unit(sub(fistAt, solve(held).pos[J.ARM_L])), up)) + BOW_LEAN * k,
  );
  wield(
    held,
    solve(held),
    J.ARM_L,
    fistAt,
    up,
    T([BOW_ELBOW[0], BOW_ELBOW[1], BOW_ELBOW[2] + BOW_ELBOW[3] * k]),
    undefined,
    undefined,
    [bowArm, Math.sqrt(1 - bowArm * bowArm)],
    false,
    true,
    0,
    // Raised, the bow arm locks nearly straight toward the mark (the user, 2026-12-06).
    LOCK[0] + LOCK[1] * k,
  );
  // The right elbow on its way down and back as the hand comes to the jaw (VIEW.elbow); the forearm runs from it to the hand, the fingers on its line. Along the arrow the forearm ran back into the head as the draw brought the hand
  // in (the user, 2026-12-02: the arm twisted).
  const near = Math.min(1, Math.max(0, (VIEW.low[2] - hand[2]) / (VIEW.low[2] - VIEW.anchor[2])));
  const [e0, e1, e2] = VIEW.elbow;
  const elbow =
    near < KNEE[0]
      ? mix(e0, e1, ease(near / KNEE[0]))
      : mix(e1, e2, ease((near - KNEE[0]) / KNEE[1]));
  // The hand along the arrow, its back edge-on to the eye, the fingers hooking the string in the
  // bow's plane (the user, 2026-12-09: it was turned to the screen): ALONG of the way from the
  // forearm's line to the arrow's, the wrist taking the rest.
  // At rest, low before him, the hand canted about the arrow past the bow's own cant and the elbow
  // up and in (REST_HAND): on the bow's cant alone the forearm read turned past a man's range.
  // Raised, as the others see it (pose.ts DRAW_ARM): the hand canted about the arrow as the string
  // comes back, the more as he aims down, and the forearm from the elbow's way, under the shoulder
  // on the undrawn string, out to his right and back at the anchor; along the arrow itself the
  // elbow went straight back from the shoulder.
  // The draw arm leaves its rest on the raise's own beat, not its eased start: held back by it, the
  // elbow swung across the chest the longer (the upper arm 85 degrees across).
  const rest = 1 - Math.min(1, Math.max(0, charge ? settle(r) : k));
  const below = Math.max(0, -pitch);
  const roll =
    REST_HAND.roll * rest -
    (DRAW_HAND.roll + DRAW_HAND.down * below + DRAW_HAND.loose * thrown) * k * near +
    DRAW_HAND.raise * 4 * rest * (1 - rest);
  // On the bow's frame before the loose's kick: let go, the hand does not tip with the bow.
  const g = rotateBy(T(u0), T(f0).map(v => v * roll) as Vec3);
  const fore = unit(mix(unit(sub(W(hand), W(elbow))), T(f0), ALONG));
  const lean = dot(fore, g);
  const drawWay = add(
    mix(DRAW_HAND.from, DRAW_HAND.out, near),
    DRAW_HAND.ahead.map(v => v * below) as Vec3,
  );
  const line = swivel(
    sh,
    W(hand),
    // Thrown back off the anchor by the loose, the elbow goes with the hand.
    [REST_HAND.elbow, drawWay].map((v, i) =>
      add(
        add(sh, turn(v.map(c => c * REST_HAND.upper) as Vec3)),
        turn(VIEW.fly.map(c => c * thrown * i) as Vec3),
      ),
    ),
    // Off the string fetching the next arrow, the elbow keeps some of its drawn way (DRAW_HAND.fetch).
    1 - rest * (1 - DRAW_HAND.fetch * (1 - on)),
    turn(DRAW_HAND.dip.map(c => c * REST_HAND.upper) as Vec3),
  );
  wield(
    held,
    solve(held),
    J.ARM_R,
    W(hand),
    g,
    T([DRAW_POLE[0], DRAW_POLE[1] + DRAW_POLE[2] * k, DRAW_POLE[3]]),
    fore,
    DRAW.at,
    // The fingers' lean along the string (wield()'s [S, C]): on the forearm's line exactly.
    [lean, Math.sqrt(1 - lean * lean)],
    false,
    false,
    0,
    undefined,
    line,
  );
  for (const j of [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.THIGH_L, J.THIGH_R]) {
    for (const i of j == J.THIGH_L || j == J.THIGH_R ? [j, j + 1, j + 2] : [j]) {
      q.rot[i] = slerp(q.rot[i], held.rot[i], take);
    }
  }
  for (const [arm, w] of [
    [J.ARM_L, take],
    [J.ARM_R, right],
  ]) {
    for (const j of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(q.rot[j], held.rot[j], w);
    }
  }
  // The left fist round the grip, the right fingers hooked on the string (DRAW).
  curls[0] += (FIST_CURL - curls[0]) * take;
  // Reaching up for the string the fingers open round the arrow they carry (DRAW.open).
  curls[1] +=
    ((me.mag ? NOCKED_CURL : DRAW.open) +
      (DRAW.curl - (me.mag ? NOCKED_CURL : DRAW.open)) * on -
      curls[1]) *
    right;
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
