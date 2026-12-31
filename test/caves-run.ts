// Test helper: the caves played through by a machine in the player's seat (docs/CAVES.md "Played by a machine"), through
// the room and its inputs alone: no health, no ammunition, no place given. The feet are the bots' (their routes, leaps
// and strafes), the hands a middling newcomer's: SEAT. Used by scripts/caves-report.ts and shared/room/caves/run.test.ts.
import type { Seen } from '../src/shared/bot';
import { flat } from '../src/shared/bot/geometry';
import { SWUM } from '../src/shared/caves/drowned.data';
import { outward } from '../src/shared/caves/arena';
import { CAVES } from '../src/shared/caves/level';
import { has, walled } from '../src/shared/caves/state';
import { PART } from '../src/shared/caves/types';
import type { Vec3 } from '../src/shared/caves/types';
import { TICK_HZ } from '../src/shared/constants/core';
import { AMMO_MAX } from '../src/shared/constants/guns';
import { KITS, ROLE } from '../src/shared/kit';
import { navOf, path } from '../src/shared/nav';
import { SHURIKEN_MAX } from '../src/shared/ninja/constants';
import { encodeInput } from '../src/shared/protocol/input';
import { Room } from '../src/shared/room';
import { XENOS } from '../src/shared/survival';
import { readyCaves } from '../src/shared/room/caves/ready';
import { hangsBack } from '../src/shared/room/caves/ward';
import type { Player } from '../src/shared/room/shared';
import { isCrawler, isGuard, isZombie } from '../src/shared/survival/crawler/kits';
import { norm } from '../src/shared/physics';
import { KEY, MODE } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { EGG, Hands } from './caves-hands';
import { peer } from './room';
import { swimTo } from './swim';

/** Metres he goes out of his way for a pack: when it would do him good, and when he needs it. */
const [ASIDE, NEED] = [14, 40];
/** Ticks he stops to look round him, as he comes to a part or takes something; and to catch his breath after a fight. */
const [LOOK, BREATH] = [3 * TICK_HZ, 2 * TICK_HZ];
/** Ticks without getting nearer to where he goes, nobody in sight, before it counts as a place he is stuck at. */
const STUCK = 25 * TICK_HZ;

/** Where he stands to break the wall of eggs. */
const BEFORE: Vec3 = [-14.4, 17, 3.8];
/** Metres from which he goes for one. */
const NIGH = 6;

export interface Death {
  part: number;
  at: Vec3;
  /** What was up then. */
  foes: string;
}
export interface Run {
  won: boolean;
  minutes: number;
  deaths: Death[];
  kills: number;
  /** Minutes in each part. */
  parts: number[];
  /** The least he had left of his guns, a share of what they hold full, once he had one; and the seconds he had none. */
  ammo: number;
  dry: number;
  /** The guards' fight he won: seconds before the last of the chief's men fell, and from then until the chief did; and his deaths to each. */
  men: number;
  chief: number;
  lost: [men: number, chief: number];
  /** Where he was at a loss, and what the gate waited for. */
  stuck: { part: number; at: Vec3; left: string }[];
}

/** What is left of the guns he carries, a share of full. */
const shareOf = (p: PlayerState, role: number): number | undefined => {
  const guns: [number | undefined, number][] =
    role === ROLE.MARINE
      ? [
          [p.ammo, AMMO_MAX],
          [p.rifle, KITS[0].rifle],
        ]
      : role === ROLE.NINJA
        ? [[p.side, SHURIKEN_MAX]]
        : [
            [p.side, AMMO_MAX],
            [p.flak, KITS[ROLE.HUNTER].flak!],
          ];
  const carried = guns.filter(([n]) => (n ?? -1) >= 0);
  return carried.length
    ? carried.reduce((s, [n, full]) => s + n! / full, 0) / carried.length
    : undefined;
};

const r1 = (p: PlayerState): Vec3 => [p.x, p.y, p.z].map(v => Math.round(v * 10) / 10) as Vec3;

/** Ticks he gets nowhere before he turns to another way, how long he tries each, and how far round the next is, radians. */
const BALK = { after: 4 * TICK_HZ, each: TICK_HZ, turn: 2.4 };

/** The level played by class `role` from `from` on, `most` minutes at most, the third weapon left where it is with `leave`; a run is the same each time for its `seed`. */
export const playCaves = (
  role: number,
  seed: number,
  {
    most = 30,
    from = 0,
    watch,
    leave = false,
  }: {
    most?: number;
    from?: number;
    leave?: boolean;
    watch?: (room: Room, man: Player) => void;
  } = {},
): Run => {
  readyCaves();
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: from },
    CAVES,
  );
  const conn = peer();
  // Nobody reads the frames.
  conn.send = () => {};
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
  const [man] = room.humans();
  const caves = room.ctf.caves!;
  const { state } = caves;
  const { def } = state;
  const nav = navOf(room.world);
  const run: Run = {
    won: false,
    minutes: 0,
    deaths: [],
    kills: 0,
    parts: def.parts.map(() => 0),
    ammo: 1,
    dry: 0,
    ...{ men: 0, chief: 0, lost: [0, 0] },
    stuck: [],
  };
  const hands = new Hands(seed);
  const up = new Set<number>();
  let [seq, yaw, pitch, look, part, wasDown] = [0, man.state.yaw, 0, 0, -1, false];
  let [best, bestAt, taken, goal] = [Infinity, 0, 0, undefined as Vec3 | undefined];
  const brood = () =>
    room.players().filter(p => p.bot && p.info.team === XENOS && !p.state.down && !p.grave);
  const kindOf = (p: Player) =>
    isCrawler(p.info)
      ? 'crawler'
      : isZombie(p.info)
        ? 'zombie'
        : isGuard(p.info)
          ? p.info.chief
            ? 'chief'
            : 'guard'
          : 'xeno';
  const wayTo = (to: Vec3) => {
    const { x, y, z } = man.state;
    let [sum, at] = [0, [x, y, z] as Vec3];
    for (const s of path(nav, room.world, at, to)) {
      sum += Math.hypot(s.to[0] - at[0], s.to[2] - at[2]);
      at = s.to;
    }
    // Across the drowned tunnel the bots have no way: it ends short of it.
    return Math.hypot(...at.map((v, k) => v - to[k])) < 2 ? sum : Infinity;
  };
  /** The wall of eggs stands between him and the way on. */
  const shutIn = () => state.part === def.wall?.part && walled(state);
  /** Where he goes: a pack he wants, else the way on. */
  const aimFor = (): Vec3 => {
    const p = man.state;
    const full = room.kit(man).hp;
    const share = shareOf(p, role);
    let [pick, near] = [undefined as Vec3 | undefined, Infinity];
    def.finds.forEach(({ kind, at }, k) => {
      const want =
        kind === 'health'
          ? p.hp < full && (p.hp <= full / 2 ? NEED : ASIDE)
          : kind === 'ammo' && share !== undefined && share < 0.8 && (share < 0.25 ? NEED : ASIDE);
      if (!want || has(state.taken, k) || flat(p.x, p.z, at[0], at[2]) > NEED) {
        return;
      }
      // One he has set his mind on he goes to, whatever its way.
      const d = at === goal ? 0 : wayTo(at);
      if (d < want && d < near) {
        [pick, near] = [at, d];
      }
    });
    // In the guards' arena, what he is short of, as it is there again.
    hands.errand = false;
    const [arena] = def.ambushes.flatMap((a, i) =>
      a.arena && !has(state.done, i) ? [a.arena] : [],
    );
    if (arena && state.part === PART.ASCENT && !p.down && brood().length) {
      const short = { health: p.hp <= full / 2, ammo: share !== undefined && share < 0.25 };
      def.supplies?.forEach(({ kind, at }, k) => {
        const d = flat(p.x, p.z, at[0], at[2]);
        if (short[kind] && !state.gone[k] && d < near) {
          [pick, near] = [at, d];
        }
      });
      // Nor does he fight from outside it: nothing of his does them any harm from there.
      hands.errand = !!pick || outward(arena, p) > 0.95;
    }
    // His light is all that tells of the third weapon: he makes for it as soon as it is there.
    if (state.offered && !(state.found & 4) && !leave) {
      hands.errand = true;
      return def.finds.find(f => f.kind === 'third')!.at;
    }
    if (pick) {
      return pick;
    }
    const find = (kind: string) => def.finds.find(f => f.kind === kind)!.at;
    if (!(state.found & 1)) {
      return find('first');
    }
    if (state.part === PART.TUNNELS && !(state.found & 2)) {
      return find('second');
    }
    if (state.part === PART.ASCENT) {
      return def.parts[PART.ASCENT].goal;
    }
    // The wall of eggs still up, he keeps before it.
    if (state.part === PART.RIVER) {
      return [...SWUM[0]];
    }
    return shutIn() ? BEFORE : (def.parts[state.part + 1].back.slice(0, 3) as Vec3);
  };
  let fought = -BREATH;
  // Where he last got on from, and since when he has not: then he turns round and tries another way.
  let [stood, stoodAt, turns] = [[0, 0] as [number, number], 0, 0];
  /** Which place of the drowned tunnel he swims to. */
  let swum = 0;
  const ticks = most * 60 * TICK_HZ;
  let t = 0;
  for (; t < ticks && !room.ctf.over; t++) {
    const p = man.state;
    run.parts[state.part] += 1 / 60 / TICK_HZ;
    if (state.part !== part) {
      [part, look, best, bestAt] = [state.part, t + LOOK, Infinity, t];
    }
    if (state.taken !== taken) {
      look = state.taken > taken ? t + LOOK : look;
      taken = state.taken;
    }
    if (hands.foe >= 0) {
      fought = t;
    }
    if (!goal || t % 30 === 0) {
      const to = aimFor();
      if (goal && Math.hypot(...to.map((v, k) => v - goal![k])) > 1) {
        // Another place to go to: how near he had come to the last one says nothing of it. Kept, it made 25 s of any
        // way on from a pack a place he is stuck at (2026-12-30).
        [best, bestAt] = [Infinity, t];
      }
      goal = to;
    }
    const foes = brood();
    const others: Seen[] = room
      .players()
      .map(q => ({ id: q.info.id, team: q.info.team, state: q.state }));
    const me = others.find(o => o.id === man.info.id)!;
    // Those still in wait are for nobody to know of; the eggs he sees as well as anyone, and goes for the nearest.
    const awake = others.filter(o =>
      foes.some(f => f.info.id === o.id && !caves.waiting.has(o.id)),
    );
    if (shutIn()) {
      state.wall.forEach(({ weak: { min, max }, open }, k) => {
        // From afar he walks to them first.
        if (!open && flat(p.x, p.z, max[0], (min[2] + max[2]) / 2) < NIGH) {
          // Its near face, as a body whose chest is at its middle.
          const [x, y, z] = [max[0] + 0.05, (min[1] + max[1]) / 2 - 1.1, (min[2] + max[2]) / 2];
          const still = { ...man.state, x, y, z, vx: 0, vy: 0, vz: 0 };
          awake.push({ id: EGG + k, team: XENOS, state: still });
        }
      });
    }
    hands.duel = caves.duel;
    const i = hands.press(
      {
        me,
        others,
        flags: room.ctf.flags,
        world: room.world,
        balls: room.balls,
        kit: room.kit(man),
        order: { to: goal },
      },
      yaw,
      pitch,
      awake,
    );
    const waits = state.scene >= 0 && !!def.scenes[state.scene].camera;
    // The first tick wakes the room (Caves.awake).
    const idle = ((t < look || t < fought + BREATH) && hands.foe < 0 && p.ground && t > 0) || waits;
    [yaw, pitch] = idle ? [yaw, 0] : [i.yaw, i.pitch];
    let keys = idle ? 0 : i.keys;
    // A foe in sight does not excuse one who stays where he is on his way to a pack: one Hunter pushed at a rock for 8 min (2026-12-30).
    if (idle || (hands.foe >= 0 && !hands.errand) || flat(p.x, p.z, ...stood) > 1) {
      [stood, stoodAt] = [[p.x, p.z], t];
    } else if (t - stoodAt > BALK.after) {
      if ((t - stoodAt - BALK.after) % BALK.each === 1) {
        turns++;
      }
      [yaw, pitch, keys] = [norm(turns * BALK.turn), 0, KEY.FORWARD | (t % 30 ? 0 : KEY.JUMP)];
    }
    // At the drowned tunnel no way of the bots' goes on: he swims the middle of it, whoever comes after him.
    const dives = state.part === PART.RIVER && flat(p.x, p.z, SWUM[0][0], SWUM[0][2]) < 1;
    if (p.mode === MODE.SWIM || dives || (swum > 0 && state.part === PART.RIVER)) {
      while (swum + 1 < SWUM.length && flat(p.x, p.z, SWUM[swum][0], SWUM[swum][2]) < 0.8) {
        swum++;
      }
      ({ yaw, pitch } = swimTo(p, SWUM[swum]));
      [keys, bestAt] = [KEY.FORWARD, t];
    }
    if (p.down) {
      swum = 0;
    }
    seq = (seq + 1) & 0xffff;
    room.receive(conn, encodeInput({ seq, keys, yaw, pitch }));
    room.tick();
    watch?.(room, man);
    const lead = foes.find(f => f.info.chief);
    if (lead && !p.down && !waits) {
      run[hangsBack(room, lead) ? 'men' : 'chief'] += 1 / TICK_HZ;
    }
    if (lead && p.down && !wasDown) {
      run.lost[+!hangsBack(room, lead)]++;
      [run.men, run.chief] = [0, 0];
    }
    for (const f of foes) {
      up.add(f.info.id);
    }
    for (const id of up) {
      const f = room.players().find(q => q.info.id === id);
      if (!f || f.state.down) {
        up.delete(id);
        run.kills += +!!f;
      }
    }
    if (p.down && !wasDown) {
      const all = foes.map(kindOf);
      const count = [...new Set(all)].map(k => `${all.filter(a => a === k).length} ${k}`);
      run.deaths.push({ part: state.part, at: r1(p), foes: count.join(', ') });
      goal = undefined;
    }
    wasDown = !!p.down;
    const share = p.down ? undefined : shareOf(p, role);
    if (share !== undefined && state.found) {
      run.ammo = Math.min(run.ammo, share);
      run.dry += share <= 0 ? 1 / TICK_HZ : 0;
    }
    // Nearer to where he goes, in a fight, down or at a scene, he is not stuck.
    if (t % 30 === 0) {
      const d = goal ? wayTo(goal) : Infinity;
      if (d < best - 1 || hands.foe >= 0 || p.down || waits) {
        [best, bestAt] = [Math.min(d, hands.foe >= 0 || p.down ? Infinity : d), t];
      } else if (t - bestAt > STUCK) {
        const left = shutIn()
          ? `eggs ${state.wall.map(e => e.blows).join(' ')}`
          : foes.map(f => `${kindOf(f)} ${r1(f.state).join(' ')}`).join('; ') || 'open';
        run.stuck.push({ part: state.part, at: r1(p), left });
        [best, bestAt] = [d, t];
      }
    }
  }
  run.won = !!room.ctf.survived;
  run.minutes = t / 60 / TICK_HZ;
  return run;
};
