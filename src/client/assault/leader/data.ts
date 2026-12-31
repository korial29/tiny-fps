// The leader at the bow of the round's first barge as numbers (docs/ASSAULT.md "The leader's words"; the user, 2026-12-31: "put
// the leader in front, speaking a sentence to encourage the troops"): where he stands, when he turns, who he is. His gestures
// are gestures.ts's. Places are in the barge's model frame (barge/data.ts): x to starboard, y up from the deck, z aft of the bow.
import { ROLE } from '../../../shared/kit';
import { BUILD } from '../../rig';
import type { Look } from '../../soldier/types';
import type { Leader } from '../../voice/leader/chief';

/** The factions whose leader is drawn. */
export const LEADERS: readonly Leader[] = ['terran', 'krigare', 'hyoko'];

/** The leader of a side: his class's body, the id his face and his hair are drawn from (no player has it), and the size he is drawn at. */
export const WHO: Readonly<Record<Leader, { id: number; build: number; look: Look }>> = {
  // A veteran, grey (HAIRS) and pale-eyed, without his helmet.
  terran: { id: -138, build: BUILD.MALE, look: { role: ROLE.MARINE, tone: 1, hair: 1 } },
  // Without his helmet, as the character screen shows him.
  krigare: { id: -151, build: BUILD.MALE, look: { role: ROLE.HUNTER, bare: true } },
  // Her voice is a woman's (scripts/leaders.py).
  hyoko: { id: -152, build: BUILD.FEMALE, look: { role: ROLE.NINJA, tone: 0, hair: 0 } },
};

/**
 * Where he stands, metres: `across` from the middle (his side's sign apart) and `back` of the bow, behind the raised ramp's
 * flange, out of the way from the slots (0.8 across) to the ramp; and the grab rail his hand is on (barge/data.ts GRAB).
 */
export const PLACE = { across: 1.48, back: 1.02, rail: { x: 1.722, y: 1.0, z: 1.0 } };
/**
 * His hand on the rail, low beside him: the elbow's way (out, up, behind him), how the grip lies across his palm facing the troops
 * and facing the ramp, radians, and how far he leans to it, degrees, and gives in his knees, metres.
 */
export const HOLD = { pole: [1, -0.2, 0.3], lies: [0.55, 0.24], leans: 0.5, sinks: 0.012 };
/** The side he stands on, by lane: away from the hill's middle, which the riders look at. 1 starboard. */
export const SIDES = [-1, 1, 1];

/** How far each foot is from his middle, metres: across his facing, and ahead of it; the toes turned out, degrees. */
export const STANCE = {
  rail: { out: 0.21, ahead: 0.05, toes: 14 },
  free: { out: 0.23, ahead: -0.04, toes: 22 },
};

/**
 * The way his hips face over the round, seconds and degrees: 180 is aft, at the troops; under it, inboard. He turns side on to the
 * ramp before it grounds, his back to the bulwark, his feet apart along the hull; then half back.
 */
export const FACING = { troops: 138, ramp: 74, after: 97 };
/** His steps: which foot, when it leaves and lands, seconds into the round, and the facing it lands for. */
export const STEPS: readonly (readonly [
  foot: 'rail' | 'free',
  from: number,
  to: number,
  yaw: number,
])[] = [
  ['free', 12.32, 12.68, FACING.ramp],
  ['rail', 12.74, 13.13, FACING.ramp],
  ['rail', 16.9, 17.28, FACING.after],
  ['free', 17.42, 17.75, FACING.after],
];
/** How high a step lifts the ankle, metres, and how far its toes come up, degrees. */
export const STEP = { up: 0.085, toes: 8 };

/** The barge grounds at this many seconds, and what its stop does to him. */
export const GROUNDS = 15;

/** How the trunk's joints come one after the other, seconds behind the hips. */
export const LAGS = { spine: 0.07, chest: 0.15, neck: 0.05, head: 0.11, hand: 0.06 };

/**
 * What he does of the swell: how much of the hull's lean each joint takes back, late, so that he stands over his feet; and how far his
 * weight goes over to the low side, metres a radian.
 */
export const RIDE = { hips: 0.55, spine: 0.5, chest: 0.45, lag: 0.22, shift: 1.1 };

/** A burst near the hull: how long until he is lowest and until he is up again, seconds, and how far down and away he goes. */
export const DUCK = { down: 0.16, up: 1.05, hips: 0.062, bow: 15, away: 9, chin: 17, shrug: 9 };
/** The slaps of the sea under the bow, which his knees take: jolting()'s (ready/life.ts). */
export const SLAPS = { every: 2.3, decay: 3.4, rate: 8.6 };

/** Metres he is drawn at each level of detail within, and at all. */
export const SEEN = { close: 7, near: 24, far: 90 };

/**
 * He shouts over the storm and the engine (the user, 2026-12-31): a breath before each phrase, seconds, that lifts his chest and his
 * shoulders, then the chest thrown forward, the chin up, spent toward the phrase's end. Degrees but `on`, metres ahead; `beat` is
 * his head's on each syllable he leans on. The chin gives little: he speaks to his troops, not to the sky (the user, 2026-12-31).
 * `by`: how much of it each temper shows.
 */
export const SHOUT = {
  ...{ breath: 0.46, spent: 0.4 },
  in: { chest: -7, spine: -3.5, shoulders: 7, chin: 2, on: -0.015 },
  out: { hips: 4, spine: 5, chest: 2.5, shoulders: 3, chin: 3, on: 0.045 },
  beat: { chin: 3, chest: 2.2 },
  by: { terran: 1, krigare: 1.3, hyoko: 0.65 },
};
/** His face: the jaw between the syllables and on them, in the breath, how far ahead of the sound, seconds, and between two blinks. */
export const FACE = { jaw: [0.38, 1], gasp: 0.42, ahead: 0.04, blinks: 3.7 };

/** The first tick he may speak at; and he has said it all by this one, before he turns to the ramp: someone aboard too late for it finds him silent. */
export const SPEAKS = { from: 90, by: 738 };
/** Seconds the storm and the engines take to go down as he starts to speak, and to come back as he ends or is cut. */
export const HUSH = { down: 0.2, up: 0.5 };
/** His mouth over the deck, metres. */
export const MOUTH = 1.62;
/** Seconds he takes to drop a gesture when he is cut short. */
export const DROPS = 0.6;
/** Seconds the Krigare's blades take out of the bracer. */
export const BLADES = { out: 0.16 };

/** The side of the hull he stands on, 1 starboard. */
export const sideOf = (lane: number): number => SIDES[lane] ?? 1;
