// The landing barges as the bodies meet them (docs/ASSAULT.md "The barges"; the user, 2026-12-22:
// "you cannot move in the barge, and you fall through its floor when it opens"). The same on the
// host and the predicting client, from the round's clock and each lane's times (lanes.ts, on the wire).
//
// While it runs in, a rider steps in the barge's own frame: that of the barge where it grounds, at
// rest, with nothing round him but its boxes (worldsOf()). His place in the world is that one plus
// how far the barge still is (bargeOff()), taken off and put back at each step, exactly (grid()). So
// his walk on the deck depends on his inputs alone, not on the tick the host applies them at. Who
// rides is told from where he is: inside the hull's outline, over its deck.
//
// Aground, its deck, bulwarks and stern and its lowered ramp are brushes of the world every body
// steps in (shoreWorld()), until it backs off, a moment after its last rider has got off; whoever is
// on it then, or still after STAY seconds, is set down on the sand (carry()).
import { PLAYER_R, TICK_HZ } from '../constants/core';
import type { Kit } from '../kit';
import { move } from '../physics/move';
import { floorAt } from '../physics/collision';
import { crowd } from '../physics/crowd';
import { ground } from '../relief';
import { MODE, SIDE } from '../types';
import type { Input, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, World } from '../world';
import { RUN_TICKS, bargeOff, bargeSpeed, grid } from '.';
import { LAND_OUT, STAY } from './data';
import { DECK, RAMP_AT, STERN } from './hull';
import { runOf } from './lanes';
import type { LaneState } from './lanes';
import type { AssaultDef, BargeLane } from './types';

const STAY_TICKS = STAY * TICK_HZ;

/** How high over the deck a body in the air is still aboard: over any jump off it. */
const OVER = 6;
/** How far under it its feet still are: none but a rounding. */
const UNDER = 0.05;
/** The lowered ramp's boxes: steps of 5 cm. */
const STEPS = 12;
/** Metres of bulwark a box, its top following the sheer. */
const LENGTH = 1.12;

/** The modes that hold on to a wall or an edge. */
const HOLDS = new Set<number>([MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.WALLRUN]);

type Spot = Pick<PlayerState, 'x' | 'y' | 'z'>;

/** The unit of the lane's heading on x and z. A lane runs along x or along z, and level: its boxes are the world's. */
const headingOf = ({ from, to }: BargeLane): [number, number] => [
  Math.sign(to[0] - from[0]),
  Math.sign(to[2] - from[2]),
];

/** Where (x, z), in the frame of the barge grounded, lies on it: metres to its right and aft of its bow. */
export const onHull = (lane: BargeLane, x: number, z: number): [across: number, back: number] => {
  const [hx, hz] = headingOf(lane);
  const [dx, dz] = [x - lane.to[0], z - lane.to[2]];
  return [dz * hx - dx * hz, -(dx * hx + dz * hz)];
};

/** Whether the feet (x, y, z), in that frame, are over the hull, its outline a body's radius out. */
const inHull = (lane: BargeLane, x: number, y: number, z: number): boolean => {
  if (y < lane.to[1] - UNDER || y > lane.to[1] + OVER) {
    return false;
  }
  const [across, back] = onHull(lane, x, z);
  return (
    Math.abs(across) <= DECK.half + PLAYER_R && back >= -PLAYER_R && back <= DECK.stern + PLAYER_R
  );
};

/** How far ahead of the bow the lowered ramp's foot is, and how far under the deck. */
const REACH = RAMP_AT.long * Math.cos(RAMP_AT.down) - RAMP_AT.back;
const FOOT = RAMP_AT.long * Math.sin(RAMP_AT.down) + UNDER;

/** Whether the feet (x, y, z) are over the lowered ramp of the barge aground on `lane`. */
const onRamp = (lane: BargeLane, x: number, y: number, z: number): boolean => {
  const [across, back] = onHull(lane, x, z);
  const over = y - lane.to[1];
  return (
    Math.abs(across) <= RAMP_AT.half && back < 0 && back >= -REACH && over >= -FOOT && over <= OVER
  );
};

/** A barge under someone: its lane, the lane's index and the ticks since it set out. */
export interface Berth {
  k: number;
  lane: BargeLane;
  ticks: number;
}

/** The barge that carries `p` at the round's tick `t`: up, over the hull of one running in. */
export const aboardAt = (
  def: AssaultDef,
  lanes: readonly LaneState[],
  p: Spot & Pick<PlayerState, 'down'>,
  t: number,
): Berth | undefined => {
  if (p.down || t < 0) {
    return undefined;
  }
  for (let k = 0; k < def.barges.length; k++) {
    const lane = def.barges[k];
    const ticks = runOf(lanes[k], t);
    if (ticks !== undefined && ticks < RUN_TICKS) {
      const [ox, oz] = bargeOff(lane, ticks);
      if (inHull(lane, p.x - ox, p.y, p.z - oz)) {
        return { k, lane, ticks };
      }
    }
  }
  return undefined;
};

/** The barge aground `p` is on, or on the ramp of, at the round's tick `t`; none once it has backed off. */
export const groundedAt = (
  def: AssaultDef,
  lanes: readonly LaneState[],
  p: Spot,
  t: number,
): Berth | undefined => {
  for (let k = 0; k < def.barges.length; k++) {
    const lane = def.barges[k];
    const ticks = runOf(lanes[k], t);
    if (
      ticks !== undefined &&
      ticks >= RUN_TICKS &&
      (inHull(lane, p.x, p.y, p.z) || onRamp(lane, p.x, p.y, p.z))
    ) {
      return { k, lane, ticks };
    }
  }
  return undefined;
};

/** `p` from the world, `ticks` into the run on `lane`, to the grounded barge's frame. In place. */
export const toDeck = <P extends Spot & Pick<PlayerState, 'vx' | 'vz'>>(
  p: P,
  lane: BargeLane,
  ticks: number,
): P => {
  const [ox, oz] = bargeOff(lane, ticks);
  const [vx, vz] = bargeSpeed(lane, ticks);
  [p.x, p.z, p.vx, p.vz] = [grid(p.x - ox), grid(p.z - oz), grid(p.vx - vx), grid(p.vz - vz)];
  return p;
};

/** `p` from that frame to the world `ticks` into the run, float32. In place. */
export const toSea = <P extends Spot & Pick<PlayerState, 'vx' | 'vz'>>(
  p: P,
  lane: BargeLane,
  ticks: number,
): P => {
  const [ox, oz] = bargeOff(lane, ticks);
  const [vx, vz] = bargeSpeed(lane, ticks);
  [p.x, p.z] = [Math.fround(grid(p.x) + ox), Math.fround(grid(p.z) + oz)];
  [p.vx, p.vz] = [Math.fround(grid(p.vx) + vx), Math.fround(grid(p.vz) + vz)];
  return p;
};

/** The modes on a floor. */
const STOOD = new Set<number>([MODE.GROUND, MODE.CROUCH, MODE.SLIDE]);

/** Sets `p` down on the sand of the map `w`, still, LAND_OUT past the ramp of `lane`'s barge, as far across as he was. */
const setDown = (p: PlayerState, w: World, lane: BargeLane): void => {
  const [across] = onHull(lane, p.x, p.z);
  const [hx, hz] = headingOf(lane);
  const out = REACH + LAND_OUT;
  const [x, z] = [lane.to[0] + hx * out - hz * across, lane.to[2] + hz * out + hx * across];
  const g = ground(w, x, z);
  const y = Number.isFinite(g) ? g : floorAt(w, x, z, lane.to[1] + 1);
  [p.x, p.y, p.z] = [Math.fround(x), Math.fround(y), Math.fround(z)];
  [p.vx, p.vy, p.vz] = [0, 0, 0];
  [p.mode, p.t, p.edge, p.wall] = [MODE.GROUND, 0, 0, SIDE.NONE];
};

/**
 * The host's tick from the round's tick `t` to the next, for `p`: aboard he goes on with the barge;
 * on one aground STAY seconds, or that backs off now under his feet, he is set down on the sand.
 */
export const carry = (w: World, lanes: readonly LaneState[], p: PlayerState, t: number): void => {
  const def = w.def.assault!;
  const on = aboardAt(def, lanes, p, t);
  if (on) {
    toSea(toDeck(p, on.lane, on.ticks), on.lane, on.ticks + 1);
    return;
  }
  const left = p.down ? undefined : groundedAt(def, lanes, p, t);
  if (!left) {
    return;
  }
  const { off } = lanes[left.k];
  const gone = off > 0 && t + 1 >= off && STOOD.has(p.mode) && inHull(left.lane, p.x, p.y, p.z);
  if (gone || left.ticks + 1 >= RUN_TICKS + STAY_TICKS) {
    setDown(p, w, left.lane);
  }
};

/** The rail's height over the deck `back` metres behind the bow (client/assault/barge/hull.ts railAt()). */
const railAt = (back: number): number => {
  const u = Math.max(0, Math.min(1, (back - DECK.bow) / DECK.sheerLen));
  return DECK.rail + DECK.sheer * (1 - u * u * (3 - 2 * u));
};

/** The boxes of the barge grounded on `lane`: its ramp raised, or lowered on the sand. */
const boxesOf = (lane: BargeLane, lowered: boolean): Brush[] => {
  const [hx, hz] = headingOf(lane);
  const [x, y, z] = lane.to;
  // No hold for the claws or the chain, and no vault: over the side is a jump, or a climb by the hands.
  const box = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number): Brush => {
    const at = (a: number, b: number) => [x - hz * a - hx * b, z + hx * a - hz * b];
    const [p, q] = [at(a0, b0), at(a1, b1)];
    return {
      min: [Math.min(p[0], q[0]), y + y0, Math.min(p[1], q[1])],
      max: [Math.max(p[0], q[0]), y + y1, Math.max(p[1], q[1])],
      top: 0,
      side: 0,
      slick: true,
      fixture: true,
    };
  };
  const { bow, stern, well, raised, half, keel } = DECK;
  const inner = DECK.inner[1];
  const n = Math.ceil((stern - bow) / LENGTH);
  const wide = (stern - bow) / n;
  const walls = Array.from({ length: n }, (_, k) => {
    const [b0, b1] = [bow + k * wide, bow + (k + 1) * wide];
    const top = railAt((b0 + b1) / 2);
    return [box(-half, -inner, b0, b1, -keel, top), box(inner, half, b0, b1, -keel, top)];
  }).flat();
  const { up, back, long, half: broad, down } = RAMP_AT;
  const run = (long * Math.cos(down)) / STEPS;
  const ramp = lowered
    ? Array.from({ length: STEPS }, (_, k) =>
        box(
          -broad,
          broad,
          back - (k + 1) * run,
          back - k * run,
          -keel,
          up - (k + 0.5) * run * Math.tan(down),
        ),
      )
    : [box(-half, half, -0.1, bow, -keel, up + long)];
  return [
    box(-half, half, back, well, -keel, 0),
    box(-half, half, well, stern, -keel, raised),
    ...walls,
    box(-half, half, stern - 0.12, stern, -keel, DECK.rail),
    ...STERN.map(([a, b, ha, hb, high]) =>
      box(a - ha, a + ha, b - hb, b + hb, raised, raised + high),
    ),
    ...ramp,
  ];
};

interface Worlds {
  deck: World;
  /** By which lanes have a barge aground, a bit each: made as first met. */
  shore: Map<number, World>;
}
const decks = new WeakMap<World, Worlds>();

/** The map's def with nothing in it but its brushes to come: no ground, no water, no kill floor. */
const bare = (w: World) => ({
  ...w.def,
  assault: undefined,
  relief: undefined,
  water: undefined,
  doors: undefined,
  floor: -1e6,
});

/** The worlds of a landing's map with its barges in: at sea their boxes alone, ashore the map's too. */
const worldsOf = (w: World, def: AssaultDef): Worlds => {
  let all = decks.get(w);
  if (!all) {
    const brushes = def.barges.flatMap(lane => boxesOf(lane, false));
    all = { deck: build({ ...bare(w), brushes }), shore: new Map() };
    decks.set(w, all);
  }
  return all;
};

/** The world a body on foot steps in at the round's tick `t`: the map, the barges in it while they lie aground. */
export const shoreWorld = (
  w: World,
  lanes: readonly LaneState[] | undefined,
  t: number | undefined,
): World => {
  const def = w.def.assault;
  if (!def || !lanes || t === undefined || t < 0) {
    return w;
  }
  let mask = 0;
  def.barges.forEach((_, k) => {
    mask |= (runOf(lanes[k], t) ?? 0) >= RUN_TICKS ? 1 << k : 0;
  });
  if (!mask) {
    return w;
  }
  const { shore } = worldsOf(w, def);
  let out = shore.get(mask);
  if (!out) {
    const aground = def.barges.filter((_, k) => mask & (1 << k));
    const brushes = [...w.def.brushes, ...aground.flatMap(lane => boxesOf(lane, true))];
    // The map's own but for its brushes: its relief, its doors and its rank as they are.
    out = {
      ...w,
      def: { ...w.def, brushes },
      grid: build({ ...bare(w), brushes }, w.cell).grid,
    };
    shore.set(mask, out);
  }
  return out;
};

/**
 * One input of `p`, aboard on the berth `on` (aboardAt()): his step on its deck (move(): he walks,
 * turns, crouches and jumps, between its sides), then back in the world with the barge's speed. No
 * weapon works there. `others` are the players as they stood `at` ticks into
 * the barge's run: he bumps into them as on any ground (physics/crowd.ts).
 */
export const sail = (
  p: PlayerState,
  i: Input,
  w: World,
  { lane, ticks }: Berth,
  others: readonly PlayerState[],
  at: number,
  kit: Kit,
): void => {
  const def = w.def.assault!;
  const [ox, oz] = bargeOff(lane, at);
  toDeck(p, lane, ticks);
  const bodies = crowd(
    others.map(o => ({ ...o, x: grid(o.x - ox), z: grid(o.z - oz) })),
    p,
  );
  move(p, i, worldsOf(w, def).deck, 0, bodies, kit);
  // Over the side: the edge he may have hung from goes on without him.
  if (HOLDS.has(p.mode) && !inHull(lane, p.x, p.y, p.z)) {
    [p.mode, p.t, p.edge, p.wall] = [MODE.AIR, 0, 0, SIDE.NONE];
  }
  toSea(p, lane, ticks);
};
