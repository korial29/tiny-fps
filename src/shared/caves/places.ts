// The caves' places (WorldDef.caves, docs/CAVES.md): the parts of the way up, what lies on the dead, who waits
// where, the three scenes and the daylight. Beside map.data.ts, which cuts the rock round them; ways.test.ts and
// places.test.ts hold each to a floor, a wall or a ceiling of it.
//
// A lair's `at` is where the feet are: on a wall the body touches it, facing it (`yaw`), as it clings; on a
// ceiling `at` is the ceiling's own height, the body hanging under it.
import { leap } from '../routes/legs';
import type { WorldDef } from '../world';
import { HALLS } from './map.data';
import { GROUND, inClearing } from './outside.data';
import { bayOf, insideOf } from './ship';
import { PART } from './types';
import { NEST_WALL } from './wall';
import type { Ambush, Arena, CavesDef, Lair, Supply, Vec3 } from './types';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
const floor = (x: number, y: number, z: number, yaw: number): Lair => ({
  at: [x, y, z],
  yaw,
  on: 'floor',
});
const wall = (x: number, y: number, z: number, yaw: number): Lair => ({
  at: [x, y, z],
  yaw,
  on: 'wall',
});
const roof = (x: number, y: number, z: number, yaw: number): Lair => ({
  at: [x, y, z],
  yaw,
  on: 'ceiling',
});

/** The ship that comes for him (the user, 2026-12-29): in the clearing, its open ramp toward the way in, 28 m off. */
const [SHIP_X, SHIP_Z] = inClearing(6, -2);
const SHIP: CavesDef['ship'] = { at: [SHIP_X, GROUND, SHIP_Z], yaw: E };

/** One on the clearing's floor, metres east and south of its middle. */
const ground = (east: number, south: number, yaw: number): Lair => {
  const [x, z] = inClearing(east, south);
  return floor(x, GROUND, z, yaw);
};
/**
 * The Dictator's guards as he first has them before him, from the gorge's last bend on (the user, 2026-12-30: "they are not there when you arrive in
 * the plain, they appear all at once in the cinematic"): their chief at the centre of the plain, which he does not leave, then
 * his five men in a loose ring round him, all facing the way in. The first two of them attack first.
 */
const GUARDS: Lair[] = [
  ground(0, 0, 1.64),
  ground(-3.6, -3, 1.84),
  ground(-3.3, 3.4, 1.46),
  ground(0.5, -4.8, 1.8),
  ground(0.8, 4.7, 1.42),
  ground(3.7, 0.7, 1.6),
];
/**
 * The ground they fight on, the clearing's open middle (the user, 2026-12-30: "the fight must take place in the plain, the boss
 * stays there, at the centre"): from where he comes out of the gorge to the rocks at the back, short of the two clefts and the cliffs.
 */
const ARENA: Arena = { at: GUARDS[0].at, r: [20, 16] };
/**
 * What lies round its edge (the user, the same day: "put ammunition and health in this arena"), each in view of its centre, off
 * the rocks, the ship's place and the way to its ramp.
 */
const SUPPLIES: Supply[] = [
  { kind: 'ammo', at: ground(-14.5, -6, W).at },
  { kind: 'health', at: ground(-3, -11, W).at },
  { kind: 'ammo', at: ground(11, -9, W).at },
  { kind: 'ammo', at: ground(10.5, 8.5, W).at },
  { kind: 'health', at: ground(-5.8, 11.4, W).at },
  { kind: 'ammo', at: ground(-10.5, 6.5, W).at },
];

/**
 * A fight as its waves, an ambush each on the one zone: they come one after the other (data.ts AT_ONCE), and those he
 * has beaten stay so after a death. Each starts from the lair after the last one's.
 */
const waves = ({
  waves: counts,
  lairs,
  ...fight
}: Omit<Ambush, 'count'> & { waves: number[] }): Ambush[] => {
  let from = 0;
  return counts.map(count => {
    const k = from % lairs.length;
    from += count;
    return {
      ...fight,
      count,
      lairs: [...lairs.slice(k), ...lairs.slice(0, k)],
    };
  });
};

export const CAVES_PLACES: CavesDef = {
  parts: [
    // He wakes looking at the dead marine in the way out.
    { back: [-20.8, 0, 46.7, -1.433], goal: [-8.5, 0, 45] },
    {
      enter: { min: [3.6, 0, 48], max: [7, 5, 57] },
      back: [6.4, 0.5, 52.4, E],
      goal: [-18, 4, 21],
    },
    {
      enter: { min: [-29, 4, 1], max: [-20.6, 10, 4.6] },
      back: [-22.4, 4.75, 0.6, N],
      goal: [-17, 5.5, -37.6],
    },
    {
      // Out of the well (drowned.data.ts), whatever the height he leaps to.
      enter: { min: [2.6, 8, -51], max: [5.6, 20, -42] },
      back: [4.2, 9, -46.3, E],
      goal: [20.4, 14.5, -30],
    },
    {
      enter: { min: [8.4, 16, 0], max: [11, 21, 8] },
      back: [9.6, 17, 3.4, W],
      goal: [-14.4, 17, 3.8],
    },
    {
      // The nest's way out: behind the wall of eggs (wall.ts).
      enter: { min: [-19.4, 16, 1], max: [-17.2, 21, 8] },
      back: [-19.2, 17, 4.4, W],
      goal: bayOf(SHIP),
    },
  ],
  finds: [
    // The dead marine in the pit's way out: nobody gets by without his weapon.
    { kind: 'first', at: [-8.5, 0, 45], yaw: 0.5 },
    { kind: 'health', at: [-28.4, 0.5, 51.6], yaw: E },
    { kind: 'ammo', at: [12.4, 1, 50.6], yaw: 2.4 },
    { kind: 'ammo', at: [26.4, 1.75, 49.2], yaw: S },
    { kind: 'ammo', at: [6.4, 3.75, -0.8], yaw: 0.4 },
    // The second weapon, in the pinch past the chasm: he has just seen a man taken, and is yet to meet the first xenomorphs (the user,
    // 2026-12-28: "the assault rifle before meeting the xenos").
    { kind: 'second', at: [15, 3.25, 11], yaw: 0.3 },
    // His comrade's, on the ledge.
    { kind: 'ammo', at: [-19.6, 4, 24.4], yaw: -0.8 },
    { kind: 'health', at: [-20.4, 5, -9.4], yaw: W },
    { kind: 'health', at: [-22.4, 0, -31], yaw: 0.6 },
    { kind: 'ammo', at: [-14, 5.5, -36.4], yaw: 2 },
    { kind: 'health', at: [-12.8, 7.25, -50.6], yaw: N },
    { kind: 'ammo', at: [6.4, 9, -44], yaw: 1 },
    { kind: 'ammo', at: [12.4, 9, -39], yaw: 1.2 },
    // The lost squad's camp.
    { kind: 'health', at: [-9.6, 17, -2.4], yaw: 2.2 },
    { kind: 'ammo', at: [-3, 17, 9], yaw: 0.3 },
    { kind: 'health', at: [-27.8, 19, 34.4], yaw: -0.6 },
    { kind: 'ammo', at: [11.6, 20, 32.4], yaw: 1.4 },
    { kind: 'ammo', at: [19.2, 27, 30], yaw: S },
    { kind: 'health', at: [-11, 34.25, 31.4], yaw: 2.6 },
    // The third weapon (the user, 2026-12-31), by one of the Dictator's guards who lies at the edge of their arena, 3 m off his way
    // in: he goes by the body, and sees the weapon's light from anywhere in the plain once their chief is alone.
    { kind: 'third', at: ground(-15, -2, W).at, yaw: 2.3 },
  ],
  supplies: SUPPLIES,
  ambushes: [
    // PIT: two crawlers up the tunnel, the pistol just in hand.
    ...waves({
      part: PART.PIT,
      on: { min: [-6.6, 0, 43], max: [-3.4, 4, 49] },
      kind: 'crawler',
      waves: [4],
      every: 1.5,
      lairs: [floor(10, 1, 51.4, W), floor(12, 1, 52.6, W)],
    }),
    // TUNNELS: three more past a pinch; the first two xenomorphs, off a ceiling and a wall.
    ...waves({
      part: PART.TUNNELS,
      on: { min: [14.4, 1, 42], max: [18, 6, 50] },
      kind: 'crawler',
      waves: [4, 4],
      every: 1,
      lairs: [floor(24.4, 1.75, 36.6, N), floor(23, 2, 34, N)],
    }),
    // Round the chasm, out of the pinch: the second weapon has something to do.
    ...waves({
      part: PART.TUNNELS,
      on: { min: [1.4, 3.4, 1], max: [5.4, 9, 7] },
      kind: 'crawler',
      waves: [4, 3],
      every: 1,
      lairs: [floor(-14, 4, 12, E), floor(-9, 4, 10, E)],
    }),
    ...waves({
      part: PART.TUNNELS,
      on: { min: [-28.4, 4, 15.4], max: [-23.6, 9, 21] },
      kind: 'xeno',
      waves: [1, 1],
      every: 2,
      lairs: [wall(-22.6, 9.5, 0.9, N), roof(-29.75, 13, 6.25, S)],
    }),
    // RIVER: off both walls while he leaps from stone to stone, then over the far bank.
    ...waves({
      part: PART.RIVER,
      on: { min: [-29, -1, -20], max: [-5, 10, -14.6] },
      kind: 'xeno',
      waves: [2, 2],
      every: 1.5,
      lairs: [
        wall(-29.1, 13, -20.6, W),
        wall(-4.9, 13, -26.2, E),
        wall(-29.1, 13, -29.2, W),
        roof(-5.75, 16, -26.25, W),
      ],
    }),
    ...waves({
      part: PART.RIVER,
      on: { min: [-25, 4.6, -37], max: [-9, 11, -31.6] },
      kind: 'xeno',
      waves: [2, 1],
      every: 1.5,
      lairs: [floor(-24.6, 6.5, -51.6, S), wall(-5.4, 13, -32.6, E), wall(-29.1, 13, -29.2, W)],
    }),
    // CRYSTALS: those of the scene drop all round him; then three over the gallery.
    ...waves({
      part: PART.CRYSTALS,
      on: { min: [7.4, 8, -53], max: [13, 14, -36] },
      kind: 'xeno',
      waves: [2, 2, 2, 2],
      every: 1.5,
      lairs: [
        roof(23.25, 28, -49.75, W),
        roof(9.25, 28, -34.75, N),
        roof(16.25, 28, -51.75, W),
        roof(26.25, 28, -41.75, W),
      ],
    }),
    ...waves({
      part: PART.CRYSTALS,
      on: { min: [24.6, 11, -45], max: [31, 17, -38.6] },
      kind: 'xeno',
      waves: [2, 2],
      every: 1.5,
      lairs: [roof(23.25, 25, -28, N), wall(31.6, 23.5, -35.2, E), floor(12.4, 15.75, -15.4, E)],
    }),
    // Between the gallery and the nest.
    ...waves({
      part: PART.CRYSTALS,
      on: { min: [18, 14.6, -25.4], max: [24, 20, -21.6] },
      kind: 'crawler',
      waves: [4],
      every: 1,
      lairs: [floor(10, 16, -15, E), floor(9, 16, -14, E)],
    }),
    // NEST: the spiders out of their holes, then the squad they ride. They come until the wall of
    // eggs is down, and none is left then (the user, 2026-12-29).
    ...waves({
      part: PART.NEST,
      on: { min: [-2, 16, -10], max: [5.6, 22, 14] },
      kind: 'crawler',
      waves: [4, 3],
      every: 1.5,
      lairs: [floor(-9, 17, -13.2, E), floor(-3.6, 17, 17, E)],
    }),
    ...waves({
      part: PART.NEST,
      on: { min: [-16, 16, -10], max: [-6, 22, 14] },
      kind: 'zombie',
      waves: [2, 2],
      every: 1.5,
      lairs: [floor(-14.2, 17, -12.6, W), floor(-15.2, 17, -12, W)],
    }),
    // ASCENT: the great shaft's floor, its ledge half way, then the last bend before the light. He may run.
    ...waves({
      part: PART.ASCENT,
      on: { min: [-31, 17, 13.6], max: [-25, 23, 18] },
      kind: 'crawler',
      waves: [4, 4],
      every: 1,
      lairs: [floor(-26, 19, 33, N), floor(-27, 19, 32.5, N)],
    }),
    ...waves({
      part: PART.ASCENT,
      on: { min: [0.6, 19, 26], max: [6, 25, 40] },
      kind: 'crawler',
      waves: [3],
      every: 1,
      lairs: [floor(25, 20, 37.4, N), floor(16.4, 20, 14.8, S)],
    }),
    ...waves({
      part: PART.ASCENT,
      on: { min: [6, 21.6, 36.4], max: [12, 28, 43] },
      kind: 'xeno',
      waves: [1],
      every: 2,
      lairs: [wall(23.6, 37.5, 25.2, E), roof(4.25, 42, 22.25, S)],
    }),
    ...waves({
      part: PART.ASCENT,
      on: { min: [13, 27, 18], max: [21.6, 33, 26] },
      kind: 'xeno',
      waves: [1, 1],
      every: 2,
      lairs: [roof(13.25, 40, 42.25, S), roof(17.25, 44, 46.25, S)],
    }),
    ...waves({
      part: PART.ASCENT,
      on: { min: [-8.4, 33, 22], max: [-3.4, 39, 28] },
      kind: 'xeno',
      waves: [2],
      every: 2,
      lairs: [roof(-13.75, 41.5, 32.25, N), floor(-9.6, 34.75, 42.6, N)],
    }),
    // The clearing: the Dictator's guards (the user, 2026-12-29), all six on their feet in it before he can see it: from the
    // gorge's last way south on, after a death too. They fight once their scene (`threat`) is over and he is on their ground.
    {
      part: PART.ASCENT,
      on: { min: [53, 32, 26], max: [118, 44, 78] },
      kind: 'guard',
      // Their chief and the two who attack first, then the three who stay round him till those are down (the user,
      // 2026-12-30: "he should send his troops, then be the boss to beat last").
      count: 6,
      every: 0,
      chief: true,
      first: 2,
      lairs: GUARDS,
      arena: ARENA,
    },
  ],
  scenes: [
    {
      kind: 'latched',
      part: PART.TUNNELS,
      on: { min: [5.6, 2.6, 21.6], max: [11.2, 9.5, 29.4] },
      // Where it has the marine, on the ledge's lip, and where he rises (data.ts TAKEN); then where he backs up from
      // (client/caves/cast/latched.data.ts).
      path: [
        [-16.5, 4.25, 23.1],
        [-17.45, 4, 20.7],
      ],
    },
    {
      kind: 'ceiling',
      part: PART.CRYSTALS,
      on: { min: [5.6, 8, -52], max: [7.6, 14, -40] },
      // The first of them: from the far end over the hall and out over his left (client/caves/cast/ceiling.data.ts).
      path: [
        [24.6, 21, -46],
        [17, 21.5, -47.9],
        [7.4, 19.5, -49.5],
      ],
      // Where the camera starts, under the roof they cross, and what it is on.
      camera: { at: [8.7, 17.1, -47.5], to: [14.1, 21, -45.5] },
    },
    {
      kind: 'threat',
      part: PART.ASCENT,
      // Out from under the bridge of rock, the whole width of the way in.
      // To the sky, for who swings or leaps out over it.
      on: { min: [69.5, 33, 40], max: [80, 46, 66] },
      seals: true,
      // All six where they stand: their chief first, before him.
      path: GUARDS.map(g => g.at),
      camera: { at: [71, GROUND + 1.6, 51], to: GUARDS[0].at },
      // In the clearing, before the rock that shut the gorge, the six standing 19 m off (the user, 2026-12-31).
      back: [66.6, GROUND, 53, E],
    },
    {
      // Their chief beaten (the user, 2026-12-31), wherever he then stands: no zone starts it (room/caves/escape.ts), and its
      // camera is placed from him and from the player (client/caves/cast/escape.ts). Here, the ground they fight on.
      kind: 'escape',
      part: PART.ASCENT,
      on: {
        min: [ARENA.at[0] - ARENA.r[0], GROUND, ARENA.at[2] - ARENA.r[1]],
        max: [ARENA.at[0] + ARENA.r[0], GROUND + 9, ARENA.at[2] + ARENA.r[1]],
      },
      path: [ARENA.at],
      camera: { at: [ARENA.at[0] - 3.5, GROUND + 1.5, ARENA.at[2]], to: ARENA.at },
    },
    {
      kind: 'leave',
      part: PART.ASCENT,
      on: insideOf(SHIP),
      // The ship, from its place to over the trees (client/caves/ship/flight.data.ts).
      path: [SHIP.at, [SHIP_X + 13, GROUND + 27, SHIP_Z + 26]],
      camera: {
        at: [SHIP_X - 13.5, GROUND + 1.5, SHIP_Z - 6.5],
        to: [SHIP_X, GROUND + 2, SHIP_Z],
      },
    },
  ],
  wall: NEST_WALL,
  ship: SHIP,
  // The gorge's first metres, out of the canyon: the pilot warns him that his place is known. The ship itself lands once the
  // Dictator's guards in the clearing are beaten, no longer as he arrives (the user, 2026-12-29).
  call: { min: [24, 33, 45], max: [36, 42, 57] },
  exit: insideOf(SHIP),
};

/** Metres from a stone's middle to where a leap leaves it: a run-up toward the next. */
const RUN = 1.6;
/** A leap from the middle of `a` to the middle of `b`. */
const hop = (a: Vec3, b: Vec3): NonNullable<WorldDef['jumps']>[number] => {
  const d = Math.sqrt((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2);
  const [x, z] = [0, 2].map(k => a[k] + ((b[k] - a[k]) * RUN) / d);
  return { from: a, legs: [leap([x, z], [b[0], b[2]], b[1], { sprint: false })] };
};
/** The leaps over the stream, for the bots: each from a stone's middle to the next's. */
const STONES: Vec3[] = [
  [-16.6, HALLS.river.y + 5, -12.4],
  [-16, 5, -17],
  [-20.6, 5.25, -21],
  [-15, 5.5, -24.6],
  [-19.2, 5.5, -29.4],
  [-18, 5.5, -34.6],
];
export const JUMPS = STONES.slice(1).flatMap((b, i) => [hop(STONES[i], b), hop(b, STONES[i])]);
