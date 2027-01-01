// Kazehime's numbers (docs/KAZEHIME.md; the user, 2026-12-25: the goddess of the wind of the Hyoko, in two
// phases). The figures are the main session's proposals, and what they left open settled here, tuned by bot
// matches (docs/BOTS.md). Times in ticks (TICK_HZ a second), distances in metres, health in points.
import { ALTAR_AT, DECK, FLOOR, GUARDS_AT, SHRINES_AT } from '../../altar/data';
import { TICK_HZ } from '../../constants/core';
import type { Lair } from '../data';

const secs = (s: number): number => Math.round(s * TICK_HZ);

/** Her body for the hits (survival/crawler/body.ts): its radius and its height; a shrine's. Bodies meet both as a man's. */
export const KAZE_BOX = [0.55, 3] as const;
export const SHRINE_BOX = [0.6, 2.2] as const;

/** What a hit that kills any man outright (a full-drawn arrow, a harpoon) takes from her, as from the other bosses, and from a shrine. */
export const KAZE_BRUNT = 8;

/** The fight's start: she takes shape, untouchable. */
export const SUMMON = secs(2.5);
/** Between two attacks: in SUMMONING, in the eye. */
export const [PAUSE, PAUSE_EYE] = [secs(2.4), secs(2)];
/** On her knee, longer than the others': she fell from 5 m first. */
export const KNEEL_KAZE = secs(3);

/**
 * Her feet over the floor: over the altar, out of a blade's reach; in the eye; and `low`, where every blade and
 * claw reaches her: past her last shrines, and spent after a dive that met nobody.
 */
export const HEIGHT = { altar: 4, eye: 5, low: 0.4 } as const;
/** In the air: her top speed, m/s, and how fast she changes it, m/s². */
export const [FLY, FLY_ACCEL] = [5, 14];
/** Past her last shrines she turns round the altar, low: the circle's radius and the ticks a turn takes. */
export const [ROAM_R, ROAM] = [4, secs(16)];

/**
 * The shrines: raised ROUNDS times, `hp` each, once its priest is down. The last one broken, she lies FALLEN;
 * the priest stands `post` metres before his shrine, toward the altar.
 */
export const ROUNDS = 3;
export const SHRINE = { n: 3, hp: 24, post: 1.8 } as const;
export const FALLEN = secs(9);

/** Kinds of throw (Gale.kind). */
export const GALE = { FLAT: 0, EDGE: 1, FAN: 2, WHEEL: 3 } as const;

/**
 * Every blade leaves LEAVE metres from her axis and comes down from her hands to the floor over the first
 * DROP: who stands right under her is under them too. `half` its half width, `h` how high it stands.
 */
export const [LEAVE, DROP] = [1, 3];
/** How far over her feet her hands are. */
export const HANDS = 1.6;
/** A blade forgives that much of a body's radius: a graze is a miss. */
export const GRACE = 0.12;
/** Half a blade's thickness along its way. */
export const THICK = 0.15;
/** The crescents: three, `gap` apart, each told `wind`; flat ones are jumped, upright ones side-stepped. */
export const CRESCENTS = {
  ...{ n: 3, gap: secs(0.7), wind: secs(0.7), v: 9, range: 34, hit: 2 },
  ...{ flat: { half: 1.6, h: 0.5 }, edge: { half: 0.3, h: 2.6 } },
} as const;
/** The feathers: five upright blades `apart` radians from one another, at one red then another, `gap` between the two. */
export const FEATHERS = {
  ...{ n: 5, apart: 0.24, gap: secs(1.1), volleys: 2 },
  ...{ wind: secs(0.7), v: 10, range: 22, hit: 1, half: 0.25, h: 1.9 },
} as const;
/** The wheel: a ring that runs out, too high to jump, with three doors `open` radians wide; under half the bar a second, `gap` later, its doors turned by `twist`. */
export const WHEEL = {
  ...{ doors: 3, open: 0.95, gap: secs(1.6), twist: 0.6 },
  ...{ wind: secs(1), v: 6, range: 14, hit: 2, h: 2.2 },
} as const;

/**
 * The gust: told `wind`, then `push` m/s one way for `ticks`, under a run (6 m/s): who runs against it gains
 * ground. A box within `lee` metres upwind of a body, as high as its chest, shelters it.
 */
export const GUST = { wind: secs(1), ticks: secs(1.5), push: 4.5, lee: 4 } as const;

/**
 * The eye: from `from` metres it closes at `close` m/s to `r`, then `low` under half her bar. It rests `still`
 * ticks, then glides at `glide` m/s to its next place, `near` to `far` off. Each `every` ticks outside it, `hit`;
 * who comes back has `spare` more to get in.
 */
export const EYE = {
  ...{ from: 30, close: 4, r: 9, low: 7 },
  ...{ still: secs(9), glide: 2, near: 5, far: 11, every: secs(1), hit: 1, spare: secs(5) },
} as const;

/**
 * The updrafts: two, `off` metres either side of the eye's middle, where she hangs, as it comes to rest. Told
 * `wind`, each blows `up` ticks: within `r` a body is lifted at up to `lift` m/s, `top` metres over the floor.
 * Within `glide` of one, till `fade` ticks after it dies, nobody falls faster than `fall` m/s.
 */
export const DRAFT = {
  ...{ n: 2, off: 3.2, r: 1.3, wind: secs(1), up: secs(7.5), fade: secs(2) },
  ...{ top: 5, lift: 8, glide: 6, fall: 2.5 },
} as const;
/** A hit in the eye from a red `over` metres up at least, off the floor: its damage and what it fills of her posture, over the plain. */
export const AIR = { over: 1.5, hurt: 2, posture: 3 } as const;

/**
 * The dive: its lane told `wind` while she draws back up to `back` metres; then across at `v` m/s, `past` metres
 * beyond her mark, down to the floor over the first `drop`. `hit` within `r` of her axis. A cover ends it. One that
 * met nobody leaves her low for SPENT.
 */
export const DIVE = {
  ...{ wind: secs(0.9), v: 14, hit: 3, r: 1.1, back: 6, past: 5, drop: 4, least: 7, most: 18 },
  ...{ stun: 30, push: 5 },
} as const;
export const SPENT = secs(2);

/** Her places by map key (Rules.map): Seraphfall's is its altar (altar/, maps.ts DENS). She hangs over it from the start, facing the gate red comes by. */
const SPOT: Lair['arena'] = [ALTAR_AT[0], DECK, ALTAR_AT[1], Math.PI / 2];
export const KAZE_LAIRS: Readonly<Record<string, Lair>> = {
  seraphfall: { throne: SPOT, arena: SPOT, bounds: FLOOR, shrines: SHRINES_AT, guards: GUARDS_AT },
};
