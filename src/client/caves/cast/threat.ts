// `threat` (docs/CAVES.md "Scenes"): the Dictator's guards stand in the clearing from the first, at rest; their chief strikes the
// ground, his men come on guard, and he tells the player it ends here. The room's own bodies play it, where it has them
// (guards/stage.ts); actors on the same places where there is no room.
import { GUARD } from '../../../shared/caves/data';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { CavesWire } from '../../../shared/caves/state';
import type { SceneDef } from '../../../shared/caves/types';
import { eyeHeight } from '../../../shared/physics';
import { KIND } from '../../../shared/survival/crawler/data';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { STAND } from '../../guards/data/carry';
import { COMES_ON, GROUNDED, LIGHTS, MEN, STAMP, THREAT } from '../../guards/data/threat';
import { trackOf } from '../../guards/keys';
import { setParts } from '../../guards/stage';
import type { Part } from '../../guards/stage';
import type { Vec3 } from '../../mesh';
import { CLOSE, NEAR } from '../../render/constants';
import { clamp } from '../../../shared/maths/clamp';
import type { Runner } from '../../soldier/types';
import { castKin, kindOf } from '../../survival/crawler/kin';
import { arms } from '../../weapons/kit';
import { GUARDS, HOST_LOOK, KIN, UP } from './host';
import { speaking } from './speech';
import {
  AT_END,
  BEHIND,
  BESIDE,
  CLOSE_UP,
  FACE,
  FACED,
  MIDDLE,
  ON_PLACE,
  SEES,
  STANDS,
} from './threat.data';
import { through } from './track';
import type { Act, View } from './types';

const LOOK: Choice = { ...HOST_LOOK, role: GUARD.role };
const RGB = [1, 1, 1];
/** Where the room has them (shared/caves/places.ts GUARDS), their chief first. */
export const PLACES = CAVES_PLACES.ambushes.at(-1)!.lairs;
const { at: CHIEF, yaw: CHIEF_YAW } = PLACES[0];

/** What each does, and how each stands before it, the room's order. */
const ACTS = [THREAT, ...COMES_ON].map(keys => trackOf(keys, STAND));
const RESTS = [GROUNDED, ...MEN.map(m => m.rest)].map(m => trackOf([[0, m]], STAND));
/** When the blade of each lights: the chief's as he strikes the ground. */
const LIT = [STAMP, ...MEN.map(m => m.from + 0.5 * m.lift)];
const SEEN = [SEES.chief, ...MEN.map(m => m.from - SEES.men)];

/** The way he looks from `me` to see the chief: a yaw. */
const toChief = ([x, , z]: Vec3): number => Math.atan2(x - CHIEF[0], z - CHIEF[2]);

/** `ahead` metres from (x, z) along `yaw`, `right` metres to its right. */
const off = ([x, , z]: Vec3, yaw: number, ahead: number, right: number): [number, number] => [
  x - ahead * Math.sin(yaw) + right * Math.cos(yaw),
  z - ahead * Math.cos(yaw) - right * Math.sin(yaw),
];

/** The camera at `t`, he being at `him`: its shots cut from one to the next. */
export const seenAt = (t: number, him: Vec3 = [...STANDS]): View => {
  const line = toChief(him);
  if (t >= CLOSE_UP && t < FACED) {
    const [right, up, ahead, turn, pitch, fov] = through(FACE, t);
    const [x, z] = off(CHIEF, CHIEF_YAW, ahead, right);
    return { at: [x, CHIEF[1] + up, z], yaw: CHIEF_YAW - Math.PI + turn, pitch, roll: 0, fov };
  }
  if (t < CLOSE_UP) {
    const [back, aside, up, theirs, pitch, fov] = through(BESIDE, t);
    // Out from the opening's rocks: he is at its near side.
    const side = him[2] < MIDDLE ? 1 : -1;
    const near = 1 - AT_END.nearer * Math.min(1, Math.abs(him[2] - MIDDLE) / AT_END.far);
    const [x, z] = off(him, line, -back * near, side * aside * near);
    const chief = toChief([x, 0, z]);
    // Yaws off the chief: the ring's two edges, and him.
    const offChief = ([px, , pz]: Vec3) => {
      const a = Math.atan2(x - px, z - pz) - chief;
      return Math.atan2(Math.sin(a), Math.cos(a));
    };
    const ring = PLACES.map(({ at }) => offChief(at));
    const [low, high] = [Math.min(...ring), Math.max(...ring)];
    const his = offChief(him);
    const both = (his + (his > high ? low : high)) / 2;
    const middle = both + (theirs * (low + high - 2 * both)) / 2;
    return { at: [x, him[1] + up, z], yaw: chief + middle, pitch, roll: 0, fov };
  }
  const [past, side, up, turn, pitch, fov] = through(BEHIND, t);
  const [x, z] = off(CHIEF, line, past, side);
  const back = Math.atan2(x - him[0], z - him[2]);
  return { at: [x, him[1] + up, z], yaw: back - turn, pitch, roll: 0, fov };
};

/** Which of the six the guard `p` is, by the place he stands on: -1 for none. */
const whichOf = (p: PlayerState): number =>
  kindOf(p.id) === KIND.GUARD && !p.down
    ? PLACES.findIndex(({ at }) => Math.hypot(p.x - at[0], p.z - at[2]) < ON_PLACE)
    : -1;

/** What the guard `i` plays at `t`, the player's eyes at `him`. */
const partAt = (i: number, t: number, him?: Vec3): Part => ({
  track: ACTS[i],
  at: t,
  // The chief into the camera while it has his face (the user, 2026-12-30: "he must look at us").
  watch:
    t < SEEN[i]
      ? undefined
      : i || t < CLOSE_UP - SEES.ahead || t >= FACED
        ? him
        : seenAt(Math.max(t, CLOSE_UP)).at,
  acted: i ? undefined : speaking(t),
  power: clamp(through(LIGHTS, t - LIT[i])[0]),
});

/** Has those of `men` who are the six play their parts at `t`. */
export const direct = (men: readonly PlayerState[], t: number, him?: Vec3): void =>
  setParts(
    new Map(
      men
        .map((p): [number, number] => [p.id, whichOf(p)])
        .filter(([, i]) => i >= 0)
        .map(([id, i]) => [id, partAt(i, t, him)]),
    ),
  );

/**
 * Has them at rest till the scene has played: the user, 2026-12-30: "they are not there when you arrive". From then on, or once one of
 * them has left his place, they are on guard as the fight has them.
 */
export const createRest = (scene: SceneDef | undefined) => {
  let over = false;
  let told = false;
  return (now: CavesWire | undefined, playing: boolean, others: readonly PlayerState[]): void => {
    if (now && now.part !== scene?.part) {
      over = false;
    }
    over ||= playing;
    if (playing) {
      told = true;
      return;
    }
    const guards =
      scene && now?.part === scene.part && !over
        ? others.filter(p => kindOf(p.id) === KIND.GUARD)
        : [];
    const all = guards.map((p): [number, number] => [p.id, whichOf(p)]);
    over ||= all.some(([, i]) => i < 0);
    if (guards.length && !over) {
      setParts(new Map(all.map(([id, i]) => [id, { track: RESTS[i], at: 0, power: 0 }])));
      told = true;
    } else if (told) {
      setParts();
      told = false;
    }
  };
};

/** The six where there is no room, each on his place, his halberd in both hands. */
export const standIns = (): PlayerState[] =>
  PLACES.map(({ at: [x, y, z], yaw }, i) => ({
    ...UP,
    ...{ id: GUARDS[i], x, y, z, yaw, blade: true, wield: true, halberd: true, shots: 0 },
  }));
const LOOKS = new Map(GUARDS.map(id => [id, LOOK]));

/** The stand-ins of `book` at `t`, `dt` seconds on, their eyes on `him`. */
export const threaten = (
  book: Map<number, Runner>,
  t: number,
  dt: number,
  world?: World,
  him?: Vec3,
): PlayerState[] => {
  const men = standIns();
  direct(men, t, him);
  arms.animate(book, men, dt, world, undefined, [], undefined, LOOKS);
  return men;
};

const eyesOf = (me: PlayerState): Vec3 => [me.x, me.y + eyeHeight(me), me.z];

export const createThreat = (world: World): Act => {
  const book = new Map<number, Runner>();
  let his: Vec3 | undefined;
  return {
    view: (t, me) => seenAt(t, me && [me.x, me.y, me.z]),
    // He stands where he was stopped, face to face with the chief.
    self(t, me) {
      his = eyesOf(me);
      return t < CLOSE_UP || t >= FACED
        ? { ...me, yaw: toChief([me.x, me.y, me.z]), pitch: 0 }
        : undefined;
    },
    direct: (t, others, me) => direct(others, t, me && eyesOf(me)),
    draw({ v, pieces, eye, t, dt, others }) {
      if (others) {
        return;
      }
      if (!book.size) {
        castKin(KIN);
      }
      for (const p of threaten(book, t, dt, world, his)) {
        const d = Math.hypot(...([p.x - eye[0], p.y - eye[1], p.z - eye[2]] as Vec3));
        arms.soldier(v, book.get(p.id)!, RGB, d < CLOSE ? 3 : +(d < NEAR), false, false, pieces);
      }
    },
  };
};
