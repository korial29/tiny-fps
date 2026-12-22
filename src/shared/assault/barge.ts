// The landing barges as the bodies meet them (docs/ASSAULT.md "The barges"; the user, 2026-12-22:
// "you cannot move in the barge, and you fall through its floor when it opens"). The same on the
// host and the predicting client, a function of the round's clock, with nothing on the wire.
//
// While it runs in, a rider steps in the barge's own frame: that of the barge where it grounds, at
// rest, with nothing round him but its boxes (deckWorld()). His place in the world is that one plus
// how far the barge still is (bargeOff()), taken off and put back at each step, exactly (grid()). So
// his walk on the deck depends on his inputs alone, not on the tick the host applies them at. Who
// rides is told from where he is: inside the hull's outline, over its deck.
//
// Grounded, its deck, bulwarks and stern and its lowered ramp are brushes of the world every body
// steps in (shoreWorld()), until it backs off; it puts ashore who is still on it by then (sweep()).
import { PLAYER_R, STEP_H, TICK_HZ } from '../constants/core';
import type { Kit } from '../kit';
import { move } from '../physics/move';
import { floorAt } from '../physics/collision';
import { crowd } from '../physics/crowd';
import { ground } from '../relief';
import { MODE, SIDE } from '../types';
import type { Input, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, World } from '../world';
import { RUN_TICKS, bargeOff, bargeSpeed, grid, phaseOf } from '.';
import { SWEEP, SWEEP_OUT, SWEEP_SPEED } from './data';
import { DECK, OFF, RAMP_AT, STERN } from './hull';
import type { AssaultDef, BargeLane } from './types';

/** Ticks after a grounding at which the barge backs off, and starts to empty itself. */
export const OFF_TICKS = OFF * TICK_HZ;
const SWEEP_TICKS = SWEEP * TICK_HZ;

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
const onHull = (lane: BargeLane, x: number, z: number): [across: number, back: number] => {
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

/** The lane of the barge that carries `p` at the round's tick `t`: up, over the hull of one running in. */
export const aboardAt = (
  def: AssaultDef,
  p: Spot & Pick<PlayerState, 'down'>,
  t: number,
): BargeLane | undefined => {
  const ticks = phaseOf(t);
  if (p.down || t < 0 || ticks >= RUN_TICKS) {
    return undefined;
  }
  return def.barges.find(lane => {
    const [ox, oz] = bargeOff(lane, ticks);
    return inHull(lane, p.x - ox, p.y, p.z - oz);
  });
};

/** The lane of the grounded barge `p` is on (its ramp aside) at the round's tick `t`; none once it has backed off. */
export const groundedAt = (def: AssaultDef, p: Spot, t: number): BargeLane | undefined => {
  const since = phaseOf(t) - RUN_TICKS;
  return t >= 0 && since >= 0 && since < OFF_TICKS
    ? def.barges.find(lane => inHull(lane, p.x, p.y, p.z))
    : undefined;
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

/** The host's tick from the round's tick `t` to the next, for `p` aboard: he goes on with the barge. */
export const carry = (def: AssaultDef, p: PlayerState, t: number): void => {
  const lane = aboardAt(def, p, t);
  if (lane) {
    toSea(toDeck(p, lane, phaseOf(t)), lane, phaseOf(t) + 1);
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

const decks = new WeakMap<World, { deck: World; shore: World }>();

/** The two worlds of a landing's map with its barges in, made once: at sea their boxes alone, ashore the map's too. */
const worldsOf = (w: World, def: AssaultDef): { deck: World; shore: World } => {
  let both = decks.get(w);
  if (!both) {
    const dry = {
      ...w.def,
      assault: undefined,
      relief: undefined,
      water: undefined,
      doors: undefined,
      floor: -1e6,
    };
    const deck = build({ ...dry, brushes: def.barges.flatMap(lane => boxesOf(lane, false)) });
    const all = [...w.def.brushes, ...def.barges.flatMap(lane => boxesOf(lane, true))];
    // The map's own but for its brushes: its relief, its doors and its rank as they are.
    const shore = {
      ...w,
      def: { ...w.def, brushes: all },
      grid: build({ ...dry, brushes: all }, w.cell).grid,
    };
    both = { deck, shore };
    decks.set(w, both);
  }
  return both;
};

/** The world a body on foot steps in at the round's tick `t`: the map, the barges in it while they lie grounded. */
export const shoreWorld = (w: World, t: number | undefined): World => {
  const def = w.def.assault;
  if (!def || t === undefined || t < 0) {
    return w;
  }
  const since = phaseOf(t) - RUN_TICKS;
  return since >= 0 && since < OFF_TICKS ? worldsOf(w, def).shore : w;
};

/**
 * One input of `p`, aboard on `lane` at the round's tick `t`: his step on its deck (move(): he walks,
 * turns, crouches and jumps, between its sides), then back in the world with the barge's speed. No
 * weapon works there. `others` are the players as they stand at the tick `at` of the round: he
 * bumps into them as on any ground (physics/crowd.ts).
 */
export const sail = (
  p: PlayerState,
  i: Input,
  w: World,
  lane: BargeLane,
  t: number,
  others: readonly PlayerState[],
  at: number,
  kit: Kit,
): void => {
  const def = w.def.assault!;
  const [ox, oz] = bargeOff(lane, phaseOf(at));
  toDeck(p, lane, phaseOf(t));
  const bodies = crowd(
    others.map(o => ({ ...o, x: grid(o.x - ox), z: grid(o.z - oz) })),
    p,
  );
  move(p, i, worldsOf(w, def).deck, 0, bodies, kit);
  toSea(p, lane, phaseOf(t));
  // Over the side: the edge he may have hung from goes on without him.
  if (HOLDS.has(p.mode) && !aboardAt(def, p, t)) {
    [p.mode, p.t, p.edge, p.wall] = [MODE.AIR, 0, 0, SIDE.NONE];
  }
};

/**
 * Before the step of `p` at the round's tick `t`: SWEEP seconds after the grounding, whoever is on a
 * barge or its ramp is driven ashore at SWEEP_SPEED; one still standing on its deck once it has
 * backed off, with no floor of the map's there, is set down on the sand past where the ramp was.
 */
export const sweep = (p: PlayerState, w: World, t: number | undefined): void => {
  const def = w.def.assault;
  const since = t === undefined || t < 0 ? -1 : phaseOf(t) - RUN_TICKS;
  if (!def || since < SWEEP_TICKS || p.down) {
    return;
  }
  const reach = RAMP_AT.long * Math.cos(RAMP_AT.down) - RAMP_AT.back;
  for (const lane of def.barges) {
    const [across, back] = onHull(lane, p.x, p.z);
    const over = p.y - lane.to[1];
    if (Math.abs(across) > DECK.half + PLAYER_R || back > DECK.stern + PLAYER_R || over > OVER) {
      continue;
    }
    const [hx, hz] = headingOf(lane);
    if (since < OFF_TICKS) {
      const low = back < 0 ? -RAMP_AT.long * Math.sin(RAMP_AT.down) - UNDER : -UNDER;
      const v = p.vx * hx + p.vz * hz;
      if (
        back >= -reach &&
        over >= low &&
        (back >= 0 || Math.abs(across) <= RAMP_AT.half) &&
        v < SWEEP_SPEED
      ) {
        p.vx += (SWEEP_SPEED - v) * hx;
        p.vz += (SWEEP_SPEED - v) * hz;
      }
    } else if (
      back >= -PLAYER_R &&
      over >= -UNDER &&
      (p.mode === MODE.GROUND || p.mode === MODE.CROUCH || p.mode === MODE.SLIDE) &&
      floorAt(w, p.x, p.z, p.y + UNDER) < p.y - STEP_H
    ) {
      const out = reach + SWEEP_OUT;
      const [x, z] = [lane.to[0] + hx * out - hz * across, lane.to[2] + hz * out + hx * across];
      const g = ground(w, x, z);
      const y = Number.isFinite(g) ? g : floorAt(w, x, z, p.y);
      [p.x, p.y, p.z] = [Math.fround(x), Math.fround(y), Math.fround(z)];
      [p.vx, p.vy, p.vz] = [0, 0, 0];
    }
    return;
  }
};
