import { CROSSBOW_COOL } from '../../shared/crossbow/constants';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { Choice, PlayerState } from '../../shared/types';
import { rest, solve } from '../rig';
import { palette } from '../skin/head';
import { scratch } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import { LODS, warmDictator } from '../dictator/draw';
import { isDictator } from '../dictator/state';
import { gloves } from './hands';
import { rankSteps } from './hunter';
import { rankedOf } from '../armor/rank/pieces';
import { COVER } from '../armor/regions/types';
import { kit } from '../classes/kit';
import { skinning } from '../render/flesh';
import { shredded } from '../skin/severed';
import { createRunner } from './runner';
import type { Runner } from './types';
import { FRAMES, DT, SLICE } from './data/rehearse';
import { sliced } from '../shape/slices';
import { asked } from '../render/late/asked';

/** The steps of the curl (notch() in hands.ts) a woman's hands go limp through: from a fist to a dead hand's 0.3. */
const CURLS = Array.from({ length: 15 }, (_, i) => (20 - i) / 20);

const book = new Map<number, Runner>();
/** The frames drawn so far, then her hands: a page rehearses once. */
let n = 0;

/**
 * Her hands closed `curl`, in a marine's gloves: alone, as the rest of her is built only once one
 * comes (outfit()). Some 4 ms a frame of the first kill of one.
 */
const herHands = (curl: number, up: PlayerState) => {
  const r = createRunner(up, undefined, 1, { role: ROLE.MARINE });
  r.curls = [curl, curl];
  const s = solve(rest([0, 0, 0], 0, 1));
  const colors = palette([1, 1, 1], undefined, undefined, true);
  scratch(v => gloves(v, r, s, colors, 3, true, LIMB.HEAD, true));
};

/**
 * A marine beheaded and drawn close up, for nobody: the first glory kill then finds his hands going
 * limp built and its code compiled, some 10 ms of its first frame and 4 to 7 of the next ones. A step
 * of the renderer's warm-up (render.ts warmSteps()), a slice at a time: true while there is more to do.
 */
export const rehearse = () => {
  const up: PlayerState = {
    ...STILL,
    ...{ id: -1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
  };
  const all = FRAMES + CURLS.length;
  for (const end = Math.min(n + SLICE, all); n < end; n++) {
    if (n >= FRAMES) {
      herHands(CURLS[n - FRAMES], up);
      continue;
    }
    const p = n ? { ...up, hp: 0, down: FRAMES, lost: LIMB.HEAD } : up;
    const looks = new Map([[p.id, { role: ROLE.MARINE }]]);
    animate(book, [p], DT, undefined, undefined, [], undefined, looks);
    scratch(v => soldier(v, book.get(p.id)!, [1, 1, 1], 3, false, true, []));
  }
  return n < all;
};

/**
 * The runner `id`, of the build `build` and the look `look`, in `color`, drawn for nobody at each
 * level runners are drawn at (render/fill.ts: 0 far, 1 near, 3 close): a step a level, in slices. Some
 * pieces are a runner's own, kept by his face, build, look and colours (a ninja's hood, hoodOf();
 * his armour, armourOf(); his kote, pads and collar): the first ninja seen near built his in a
 * frame of the match, 16 ms on Seraphfall's monkey run (seed 1, 2026-12-18). Every class is
 * fitted so (the user, 2026-12-18): no piece of anyone in the roster is built in a match frame.
 */
export const fitting = (
  id: number,
  build: number,
  look: Choice,
  color: number[],
  helmets: boolean,
  armor: boolean,
): (() => boolean | void)[] => {
  const book = new Map<number, Runner>();
  const up: PlayerState = {
    ...STILL,
    ...{ id, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
  };
  animate(book, [up], DT, undefined, undefined, [], new Map([[id, build]]), new Map([[id, look]]));
  const r = book.get(id)!;
  const draw = (lod: number) => void scratch(v => soldier(v, r, color, lod, helmets, armor, []));
  /** Draws him, what he misses built a piece at a time first: his level close up took up to 50 ms at once. */
  const fit = (dressed: () => void) =>
    sliced(function* () {
      for (const build of asked(dressed)) {
        yield;
        yield* build();
      }
      yield;
      dressed();
    });
  return [
    ...(look.role === ROLE.HUNTER ? rankSteps(look) : []),
    ...[0, 1, 3].map(lod => fit(() => draw(lod))),
    // The Dictator's robes and throne (dictator/draw.ts), a level a step: 33 ms all at once.
    ...(isDictator(id) ? LODS.map(lod => () => warmDictator(lod)) : []),
    // A ninja's hands are pieces a step of their curl (soldier/hands.ts ninjaHands()), near and
    // close, a thumb up a handguard (cup) or not: the steps his grips ease through (NINJA_GRIPS),
    // a step each.
    ...(look.role === ROLE.NINJA ? NINJA_GRIPS : []).flatMap(([lod, cup, steps]) =>
      steps.map(c =>
        fit(() => {
          const [p, curls] = [r.p, r.curls];
          [r.p, r.curls] = [{ ...p, rifled: cup }, [c, c]];
          draw(lod);
          [r.p, r.curls] = [p, curls];
        }),
      ),
    ),
    // His crossbow, its string back and at rest (ninja/crossbow/held.ts), as the others see it.
    ...(look.role === ROLE.NINJA ? [0, 1] : []).flatMap(lod =>
      [CROSSBOW_COOL, 0].map(cool =>
        fit(() => {
          const p = r.p;
          r.p = { ...p, rocketed: true, crossbow: true, rockets: 1, cool };
          draw(lod);
          r.p = p;
        }),
      ),
    ),
  ];
};

/** What a man or a woman is cut out of in `look`, as soldier() dresses them: a ninja's clothes, the uniform of a marine with no plates, else the suit. */
const clothing = (look: Choice | undefined, helmets: boolean, armor: boolean) => {
  if (look?.role === ROLE.NINJA) {
    return 'garb';
  }
  const cover = rankedOf(look?.rank)?.cover ?? COVER.ALL;
  return helmets || (armor && cover & ~COVER.HEAD) ? 'suit' : 'uniform';
};

/** The bodies tornSteps() has built, by clothes and build. */
const torn = new Set<string>();

/**
 * What a Hunter's kill leaves of a player in `build` and `look` (PlayerState.shred), for the shader
 * at each level runners are drawn at: in a room with a Hunter alone. Built when first seen, the own
 * marine's in his uniform took 10 ms near then 25 ms close, as the killer's camera came to him (the
 * Krigare's fort, 2026-12-28). The xeno's are in the renderer's warm-up (husk()).
 */
export const tornSteps = (
  build: number,
  look: Choice | undefined,
  helmets: boolean,
  armor: boolean,
): (() => boolean | void)[] => {
  if (look?.role === ROLE.HUNTER || look?.role === ROLE.XENO) {
    return [];
  }
  const worn = clothing(look, helmets, armor);
  const key = `${worn} ${build}`;
  if (torn.has(key)) {
    return [];
  }
  const { trunk } = {
    garb: kit.ninja.garb.slices,
    uniform: kit.fatigues.slices,
    suit: { trunk: shredded },
  }[worn];
  return [
    ...[0, 1, 3].map(lod =>
      sliced(function* () {
        const s = yield* trunk(lod, build);
        yield;
        yield* skinning(s);
      }),
    ),
    () => void torn.add(key),
  ];
};

/** The curl's steps (notch() in hands.ts): 0 to 1 by twentieths. */
const CURL_STEPS = Array.from({ length: 21 }, (_, i) => i / 20);
/**
 * The ninja's hands fitted: their level (near, close), cup and curl's steps. Near, every step of
 * both cups: his goals (grasp.ts, animate.ts) span 0 (a wall jump's push) to 1 (a fist), and 2 MB
 * on Landfall. Close, a hand is some 350 KB: all of them were 29 of the store's 92 MB there
 * (2026-12-18), so only the band an armed runner holds his grips in (0.75 to 0.9 at a run), the
 * steps two monkey matches drew close (Landfall, Seraphfall); the others are built when first seen.
 */
const NINJA_GRIPS: [number, boolean, number[]][] = [
  [1, false, CURL_STEPS],
  [1, true, CURL_STEPS],
  [3, false, CURL_STEPS.filter(c => c >= 0.7 && c <= 0.95)],
];
