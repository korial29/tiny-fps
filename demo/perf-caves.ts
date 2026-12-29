// The perf page's caves (scripts/perf/ --monkey --maps caves, `&mode=survival`): the conquest's first level as
// conquest sets it up (escapeRules(), demo/conquest/index.ts play()), and the course that takes the monkey
// through it. Random keys never climb out of the shaft, so the play's length is shared between its six parts.
import { callOf } from './conquest/caves/call';
import { roleKey } from '../src/client/catalog';
import { escapeRules } from '../src/client/conquest/caves';
import { FACTIONS } from '../src/client/conquest/data';
import type { TinyFpsOptions } from '../src/client/play/types';
import { CAVES_MAP, LAND, SCENE_TICKS } from '../src/shared/caves/data';
import { SWUM } from '../src/shared/caves/drowned.data';
import { inZone, plus } from '../src/shared/caves/state';
import { PART } from '../src/shared/caves/types';
import type { CavesDef, Part, Vec3 } from '../src/shared/caves/types';
import { TICK_HZ } from '../src/shared/constants/core';
import { ROLE } from '../src/shared/kit';
import type { GameMode } from '../src/shared/mode';
import { respawn } from '../src/shared/physics';
import type { Room } from '../src/shared/room';
import { MODE } from '../src/shared/types';
import type { Rules } from '../src/shared/types';

/**
 * The caves played on `map` in `mode`, or undefined elsewhere: the room's rules and the client's options.
 * `role` is the player's class (the xeno is no faction: the marine's caves then).
 */
export const escapeOf = (
  map: string,
  mode: GameMode,
  role: string | null,
): { rules: Partial<Rules>; client: Partial<TinyFpsOptions> } | undefined => {
  if (map !== CAVES_MAP || mode !== 'survival') {
    return undefined;
  }
  const player = FACTIONS.find(f => roleKey(f) === role) ?? ROLE.MARINE;
  return {
    rules: escapeRules(),
    client: {
      role: roleKey(player),
      lockRole: true,
      ranked: true,
      factions: { player },
      goal: 'escape',
      call: callOf(player),
    },
  };
};

/** A stop of the course: from `t` seconds of the play he is in `part`, at its start or `at` a place of it: in the drowned tunnel, in its chamber, at the clearing's mouth, there as the ship lands, or aboard. */
export interface Stop {
  t: number;
  part: Part;
  at?: 'dive' | 'chamber' | 'clearing' | 'landing' | 'aboard';
}

const PARTS = Object.values(PART);
/** The ship leaves with him (`leave`), its last tick the play's; before it, the seconds it takes to land, and those
 * he has before the Dictator's guards, their scene (`threat`) first. */
const LEAVE = SCENE_TICKS.leave / TICK_HZ;
const LANDING = 8;
const GUARDS = 14;
/** The end of the river's share goes to the drowned tunnel, whose way no random key finds: the seconds in its first bends, then as many in its chamber. */
const DIVE = 8;

/**
 * The stops of a play of `length` seconds: a sixth of it to each part, the river's end to the drowned
 * tunnel, the last one's to the clearing and the ship. A function of the length alone: a replay given the same length is at the same stop at the same second.
 */
export const courseOf = (length: number): Stop[] => {
  const last = (length * PART.ASCENT) / PARTS.length;
  const late = (t: number) => Math.max(last, t);
  const river = (length * PART.RIVER) / PARTS.length;
  const under = (n: number) => Math.max(river, (length * PART.CRYSTALS) / PARTS.length - n * DIVE);
  const starts = PARTS.map((part): Stop => ({ t: (length * part) / PARTS.length, part }));
  return [
    ...starts.slice(0, PART.CRYSTALS),
    { t: under(2), part: PART.RIVER, at: 'dive' },
    { t: under(1), part: PART.RIVER, at: 'chamber' },
    ...starts.slice(PART.CRYSTALS),
    { t: late(length - LEAVE - LANDING - GUARDS), part: PART.ASCENT, at: 'clearing' },
    { t: late(length - LEAVE - LANDING), part: PART.ASCENT, at: 'landing' },
    { t: late(length - LEAVE), part: PART.ASCENT, at: 'aboard' },
  ];
};

/** How near the ship's bay he may come before its time, metres: boarding it wins, and ends the match. */
const SHY = 1.5;

/** Where a swimmer is put, on the tunnel's own way (drowned.data.ts): past its first bend, and in the middle of its chamber. */
const DEEP = { dive: SWUM[3], chamber: SWUM[7] };

/** Where a stop puts him: nowhere but his part's start when it has no `at`. */
const placeOf = (def: CavesDef, { at }: Stop): Vec3 | undefined => {
  if (at === 'aboard') {
    return def.parts[PART.ASCENT].goal;
  }
  if (at === 'dive' || at === 'chamber') {
    const [x, y, z] = DEEP[at];
    return [x, y, z];
  }
  // Where the guards' scene starts.
  const { min, max } = def.scenes.find(s => s.kind === 'threat')!.on;
  return at && [(min[0] + max[0]) / 2, def.ship.at[1], (min[2] + max[2]) / 2];
};

/**
 * Leads the player of `room` through the course, before each of its ticks. Between two stops the match goes its own
 * way: the ambushes, the scenes, his deaths (he comes back where the part starts). `start` begins it.
 */
export const guide = (room: Room) => {
  let stops: Stop[] = [];
  let t0 = 0;
  let now = -1;
  const lead = (): void => {
    const { caves } = room.ctf;
    const man = room.humans()[0];
    if (!stops.length || !caves || !man || room.ctf.over) {
      return;
    }
    const t = (room.ticks - t0) / TICK_HZ;
    const k = stops.filter(s => s.t <= t).length - 1;
    const stop = stops[k];
    const { def } = caves.state;
    const early =
      stop.at !== 'aboard' &&
      caves.state.part === PART.ASCENT &&
      inZone(
        {
          min: def.exit.min.map(c => c - SHY) as Vec3,
          max: def.exit.max.map(c => c + SHY) as Vec3,
        },
        man.state,
      );
    if (k === now && !early) {
      return;
    }
    const at = placeOf(def, stop);
    // The tunnel is the river's own, the clearing and the ship the last part's: the part goes on, he is only moved in it.
    if (k !== now && !stop.at) {
      caves.begin(stop.part);
      room.balls = [];
      // No ambush is under way any more: the brood leaves the room (room/caves.ts tend()).
      room.den!.tend(room);
      room.roster();
    }
    respawn(man.state, room.world, man.info.team, room.kit(man));
    if (at) {
      const [x, y, z] = at;
      Object.assign(man.state, { x, y, z });
      if (stop.part === PART.RIVER) {
        // Under the water already: a walker found there is put back at its surface, in the rock over the tunnel (modes.ts wade()).
        man.state.mode = MODE.SWIM;
      }
    }
    if (stop.at && stop.part === PART.ASCENT) {
      // The gorge is behind him, its call with it; then the guards, whatever the monkey made of them, and the landing.
      const { state } = caves;
      state.called = true;
      if (stop.at !== 'clearing') {
        const guards = def.ambushes.flatMap((a, i) => (a.kind === 'guard' ? [i] : []));
        state.done = guards.reduce(plus, state.done);
        room.den!.tend(room);
      }
      state.came = stop.at === 'aboard' ? Math.max(state.came, LAND.OPEN) : state.came;
    }
    now = k;
  };
  const tick = room.tick.bind(room);
  room.tick = () => {
    lead();
    tick();
  };
  return {
    /** Begins the course of a play of `length` seconds. */
    start: (length: number): void => {
      [stops, t0, now] = [courseOf(length), room.ticks, -1];
      const caves = room.ctf.caves!;
      caves.awake = true;
      // The monkey presses a key all the time: every cinematic would be cut at half a second, and the play
      // with it when the ship leaves.
      Object.defineProperty(caves, 'skip', { get: () => false, set: () => {}, configurable: true });
    },
    /** Where the part he is in leads: the monkey goes there when there is no fight between two sides. */
    goal: (): Vec3 | undefined => {
      const s = room.ctf.caves?.state;
      return s?.def.parts[s.part].goal;
    },
  };
};
