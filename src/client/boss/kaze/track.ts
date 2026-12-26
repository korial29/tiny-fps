// Kazehime's fight as the snapshots tell it to what is drawn round her (battle.ts): her act and since when, each throw,
// updraft and gust on its own clock run on between two of them, the storm's circle, her shrines and when each broke,
// the hits she takes, her end. No GL.
import { ACT } from '../../../shared/boss/data';
import { EYE, GALE, GUST, SHRINE } from '../../../shared/boss/kaze/data';
import { waysOf } from '../../../shared/boss/kaze/gales';
import { DRAFT_LIFE } from '../../../shared/boss/kaze/wind';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Gale, Lane, PlayerState, Snapshot } from '../../../shared/types';
import { DRAFTS, GALES } from './data';

/** What it reads of a snapshot. */
export type Told = Pick<Snapshot, 'tick' | 'over' | 'boss'> & {
  players: readonly Pick<PlayerState, 'id' | 'x' | 'y' | 'z' | 'yaw' | 'down'>[];
};

/** How much of a clock each snapshot sets right: it runs on through the network's jitter. */
const PULL = 0.25;
/** Seconds the circle may be run on by past what was last told. */
const AHEAD = 0.12;

/** A throw: from where and which way, when it was told; its blades' ways; `n`, its number: another one has another. */
export interface Throw {
  on: boolean;
  kind: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  at: number;
  ways: readonly number[];
  n: number;
}
/** An updraft: where, when it was told. */
export interface Column {
  on: boolean;
  x: number;
  z: number;
  at: number;
}
/** A shrine's place: whether one stands there, its priest too; its body's yaw; when it was raised, last hit and broken. */
export interface Post {
  on: boolean;
  kept: boolean;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  raised: number;
  hit: number;
  hits: number;
  broke: number;
}

export const createTrack = () => {
  let seen: Told | undefined;
  let hp: number | undefined;
  let thrown = 0;
  /** How fast the circle goes and closes, a second. */
  let [vx, vz, vr, told] = [0, 0, 0, 0];
  const T = {
    /** She is in her fight; she lies dead since `died`. */
    on: false,
    died: Infinity,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    phase: 0,
    act: -1,
    before: -1,
    since: 0,
    gales: Array.from({ length: GALES }, (): Throw => ({
      ...{ on: false, kind: 0, x: 0, y: 0, z: 0, yaw: 0, at: 0, ways: [], n: 0 },
    })),
    columns: Array.from({ length: DRAFTS }, (): Column => ({ on: false, x: 0, z: 0, at: 0 })),
    gust: { on: false, yaw: 0, at: 0, n: 0 },
    /** The storm's circle as last told (eye() runs it on), and since when it is there. */
    eye: { on: false, x: 0, z: 0, r: EYE.from as number, since: 0 },
    lane: undefined as Lane | undefined,
    posts: Array.from({ length: SHRINE.n }, (): Post => ({
      ...{ on: false, kept: false, x: 0, z: 0, yaw: 0, hp: 0, raised: -Infinity },
      ...{ hit: -Infinity, hits: 0, broke: -Infinity },
    })),
    /** The last hit she took, and how many. */
    hit: { at: -Infinity, n: 0 },
    /** Reads `s`, she being `id`, at `now` (s): true the first time it sees it. */
    see(s: Told | undefined, id: number | undefined, now: number): boolean {
      const b = s?.boss;
      const k = b?.kaze;
      let her: Told['players'][number] | undefined;
      if (s && k) {
        for (const p of s.players) {
          her = p.id === id ? p : her;
        }
      }
      if (!s || !b || !k || !her) {
        if (T.on) {
          [T.on, T.act, T.before, seen, hp] = [false, -1, -1, undefined, undefined];
          [T.gust.on, T.eye.on, T.lane] = [false, false, undefined];
          for (const list of [T.gales, T.columns, T.posts]) {
            for (const o of list) {
              o.on = false;
            }
          }
        }
        return false;
      }
      if (s === seen) {
        return false;
      }
      const first = !T.on;
      seen = s;
      if (first) {
        [T.on, T.died] = [true, Infinity];
        for (const p of T.posts) {
          p.broke = -Infinity;
        }
      }
      [T.x, T.y, T.z, T.yaw, T.phase] = [her.x, her.y, her.z, her.yaw, b.phase];
      T.died = her.down ? Math.min(T.died, now) : Infinity;
      const act = her.down || s.over ? ACT.BROKEN : b.act;
      if (act !== T.act) {
        [T.before, T.act, T.since] = [T.act, act, now];
      }
      if (hp !== undefined && b.hp < hp) {
        T.hit.at = now;
        T.hit.n++;
      }
      hp = b.hp;
      T.lane = k.lane;
      gales(k.gales, now);
      columns(k.drafts, now);
      const g = k.gust;
      if (g) {
        const at = now - (GUST.wind + GUST.ticks - g.t) / TICK_HZ;
        const same = T.gust.on && T.gust.yaw === g.yaw;
        T.gust.n += +!same;
        [T.gust.on, T.gust.yaw] = [true, g.yaw];
        T.gust.at = same ? T.gust.at + (at - T.gust.at) * PULL : at;
      } else {
        T.gust.on = false;
      }
      circle(k.eye, now);
      posts(s, now, first);
      return true;
    },
    /** The circle at `now`: run on since it was told. */
    circle(now: number): readonly [x: number, z: number, r: number] {
      const u = Math.min(AHEAD, now - told);
      [C[0], C[1], C[2]] = [T.eye.x + vx * u, T.eye.z + vz * u, T.eye.r + vr * u];
      return C;
    },
    /** How fast it goes, metres a second along x and z, and closes. */
    drift: (): readonly [x: number, z: number, r: number] => {
      [V[0], V[1], V[2]] = [vx, vz, vr];
      return V;
    },
  };
  const C: [number, number, number] = [0, 0, 0];
  const V: [number, number, number] = [0, 0, 0];

  const gales = (list: readonly Gale[], now: number): void => {
    for (const g of T.gales) {
      let there = false;
      for (const q of list) {
        there ||= same(g, q, now);
      }
      g.on &&= there;
    }
    for (const q of list) {
      const at = now - q.t / TICK_HZ;
      let mine: Throw | undefined;
      let free = T.gales[0];
      for (const g of T.gales) {
        mine = g.on && same(g, q, now) ? g : mine;
        free = free.on && !g.on ? g : free;
      }
      if (mine) {
        mine.at += (at - mine.at) * PULL;
      } else {
        const { kind, x, y, z, yaw } = q;
        Object.assign(free, { on: true, kind, x, y, z, yaw, at, ways: waysOf(q), n: ++thrown });
      }
    }
  };
  const columns = (list: readonly { x: number; z: number; t: number }[], now: number): void => {
    for (const c of T.columns) {
      let there = false;
      for (const q of list) {
        there ||= c.x === q.x && c.z === q.z;
      }
      c.on &&= there && now - c.at < DRAFT_LIFE / TICK_HZ + 1;
    }
    for (const q of list) {
      const at = now - q.t / TICK_HZ;
      let mine: Column | undefined;
      let free = T.columns[0];
      for (const c of T.columns) {
        mine = c.on && c.x === q.x && c.z === q.z ? c : mine;
        free = free.on && !c.on ? c : free;
      }
      if (mine) {
        mine.at += (at - mine.at) * PULL;
      } else {
        [free.on, free.x, free.z, free.at] = [true, q.x, q.z, at];
      }
    }
  };
  const circle = (e: { x: number; z: number; r: number } | undefined, now: number): void => {
    if (!e) {
      T.eye.on = false;
      return;
    }
    const dt = now - told;
    if (!T.eye.on) {
      [T.eye.on, T.eye.since, vx, vz, vr] = [true, now, 0, 0, 0];
    } else if (dt > 1e-3) {
      // Between two snapshots it goes straight, no faster than the rule has it.
      const pace = Math.hypot(e.x - T.eye.x, e.z - T.eye.z) / dt;
      const k = pace > 0 ? Math.min(1, EYE.glide / pace) / dt : 0;
      [vx, vz] = [(e.x - T.eye.x) * k, (e.z - T.eye.z) * k];
      vr = Math.max(-EYE.close, Math.min(0, (e.r - T.eye.r) / dt));
    }
    [T.eye.x, T.eye.z, T.eye.r, told] = [e.x, e.z, e.r, now];
  };
  const posts = (s: Told, now: number, first: boolean): void => {
    const list = s.boss!.kaze!.shrines;
    for (let i = 0; i < T.posts.length; i++) {
      const p = T.posts[i];
      const q = list[i];
      const up = !!q && q.id >= 0;
      if (up) {
        for (const o of s.players) {
          if (o.id === q.id) {
            [p.x, p.z, p.yaw] = [o.x, o.z, o.yaw];
          }
        }
        if (!p.on) {
          [p.raised, p.broke] = [first && s.boss!.act !== ACT.SUMMON ? -Infinity : now, -Infinity];
        } else if (q.hp < p.hp) {
          p.hit = now;
          p.hits++;
        }
        [p.hp, p.kept] = [q.hp, q.priest >= 0];
      } else if (p.on) {
        p.broke = now;
      }
      p.on = up;
    }
  };
  return T;
};
export type Track = ReturnType<typeof createTrack>;

const same = (
  g: Throw,
  q: { kind: number; t: number; yaw: number; x: number; z: number },
  now: number,
) =>
  g.kind === q.kind &&
  g.x === q.x &&
  g.z === q.z &&
  g.yaw === q.yaw &&
  Math.abs(now - q.t / TICK_HZ - g.at) < 0.35;

/** Whether the throw is the wheel. */
export const round = (g: Throw): boolean => g.kind === GALE.WHEEL;
