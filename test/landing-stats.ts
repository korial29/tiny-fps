// What the bots' bench (src/shared/botmatch.test.ts) says of a landing (mode 'assault'), a round at a
// time: when the first bunker and the summit fell, what downed the attackers and where, how long they
// take over the beach and how many get across, and the bots stuck. The places are the map's own
// (AssaultDef), never fixed coordinates.
import { groundedAt } from '../src/shared/assault/barge';
import { NONE } from '../src/shared/assault/data';
import { gunSpot, gunsOf } from '../src/shared/assault/gun';
import type { AssaultDef } from '../src/shared/assault/types';
import { TICK_HZ } from '../src/shared/constants/core';
import { FRAG } from '../src/shared/protocol/text';
import type { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';

const CAUSES = ['bunkerGun', 'nestGun', 'shell', 'wire', 'other'] as const;
const PLACES = ['beach', 'cliff', 'top'] as const;
type Cause = (typeof CAUSES)[number];
type Place = (typeof PLACES)[number];

/** Metres under the lowest gunner's feet a body is still at the top. */
const TOP_BELOW = 1.5;
/** Ticks after a gunner got off his gun during which a kill of his is still the gun's: its bolts' flight. */
const FLIGHT = 2 * TICK_HZ;

/** Where (x, y) lies on the landing: short of the gullies' points, up on the guns' level, or between. */
export const placeOf = (def: AssaultDef, { x, y }: { x: number; y: number }): Place =>
  y >= Math.min(...gunsOf(def).map(g => gunSpot(g.gun).y)) - TOP_BELOW
    ? 'top'
    : x < Math.min(...def.gullies.map(g => g[0]))
      ? 'beach'
      : 'cliff';

/** One round as the bench prints it: seconds into the round, null for what did not come. */
export interface LandingRound {
  round: number;
  attack: number;
  /** The seconds the round lasted, and whether it was played to its end. */
  seconds: number;
  ended: boolean;
  bunkerAt: number | null;
  summitAt: number | null;
  /** The attackers downed: in all, by what and where. */
  deaths: number;
  by: Record<Cause, number>;
  at: Record<Place, number>;
  /** The attackers off a barge's ramp, the share of them who got to the cliff's foot, and their median seconds to it. */
  landed: number;
  crossed: number | null;
  crossing: number | null;
}

/** A bot stuck: who, the seconds into the round, where, and what it was after. */
export interface StuckBot {
  bot: string;
  attacks: boolean;
  round: number;
  t: number;
  at: number[];
  place: Place;
  goal?: number[];
  why?: string;
}

const count = <K extends string>(keys: readonly K[]) =>
  Object.fromEntries(keys.map(k => [k, 0])) as Record<K, number>;

const fresh = () => ({
  bunkerAt: null as number | null,
  by: count(CAUSES),
  at: count(PLACES),
  landed: 0,
  crossings: [] as number[],
});

const secs = (ticks: number) => +(ticks / TICK_HZ).toFixed(1);

/** Watches the landing of `room` (none in another mode): tick() after each of the room's. */
export const landingStats = (room: Room) => {
  const a = room.ctf.assault;
  if (!a) {
    return undefined;
  }
  const { def } = a;
  const guns = gunsOf(def);
  const rounds: LandingRound[] = [];
  const stuck: StuckBot[] = [];
  let now = fresh();
  let [game, round, attack, t] = [a.game, a.round, a.attack, 0];
  let closed = false;
  /** The gun each player last held, and the room's tick. */
  const gunner = new Map<number, [gun: number, tick: number]>();
  let ticks = 0;
  /** The attackers on a grounded barge or its ramp, and the round's tick each got off at. */
  const aboard = new Set<number>();
  const running = new Map<number, number>();

  const causeOf = (foe: Player, by: Player | undefined, how: number | undefined): Cause => {
    const held = by && gunner.get(by.info.id);
    if (held && ticks - held[1] <= FLIGHT) {
      return guns[held[0]].nest ? 'nestGun' : 'bunkerGun';
    }
    return by ? 'other' : how === FRAG.NADE ? 'shell' : foe.wire ? 'wire' : 'other';
  };

  const harm = room.harm.bind(room);
  room.harm = (foe, hp, by, how, ...rest) => {
    const was = foe.state.down;
    const [cause, place] = [causeOf(foe, by, how), placeOf(def, foe.state)];
    const out = harm(foe, hp, by, how, ...rest);
    if (!was && foe.state.down && foe.info.team === a.attack) {
      now.by[cause]++;
      now.at[place]++;
    }
    return out;
  };

  const close = (ended: boolean, summit: number) => {
    const times = now.crossings.sort((p, q) => p - q);
    // Those still on their way as the round ends count neither way.
    const done = now.landed - running.size;
    rounds.push({
      round,
      attack,
      seconds: secs(t),
      ended,
      bunkerAt: now.bunkerAt,
      summitAt: summit === NONE ? null : secs(summit),
      deaths: CAUSES.reduce((n, k) => n + now.by[k], 0),
      by: now.by,
      at: now.at,
      landed: now.landed,
      crossed: done ? +(times.length / done).toFixed(2) : null,
      crossing: times.length ? secs(times[Math.floor(times.length / 2)]) : null,
    });
    now = fresh();
    aboard.clear();
    running.clear();
  };

  return {
    tick(): void {
      ticks++;
      const players = room.players();
      a.guns.forEach((g, k) => gunner.set(g.by, [k, ticks]));
      if (a.done) {
        if (!closed) {
          close(true, a.took[round - 1]);
        }
        closed = true;
        return;
      }
      if (a.round !== round || a.game !== game) {
        if (!closed) {
          close(a.game === game, a.game === game ? a.took[round - 1] : NONE);
        }
        [game, round, closed] = [a.game, a.round, false];
      }
      [attack, t] = [a.attack, Math.max(0, a.t)];
      if (now.bunkerAt === null && !a.locked()) {
        now.bunkerAt = secs(t);
      }
      const foot = Math.min(...def.gullies.map(g => g[0]));
      for (const p of players) {
        const { id } = p.info;
        if (p.info.team !== a.attack || p.state.down) {
          aboard.delete(id);
          running.delete(id);
        } else if (groundedAt(def, a.lanes, p.state, t)) {
          aboard.add(id);
        } else if (aboard.delete(id)) {
          now.landed++;
          running.set(id, t);
        }
        const from = running.get(id);
        if (from !== undefined && p.state.x >= foot) {
          now.crossings.push(t - from);
          running.delete(id);
        }
      }
    },
    /** The bot `p`, stuck where it stands. */
    stuck(p: Player): void {
      const { x, y, z } = p.state;
      const view = p.bot?.view();
      const point = (v: readonly number[]) => v.map(c => +c.toFixed(1));
      stuck.push({
        bot: `${p.info.name}#${p.info.id}`,
        attacks: p.info.team === a.attack,
        round: a.round,
        t: secs(t),
        at: point([x, y, z]),
        place: placeOf(def, p.state),
        ...(view?.path.length ? { goal: point(view.path.at(-1)!) } : {}),
        ...(view ? { why: view.why } : {}),
      });
    },
    /** Every round, the one still on last. */
    report: (): { rounds: LandingRound[]; stuck: StuckBot[] } => {
      if (!closed && t > 0) {
        close(false, NONE);
        closed = true;
      }
      return { rounds, stuck };
    },
  };
};

/** The rounds of one match as lines, for the bench's output. */
export const landingLines = (n: number, all: { rounds: LandingRound[]; stuck: StuckBot[] }) => [
  ...all.rounds.map(r => {
    const list = (o: Record<string, number>) =>
      Object.entries(o)
        .map(([k, v]) => `${k} ${v}`)
        .join(', ');
    const at = (s: number | null) => (s === null ? 'none' : `${s} s`);
    return (
      `match ${n} round ${r.round}${r.ended ? '' : ' (cut short)'}, ${r.seconds} s: ` +
      `bunker ${at(r.bunkerAt)}, summit ${at(r.summitAt)}; ${r.deaths} attackers down ` +
      `(${list(r.by)}; ${list(r.at)}); ${r.landed} landed, crossed ${r.crossed ?? 'none'}, ` +
      `median ${at(r.crossing)}`
    );
  }),
  ...all.stuck.map(
    s =>
      `match ${n} stuck: ${s.bot} (${s.attacks ? 'attacks' : 'defends'}) round ${s.round} at ` +
      `${s.t} s, ${s.place} [${s.at.join(', ')}] to [${s.goal?.join(', ') ?? ''}] ${s.why ?? ''}`,
  ),
];
