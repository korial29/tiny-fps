// The briefings with a faction's own fighters (the user, 2026-12-25): `briefing-assault-krigare` is the
// scene `briefing-assault` with hunters for our soldiers. Such a picture keeps its scene's lights, its
// framing, its flags and its rivals (data.ts); only its own fighters' timings are here.
import type { Act } from './actors';
import { ACTING, CORNER, KEEP, MOTION } from './data';

/** A shot's poses (fighter_scene.py, FAR): leaving, near, far, striking; 1 is an empty sky. */
const WAY = [2, 0, 3, 4];

/** The pose at frame `n` of the last of the `shots` to have left. */
const flying = (n: number, shots: readonly number[]) =>
  WAY[n - (shots.filter(s => s <= n).at(-1) ?? n + 1)] ?? 1;

/**
 * The round of one who stands and shoots, and of his shot: his poses, each held so many frames; a
 * shot leaves as he comes to pose 1, thrown back by it. `from`: how far into the round the scene opens.
 */
export const volley = (
  [shooter, shot]: readonly [string, string],
  spans: readonly (readonly [pose: number, frames: number])[],
  from = 0,
): Act[] => {
  const all = spans.flatMap(([pose, frames]) => Array.from({ length: frames }, () => pose));
  const shots = all.flatMap((pose, n) => (pose == 1 && all[n - 1] != 1 ? [n] : []));
  const at = all.map((_, n) => (n + from) % all.length);
  const frames = all.map(() => 1);
  return [
    { who: shooter, play: { poses: at.map(n => all[n]), frames } },
    { who: shot, play: { poses: at.map(n => flying(n, shots)), frames } },
  ];
};

/**
 * A round of a runner who shoots, so many `frames` long, and of his shot. He runs `strides` whole
 * cycles of his four poses; `holds`: what his arms do from which frame on (his poses go four by
 * four: the first four with arm state 0, the next with 1...); `shots`: the frames his shots leave on,
 * each then crossing the sky in four poses. `from`: how far into the round the scene opens.
 */
export const round = (
  [runner, shot]: readonly [string, string],
  frames: number,
  strides: number,
  holds: readonly (readonly [from: number, state: number])[],
  shots: readonly number[],
  from = 0,
): Act[] => {
  const at = Array.from({ length: frames }, (_, n) => (n + from) % frames);
  const each = at.map(() => 1);
  return [
    {
      who: runner,
      play: {
        poses: at.map(n => {
          const state = holds.filter(([start]) => start <= n).at(-1)?.[1] ?? 0;
          return (Math.floor((n * strides * 4) / frames) % 4) + 4 * state;
        }),
        frames: each,
      },
    },
    {
      who: shot,
      play: {
        poses: at.map(n => flying(n, shots)),
        frames: each,
      },
    },
  ];
};

/** Each picture's own fighters, by the names of its cels; the runners from the back to the front. */
export const FIGHTERS: Readonly<Record<string, readonly Act[]>> = {
  // The same breath for the three (night.ts): their cels alone differ.
  'briefing-infiltration-krigare': [],
  'briefing-infiltration-hyoko': [],
  'briefing-assault-krigare': [
    // On watch, heavy: long holds, a spear, claws and a pistol that shift.
    {
      who: 'west',
      play: { poses: [0, 1, 0, 3, 0, 1, 2, 1], frames: [21, 17, 24, 11, 19, 7, 23, 13] },
    },
    {
      who: 'mid',
      play: { poses: [0, 1, 2, 1, 0, 3, 0, 1], frames: [12, 6, 15, 9, 26, 18, 14, 20] },
    },
    {
      who: 'east',
      play: { poses: [0, 3, 0, 1, 2, 1, 0, 1], frames: [17, 22, 13, 8, 19, 10, 28, 16] },
    },
    { who: 'rear', run: { rate: 5.1, from: 1.4 } },
    { who: 'lead', run: { rate: 4.7, from: 0 } },
    // The pistol: two bolts, one alone, then three, his arm thrown up for two frames once each has left.
    ...round(
      ['point', 'bolt'],
      101,
      12,
      [6, 13, 44, 71, 78, 84].flatMap(s => [[s + 1, 1] as const, [s + 3, 0] as const]),
      [6, 13, 44, 71, 78, 84],
      5,
    ),
  ],
  'briefing-assault-hyoko': [
    {
      who: 'west',
      play: { poses: [0, 3, 0, 1, 0, 1, 2, 1], frames: [18, 13, 27, 16, 11, 5, 20, 8] },
    },
    {
      who: 'mid',
      play: { poses: [0, 1, 0, 1, 2, 1, 0, 3], frames: [25, 12, 16, 7, 24, 9, 15, 19] },
    },
    {
      who: 'east',
      play: { poses: [0, 1, 2, 1, 0, 1, 0, 3], frames: [9, 6, 18, 12, 23, 14, 27, 11] },
    },
    { who: 'rear', run: { rate: 5.8, from: 1.4 } },
    { who: 'lead', run: { rate: 5.3, from: 0 } },
    // The bow: loosed, a hand to the quiver, the arrow on the string, drawn and held; two arrows, the
    // second aimed longer.
    ...round(
      ['point', 'arrow'],
      83,
      9,
      [
        [8, 1],
        [12, 2],
        [18, 3],
        [23, 0],
        [47, 1],
        [53, 2],
        [58, 3],
        [64, 0],
      ],
      [8, 47],
      7,
    ),
  ],
  // Behind the sandbags (the user, 2026-12-25): a pistol, a spear and a laser at the wrist.
  'briefing-defence-krigare': [
    // Shaken overhead, thrust at the wave twice, drawn back low before the next.
    {
      who: 'middle',
      play: {
        poses: [0, 1, 0, 1, 3, 2, 3, 0, 1, 3, 2, 0, 1],
        frames: [11, 4, 3, 5, 6, 3, 4, 15, 9, 5, 4, 8, 6],
      },
    },
    // One bolt, a long aim, then two; each throws the arm up.
    ...volley(
      ['left', 'bolt'],
      [
        [0, 13],
        [1, 2],
        [2, 3],
        [0, 17],
        [2, 11],
        [0, 6],
        [1, 2],
        [2, 5],
        [1, 2],
        [2, 4],
        [0, 14],
      ],
      28,
    ),
    // Salvos: five close balls, then three, the arm on its line between them.
    ...volley(
      ['right', 'laser'],
      [
        [0, 8],
        ...Array.from({ length: 5 }, () => [[1, 1] as const, [0, 2] as const]).flat(),
        [2, 26],
        [0, 7],
        ...Array.from({ length: 3 }, () => [[1, 1] as const, [0, 2] as const]).flat(),
        [2, 14],
      ],
      2,
    ),
  ],
  'briefing-defence-hyoko': [
    // On guard: a breath, the blade lowered at the wave, drawn back upright.
    {
      who: 'middle',
      play: {
        poses: [0, 1, 0, 2, 0, 1, 3, 0, 2, 3, 0, 1],
        frames: [17, 14, 9, 13, 5, 12, 21, 8, 6, 11, 19, 10],
      },
    },
    // The left one's round is two of the right one's, so they never loose together.
    ...volley(
      ['left', 'arrow'],
      [
        [0, 7],
        [4, 9],
        [1, 4],
        [2, 5],
        [3, 4],
        [0, 6],
        [4, 13],
        [0, 5],
        [1, 5],
        [2, 6],
        [3, 14],
      ],
      11,
    ),
    ...volley(
      ['right', 'shaft'],
      [
        [0, 12],
        [4, 8],
        [0, 3],
        [1, 5],
        [2, 5],
        [3, 6],
      ],
      1,
    ),
  ],
  // On the cliff they watch the fort (the user, 2026-12-25): breaths, a look along the wall, long holds.
  'briefing-frontier-krigare': [
    // Leaning on his spear: heavy, his weight on it at length.
    {
      who: 'scout',
      play: { poses: [0, 1, 0, 3, 0, 2, 0, 1, 3], frames: [19, 13, 9, 34, 6, 22, 16, 11, 25] },
    },
    // The pistol follows someone on the wall, then comes down a while.
    {
      who: 'second',
      play: { poses: [0, 2, 0, 1, 0, 3, 0, 2, 1], frames: [14, 10, 7, 23, 12, 27, 5, 13, 18] },
    },
  ],
  'briefing-frontier-hyoko': [
    // The bow comes up a little, then eases.
    {
      who: 'scout',
      play: { poses: [0, 1, 0, 2, 0, 3, 0, 1, 2], frames: [21, 12, 15, 24, 7, 18, 10, 14, 17] },
    },
    // Crouched: a thumb's length of the blade, and back.
    {
      who: 'second',
      play: { poses: [0, 1, 3, 0, 2, 0, 1, 0, 3], frames: [16, 13, 20, 8, 15, 23, 11, 5, 29] },
    },
  ],
  // On the wall over the rift. The right one's shots fly behind the left one: drawn before him. Their
  // rounds are as long, or one twice the other: they never shoot together.
  'briefing-raid-krigare': [
    ...volley(
      ['right', 'ball'],
      [
        [0, 9],
        [1, 2],
        [2, 4],
        [0, 12],
        [1, 2],
        [2, 3],
        [1, 2],
        [2, 5],
        [0, 16],
        [2, 8],
      ],
      4,
    ).reverse(),
    ...volley(
      ['left', 'bolt'],
      [
        [0, 15],
        [2, 6],
        [1, 2],
        [2, 3],
        [1, 2],
        [2, 3],
        [1, 2],
        [2, 9],
        [0, 11],
        [1, 2],
        [2, 8],
      ],
      52,
    ),
  ],
  'briefing-raid-hyoko': [
    ...volley(
      ['right', 'shaft'],
      [
        [0, 6],
        [4, 10],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 5],
        [0, 3],
        [4, 6],
        [1, 4],
        [2, 5],
        [3, 8],
      ],
      13,
    ).reverse(),
    ...volley(
      ['left', 'arrow'],
      [
        [0, 10],
        [4, 7],
        [1, 4],
        [2, 5],
        [3, 5],
      ],
      30,
    ),
  ],
};

/** The scene a faction's picture was made from; any other picture is its own. */
export const sceneOf = (name: string) =>
  FIGHTERS[name] ? name.slice(0, name.lastIndexOf('-')) : name;

/** The moving lights of the picture `name`. */
export const motionOf = (name: string) => MOTION[sceneOf(name)];

/** The figures that move on the picture `name`: its scene's, a faction's own fighters in ours' place. */
export const actingOf = (name: string): readonly Act[] | undefined => {
  const own = FIGHTERS[name] ?? [];
  const scene = ACTING[sceneOf(name)];
  return scene && [...scene.filter(a => !own.some(o => o.who == a.who)), ...own];
};

/** The rows the picture `name` always shows, and whether it zooms from its corner. */
export const framingOf = (name: string) => ({
  keep: KEEP[sceneOf(name)],
  corner: CORNER.has(sceneOf(name)),
});
