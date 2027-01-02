// The perf page's monkey test (scripts/perf/ --monkey; the user, 2026-12-18: "do monkey testing and
// isolate the big frame losses"). The own player is played by a seeded plan (perf-monkey-plan.ts)
// through the game's own input path: KeyboardEvent.code keys, mouse moves, buttons and the wheel on
// the document, as a player's hands give them; never a camera moved by hand. The plan sets what to do
// (walk, sprint, jump, slide, dash, look round, shoot, switch, board and fly a ship); the page only
// aims it at what the match offers then (the nearest fight, the high ground, a ship, a foe), so the
// same seed presses the same keys in the same order. Each frame's interval goes through the
// detector; a drop is kept with where the player was, what he did and what had just happened.
import { probe, newRec, settled } from './perf-probe';
import type { Rec } from './perf-probe';
import { Detector, heading, plan, rngOf, stepAt } from './perf-monkey-plan';
import type { Drop, Step, Trip } from './perf-monkey-plan';
import { MAX_PITCH, TICK_HZ } from '../src/shared/constants/core';
import { ROLE } from '../src/shared/kit';
import { navOf, path } from '../src/shared/nav';
import type { Step as NavStep } from '../src/shared/nav';
import type { Room } from '../src/shared/room';
import { SHIP } from '../src/shared/ship/constants';
import { MODE, NOBODY } from '../src/shared/types';
import type { PlayerState, Rover } from '../src/shared/types';

// The client's own random effects follow the seed too (harness page only): a replay sees the same.
const seeded = new URLSearchParams(location.search).get('seed');
if (seeded !== null) {
  Math.random = rngOf(+seeded ^ 0x5eed);
}

interface Who {
  info: { id: number; team: number; role: number };
  state: PlayerState;
  bot?: unknown;
}
/** What the monkey needs of perf.ts. */
export interface Host {
  room: () => Room;
  human: () => Who | undefined;
  canvas: () => HTMLCanvasElement | undefined;
  /** Where the level leads, on a map that has a way (perf-caves.ts): the goal when no two sides fight. */
  goal?: () => V3 | undefined;
}
interface Hacks {
  players(): Who[];
  rovers: Rover[];
  harm(foe: Who, ...a: unknown[]): boolean;
  boom(c: [number, number, number], ...a: unknown[]): boolean;
}

/** The mouse's radians a pixel (src/client/play/input.ts SENS, not exported). */
const SENS = 0.0025;
const TAU = 2 * Math.PI;
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ROLES = Object.fromEntries(Object.entries(ROLE).map(([k, v]) => [v, k.toLowerCase()]));
type V3 = [number, number, number];

export interface Seen {
  t: number;
  what: string;
}
/** A drop with what the page saw when it opened. */
export interface Kept extends Drop {
  act: string;
  goal: string;
  where: { x: number; y: number; z: number; yaw: number; pitch: number; ship: boolean; hp: number };
  near: number;
}

export const monkey = (host: Host) => {
  let steps: Step[] = [];
  let k = 0;
  let t0 = 0;
  let from = 0;
  let to = 0;
  /** --orbit: where the trip is, the heights [game seconds, metres, pitch] four times a second, the heights still to picture. */
  let trip: Trip | undefined;
  let heights: [number, number, number][] = [];
  let peeks: number[] = [];
  let timer = 0;
  let done: (() => void) | undefined;
  let rec: Rec | undefined;
  let det = new Detector();
  let seen = 0;
  let fresh: Kept[] = [];
  const kept: Kept[] = [];
  const log: Seen[] = [];
  const held = new Set<string>();
  let fire = false;
  let spun = -1;
  let wasRide = false;
  let stuck = 0;
  const hacks = () => host.room() as unknown as Hacks;
  const now = () => (host.room().ticks - t0) / TICK_HZ;
  const note = (what: string) => log.push({ t: +now().toFixed(2), what });

  const key = (code: string, down: boolean) => {
    if (down === held.has(code)) {
      return;
    }
    if (down) {
      held.add(code);
    } else {
      held.delete(code);
    }
    document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  };
  const button = (down: boolean) => {
    if (down !== fire) {
      fire = down;
      document.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: 0 }));
    }
  };
  const move = (dyaw: number, dpitch: number) =>
    document.dispatchEvent(
      new MouseEvent('mousemove', { movementX: -dyaw / SENS, movementY: -dpitch / SENS }),
    );
  /** Turns the look toward yaw and pitch at most `rate` rad/s (half the gap a tick, as perf.ts's look()). */
  const aim = (s: PlayerState, yaw: number, pitch: number, rate = 6) => {
    const cap = rate * 0.016;
    const dy = Math.max(-cap, Math.min(cap, wrapPi(yaw - s.yaw) * 0.5));
    const p = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    const dp = Math.max(-cap, Math.min(cap, (p - s.pitch) * 0.5));
    if (Math.abs(dy) > 1e-4 || Math.abs(dp) > 1e-4) {
      move(dy, dp);
    }
  };
  const yawTo = (s: PlayerState, c: V3) => Math.atan2(-(c[0] - s.x), -(c[2] - s.z));
  const pitchTo = (s: PlayerState, c: V3) =>
    Math.atan2(c[1] - s.y - 1.4, Math.hypot(c[0] - s.x, c[2] - s.z));
  const at = (p: Who): V3 => [p.state.x, p.state.y + 1.2, p.state.z];
  const up = (p: Who) => !p.state.down;

  /** The middle of the closest two foes who are up: where the fight is. */
  const fight = (me: Who): V3 | undefined => {
    const all = hacks()
      .players()
      .filter(p => p !== me && up(p));
    let best: V3 | undefined;
    let d = Infinity;
    for (const a of all) {
      for (const b of all) {
        if (a.info.team < b.info.team) {
          const g = Math.hypot(a.state.x - b.state.x, a.state.z - b.state.z);
          if (g < d) {
            d = g;
            best = [
              (a.state.x + b.state.x) / 2,
              (a.state.y + b.state.y) / 2,
              (a.state.z + b.state.z) / 2,
            ];
          }
        }
      }
    }
    return best;
  };
  /** The highest runner who is up, when he stands above the own player. */
  const high = (me: Who): V3 | undefined => {
    const top = hacks()
      .players()
      .filter(p => p !== me && up(p))
      .sort((a, b) => b.state.y - a.state.y)[0];
    return top && top.state.y > me.state.y + 2 ? at(top) : undefined;
  };
  const foe = (me: Who): Who | undefined =>
    hacks()
      .players()
      .filter(p => p.info.team !== me.info.team && up(p))
      .sort(
        (a, b) =>
          Math.hypot(a.state.x - me.state.x, a.state.z - me.state.z) -
          Math.hypot(b.state.x - me.state.x, b.state.z - me.state.z),
      )[0];
  const ship = (me: Who): Rover | undefined =>
    hacks()
      .rovers.filter(r => r.ship && !r.wreck && (r.driver === NOBODY || r.driver === me.info.id))
      .sort(
        (a, b) =>
          Math.hypot(a.x - me.state.x, a.z - me.state.z) -
          Math.hypot(b.x - me.state.x, b.z - me.state.z),
      )[0];
  let route: NavStep[] = [];
  let routed = -Infinity;
  let routeGoal: V3 = [0, 0, 0];
  /** The next point on the way to `goal`: the path is sought again each second or when the goal moves 5 m. */
  const wayTo = (me: Who, goal: V3): V3 => {
    const s = me.state;
    const w = host.room().world;
    const t = performance.now();
    if (t - routed > 1000 || Math.hypot(goal[0] - routeGoal[0], goal[2] - routeGoal[2]) > 5) {
      route = path(navOf(w, true), w, [s.x, s.y, s.z], goal);
      routed = t;
      routeGoal = goal;
    }
    while (route.length > 1 && Math.hypot(route[0].to[0] - s.x, route[0].to[2] - s.z) < 1.5) {
      route.shift();
    }
    return route[0]?.to ?? goal;
  };
  /** Where the step's goal is now. */
  const goalAt = (me: Who, st: Step): V3 => {
    const s = me.state;
    const roam: V3 = [s.x - Math.sin(st.r[3] * TAU) * 60, s.y, s.z - Math.cos(st.r[3] * TAU) * 60];
    if (st.goal === 'ship') {
      const r = ship(me);
      return r ? [r.x, r.y, r.z] : roam;
    }
    if (st.goal === 'high') {
      return high(me) ?? fight(me) ?? host.goal?.() ?? roam;
    }
    return st.goal === 'roam' ? roam : (fight(me) ?? host.goal?.() ?? roam);
  };

  /** One tick of the step under way: the keys and buttons it holds, where it looks. */
  const play = (me: Who, st: Step, u: number) => {
    const s = me.state;
    const ride = s.mode === MODE.RIDE;
    const want = new Set<string>();
    const pulse = (period: number, len = 0.12) => u % period < len;
    let shoot = false;
    const goal = goalAt(me, st);
    // On foot the way there is the bots' own (nav.ts path()), round the walls and through the doors.
    const next = ride ? goal : wayTo(me, goal);
    const [r0, r1, r2] = st.r;
    let act: string = st.act;
    // The goal decides the seat: a ship goal boards first; any other leaves the ship.
    if (st.goal === 'ship' && !ride && act !== 'leave') {
      act = 'board';
    } else if (st.goal !== 'ship' && ride) {
      act = 'leave';
    }
    if (trip) {
      trip = ride ? heading(trip, s.y, now()) : { way: 'up', since: now() };
      if (ride && trip.way !== 'stay') {
        act = trip.way === 'up' ? 'climb' : 'dive';
      } else if (ride && act === 'leave') {
        act = 'fly';
      }
    }
    const speed = Math.hypot(s.vx, s.vz);
    stuck = speed < 1 ? stuck + 1 : 0;
    const target = foe(me);
    const aimFoe = () => {
      if (target) {
        aim(s, yawTo(s, at(target)), pitchTo(s, at(target)), 8);
      } else {
        aim(s, yawTo(s, next), 0);
      }
    };
    switch (act) {
      case 'seek':
      case 'board': {
        aim(s, yawTo(s, next) + (r0 - 0.5) * 0.3, (r1 - 0.5) * 0.6);
        want.add('KeyW').add('ShiftLeft');
        // Over what blocks the way: a jump, the climb takes the rest.
        if (stuck > 20 || pulse(1 + r2 * 3)) {
          want.add('Space');
        }
        if (
          act === 'board' &&
          Math.hypot(goal[0] - s.x, goal[2] - s.z) < SHIP.ENTER_R - 1 &&
          pulse(0.5)
        ) {
          want.add('KeyE');
        }
        break;
      }
      case 'strafe':
        aimFoe();
        want.add(r0 < 0.5 ? 'KeyA' : 'KeyD');
        if (r1 < 0.5) {
          want.add('KeyW');
        }
        shoot = true;
        break;
      case 'jump':
        aim(s, yawTo(s, next) + (r0 - 0.5) * 0.5, (r1 - 0.5) * 0.8);
        want.add('KeyW').add('ShiftLeft');
        if (pulse(0.6)) {
          want.add('Space');
        }
        break;
      case 'slide':
        aim(s, yawTo(s, next), -0.2);
        want.add('KeyW').add('ShiftLeft');
        // Sprinting first, then the crouch: a slide.
        if (u % 1.4 > 0.6) {
          want.add('KeyC');
        }
        break;
      case 'dash':
        aim(s, yawTo(s, next), 0);
        want.add(['KeyW', 'KeyA', 'KeyD', 'KeyS'][Math.floor(r0 * 4)]);
        if (pulse(0.8)) {
          want.add('KeyQ');
        }
        break;
      case 'look': {
        // Round, up to the sky and down to the feet.
        const rate = (r0 - 0.5) * 8;
        move(rate * 0.016, 0);
        aim(s, s.yaw, Math.sin(u * (1 + r2 * 2)) * MAX_PITCH * (0.5 + r1 / 2), 4);
        break;
      }
      case 'fire':
        aimFoe();
        shoot = true;
        if (r1 < 0.3 && pulse(0.9)) {
          want.add('KeyG');
        }
        break;
      case 'switch':
        if (spun !== st.i) {
          spun = st.i;
          if (r0 < 0.5) {
            host.canvas()?.dispatchEvent(
              new WheelEvent('wheel', {
                deltaY: r1 < 0.5 ? 100 : -100,
                bubbles: true,
                composed: true,
              }),
            );
          } else {
            const digit = `Digit${1 + Math.floor(r1 * 4)}`;
            key(digit, true);
            key(digit, false);
          }
          note('switch');
        }
        aimFoe();
        shoot = u > 0.6;
        break;
      case 'fly':
        aim(s, yawTo(s, goal) + (r0 - 0.5) * 1.5, (r1 - 0.5) * 0.6, 2);
        want.add('KeyW');
        if (r2 < 0.5) {
          want.add('ShiftLeft');
        }
        break;
      case 'climb':
        aim(s, s.yaw + (r0 - 0.5) * 0.5, 0.5 + r1 * 0.5, 2);
        want.add('KeyW').add('Space');
        break;
      case 'dive':
        aim(s, yawTo(s, goal), -0.4 - r1 * 0.6, 2);
        want.add('KeyW').add('KeyC');
        break;
      case 'turn':
        move((r0 - 0.5) * 4 * 0.016, 0);
        aim(s, s.yaw, (r1 - 0.5) * 1.6, 3);
        if (r2 < 0.5) {
          want.add('KeyW');
        }
        break;
      case 'leave':
        if (ride && pulse(0.5)) {
          want.add('KeyE');
        }
        break;
    }
    if (ride && act === 'fire' && r2 < 0.5) {
      want.add('KeyW');
    }
    for (const c of [...held]) {
      if (!want.has(c)) {
        key(c, false);
      }
    }
    for (const c of want) {
      key(c, true);
    }
    button(shoot);
  };

  /** What happened: the downs (harm), the blasts near the own player, his seat. */
  const watch = () => {
    const h = hacks();
    const harm = h.harm.bind(h);
    h.harm = (foe: Who, ...a: unknown[]) => {
      const down = harm(foe, ...a);
      if (down && timer) {
        const me = host.human();
        const by = a[1] as Who | undefined;
        const whose =
          foe === me
            ? 'own death'
            : `${foe.info.team === me?.info.team ? 'ally' : 'foe'} ${ROLES[foe.info.role]} down`;
        note(by && by === me ? `${whose} (own kill)` : whose);
      }
      return down;
    };
    const boom = h.boom.bind(h);
    h.boom = (c: [number, number, number], ...a: unknown[]) => {
      const me = host.human();
      if (timer && me) {
        note(
          `blast ${Math.round(Math.hypot(c[0] - me.state.x, c[1] - me.state.y, c[2] - me.state.z))} m`,
        );
      }
      return boom(c, ...a);
    };
  };

  /** Feeds the frames recorded since the last tick to the detector. */
  const detect = () => {
    if (!rec) {
      return;
    }
    for (; seen < rec.at.length; seen++) {
      if (!seen) {
        continue;
      }
      const d = det.push(
        seen,
        rec.at[seen] - rec.at[seen - 1],
        rec.at[seen],
        rec.game?.[seen] ?? 0,
        rec.step?.[seen] ?? -1,
      );
      const me = host.human();
      if (d && me) {
        const s = me.state;
        const st = steps[Math.max(0, d.step)];
        const k: Kept = {
          ...d,
          act: st?.act ?? '',
          goal: st?.goal ?? '',
          where: {
            x: +s.x.toFixed(1),
            y: +s.y.toFixed(1),
            z: +s.z.toFixed(1),
            yaw: +s.yaw.toFixed(2),
            pitch: +s.pitch.toFixed(2),
            ship: s.mode === MODE.RIDE,
            hp: s.down ? 0 : s.hp,
          },
          near: hacks()
            .players()
            .filter(p => p !== me && up(p) && Math.hypot(p.state.x - s.x, p.state.z - s.z) < 30)
            .length,
        };
        kept.push(k);
        fresh.push(k);
      }
    }
  };

  const tick = () => {
    const me = host.human();
    const t = now();
    k = stepAt(steps, t, k);
    probe.step = k;
    if (!rec && t >= from && t < to) {
      rec = newRec();
      probe.rec = rec;
    }
    if (me) {
      const ride = me.state.mode === MODE.RIDE;
      if (trip && t - (heights.at(-1)?.[0] ?? -1) >= 0.25) {
        heights.push([+t.toFixed(2), Math.round(me.state.y), +me.state.pitch.toFixed(2)]);
      }
      if (ride !== wasRide) {
        note(ride ? 'boarded' : 'left the ship');
        wasRide = ride;
      }
      if (me.state.down) {
        // Down: nothing held, the game respawns him.
        for (const c of [...held]) {
          key(c, false);
        }
        button(false);
      } else {
        play(me, steps[k], t - steps[k].t);
      }
    }
    detect();
    if (t >= to) {
      finish();
    }
  };

  const finish = () => {
    clearInterval(timer);
    timer = 0;
    for (const c of [...held]) {
      key(c, false);
    }
    button(false);
    probe.rec = undefined;
    probe.clock = undefined;
    done?.();
  };

  let watched = false;
  return {
    /** Plays `seed` for `secs` s, recording from `from` to `to` (game seconds); ships when the map has them. */
    monkey: (o: {
      seed: number;
      secs: number;
      from?: number;
      to?: number;
      capped?: boolean;
      orbit?: boolean;
    }) => {
      if (!watched) {
        watch();
        watched = true;
      }
      const ships = hacks().rovers.some(r => r.ship);
      if (o.orbit && !ships) {
        throw new Error('--orbit wants a map with ships');
      }
      steps = plan(o.seed, o.secs, ships, o.orbit);
      trip = o.orbit ? { way: 'up', since: 0 } : undefined;
      heights = [];
      peeks = o.orbit ? [700, 500, 400, 330] : [];
      [k, seen, rec, fresh, det] = [0, 0, undefined, [], new Detector(!!o.capped)];
      kept.length = log.length = 0;
      from = o.from ?? 0;
      to = o.to ?? o.secs;
      t0 = host.room().ticks;
      probe.clock = now;
      timer = window.setInterval(tick, 16);
      return { steps: steps.length, ships };
    },
    /**
     * The drops opened since the last call, waiting up to 500 ms for one. When some come back the
     * harness may take a screenshot: no frame is judged until it calls shot().
     */
    poll: async () => {
      const end = performance.now() + 500;
      const peek = () => {
        const [, y, pitch] = heights.at(-1) ?? [0, 0, 0];
        return trip?.way === 'down' && pitch < -0.35 && y < peeks[0];
      };
      while (!fresh.length && !peek() && timer && performance.now() < end) {
        await new Promise(r => setTimeout(r, 25));
      }
      // --orbit: a picture of the moon on the first way down past each height, the proof it was in view.
      const high = peek() ? heights.at(-1)![1] : undefined;
      if (high !== undefined) {
        peeks.shift();
      }
      const out = fresh;
      fresh = [];
      if (out.length || high !== undefined) {
        det.hold(performance.now());
      }
      return { fresh: out.map(d => ({ id: d.id, t: d.t })), done: !timer, t: now(), high };
    },
    /** The harness is done with the drops of the last poll, a screenshot taken or not: judge again. */
    shot: (taken: boolean) => det.release(performance.now(), taken),
    /** The run's drops, events and frame columns, once it is over. */
    end: async () => {
      await new Promise<void>(r => (timer ? (done = r) : r()));
      await settled();
      const r = rec ?? newRec();
      return {
        drops: kept,
        log,
        quiets: det.quiets,
        heights,
        steps: steps.map(s => ({ t: +s.t.toFixed(2), act: s.act, goal: s.goal })),
        cols: { at: r.at, cpu: r.cpu, gpu: r.gpu, game: r.game ?? [], step: r.step ?? [] },
      };
    },
  };
};
