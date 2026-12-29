// The perf page of the tactics view (scripts/perf/monkey-rts.mjs, `--monkey --game tactics`; the
// user, 2026-12-23: `--game tactics` on perf.html measured the first-person view, not the RTS). It
// mounts the match the title page's Battle opens (rts/mount.ts, bots on both sides) and plays the
// commander with a seeded plan (perf-rts-plan.ts) through the page's own input path: mouse moves,
// buttons and the wheel on the window, KeyboardEvent.code keys, as a player's hands give them.
// The probe (perf-probe.ts, imported by mount.ts) counts the frames and the GPU time as on perf.html,
// and the drops are found by the same Detector. The window.perf has the FPS page's monkey calls
// (begin, monkey, monkeyPoll, monkeyShot, monkeyEnd), so that monkey.mjs drives both alike.
import { newRec, probe, settled } from './perf-probe';
import type { Rec } from './perf-probe';
import { Detector, rngOf, stepAt } from './perf-monkey-plan';
import { rtsPlan } from './perf-rts-plan';
import type { RtsStep } from './perf-rts-plan';
import { mountTactics } from './rts/mount';
import { SIDEBAR_W } from './rts/skin';
import type { Rts } from './rts/camera';
import type { GameExtras } from '../src/shared/tactics/match';
import type { PlayerState } from '../src/shared/types';

const q = new URLSearchParams(location.search);
const seeded = Number(q.get('seed') ?? 0);
// The client's own random effects follow the seed too, as on perf.html: a replay sees the same.
Math.random = rngOf(seeded ^ 0x5eed);

/**
 * The recording the monkey holds. The page's own readout (rts/panels.ts createReadout) takes
 * probe.rec for 130 ms each second to count the last frame's draws, and leaves it empty: it would
 * cut the monkey's recording to a few frames. While the monkey holds one, those writes are dropped.
 */
let recording: Rec | undefined;
let own: Rec | undefined;
Object.defineProperty(probe, 'rec', {
  get: () => recording ?? own,
  set: (r: Rec | undefined) => {
    own = r;
  },
});

const match = mountTactics(document.body, {
  ...(q.has('map') ? { map: q.get('map')! } : {}),
  seed: seeded,
  // ?pacing=1 (the monkey's default, under vsync) leaves the game's pacing on, as perf.ts does.
  // mount.ts spreads `game` into tinyFps()'s options, which read `pacing`; GameExtras does not name it.
  // auto off: the harness measures fixed settings (src/client/auto/).
  game: { pacing: q.get('pacing') === '1', auto: false } as GameExtras,
});

interface Squad {
  team: number;
  ids: number[];
}
interface Side {
  squads(): Squad[];
  team(): number;
  alive(id: number): PlayerState | undefined;
  sees(team: number, id: number): boolean;
}
interface Control {
  cursor(): { at: [number, number] };
  selected(): unknown[];
}
interface Debug {
  cam: Rts;
  side: Side;
  control: Control;
  overhead(): boolean;
  screen(x: number, y: number, z: number): [number, number] | undefined;
  crowd(): { x: number; z: number; n: number };
}
const rts = match.debug as unknown as Debug;

const TAU = 2 * Math.PI;
/** Where a click may land (CSS pixels): clear of the sidebar, the squads' strip and the command bar. */
const field = () => ({ x0: 40, y0: 50, x1: innerWidth - SIDEBAR_W - 40, y1: innerHeight - 200 });
/** The hero's keys, a set at a time: the way he goes, a jump, a slide. */
const HERO_KEYS = [
  ['KeyW'],
  ['KeyW', 'KeyD'],
  ['KeyW', 'Space'],
  ['KeyW', 'KeyA'],
  ['KeyW', 'ShiftLeft'],
  ['KeyS'],
];
/** Seconds between two tries of Tab while the hero is down, and those a switch's longest frame is looked for in. */
const TAB_RETRY = 0.5;
const TAB_SECS = 1;
const ORDER_KEYS = ['KeyH', 'KeyS', 'KeyC', 'KeyX', 'KeyF', 'KeyV', 'KeyG'];

interface Seen {
  t: number;
  what: string;
}
interface Kept {
  id: number;
  t: number;
  step: number;
  act: string;
  goal: string;
  where: { x: number; y: number; z: number; yaw: number; pitch: number; ship: boolean; hp: number };
  near: number;
  [k: string]: unknown;
}

const monkey = () => {
  let steps: RtsStep[] = [];
  let k = 0;
  let t0 = 0;
  let from = 0;
  let to = 0;
  let timer = 0;
  let done: (() => void) | undefined;
  let rec: Rec | undefined;
  let det = new Detector();
  let seen = 0;
  let fresh: Kept[] = [];
  const kept: Kept[] = [];
  const log: Seen[] = [];
  /** The switches of view: when, and into the hero's eyes or back. */
  const tabs: { t: number; hero: boolean }[] = [];
  const held = new Set<string>();
  /** The mouse buttons held (bit 1 left, 2 right) and the step's own state, cleared when the step changes. */
  let buttons = 0;
  let mem: { i: number; phase: number; a?: [number, number]; b?: [number, number] } = {
    i: -1,
    phase: 0,
  };
  const now = () => (performance.now() - t0) / 1000;
  const note = (what: string) => log.push({ t: +now().toFixed(2), what });

  const key = (code: string, down: boolean, shift = false) => {
    if (down === held.has(code)) {
      return;
    }
    if (down) {
      held.add(code);
    } else {
      held.delete(code);
    }
    // On the document: the hero's own keys are heard there (input.ts), the commander's on the window.
    document.dispatchEvent(
      new KeyboardEvent(down ? 'keydown' : 'keyup', { code, shiftKey: shift, bubbles: true }),
    );
  };
  const tap = (code: string, shift = false) => {
    key(code, true, shift);
    key(code, false, shift);
  };
  /** Tab, noted when the view did switch (not into a hero who is down). */
  const tab = () => {
    const was = rts.overhead();
    tap('Tab');
    if (rts.overhead() !== was) {
      tabs.push({ t: now(), hero: was });
      note(was ? 'Tab to hero' : 'Tab back');
    }
  };
  /** The hero's trigger and look, as his player's mouse gives them. */
  const trigger = (down: boolean) => {
    if (down !== firing) {
      firing = down;
      document.dispatchEvent(
        new MouseEvent(down ? 'mousedown' : 'mouseup', { button: 0, bubbles: true }),
      );
    }
  };
  let firing = false;
  /** A mouse event at (x, y); a move carries the cursor's travel, as the locked pointer gives it. */
  const mouse = (type: string, x: number, y: number, button = 0) => {
    const [cx, cy] = rts.control.cursor().at;
    window.dispatchEvent(
      new MouseEvent(type, {
        clientX: x,
        clientY: y,
        button,
        buttons: type === 'mouseup' ? 0 : buttons,
        movementX: type === 'mousemove' ? x - cx : 0,
        movementY: type === 'mousemove' ? y - cy : 0,
        bubbles: true,
        cancelable: true,
      }),
    );
  };
  const press = (x: number, y: number, button: number) => {
    buttons = 1 << (button === 2 ? 1 : button);
    mouse('mousedown', x, y, button);
  };
  const release = (x: number, y: number, button: number) => {
    mouse('mouseup', x, y, button);
    buttons = 0;
  };
  /** Moves the cursor toward (x, y) by at most `px`; whether it is there. */
  const glide = (x: number, y: number, px: number): boolean => {
    const [cx, cy] = rts.control.cursor().at;
    const d = Math.hypot(x - cx, y - cy);
    if (d <= px) {
      mouse('mousemove', x, y);
      return true;
    }
    mouse('mousemove', cx + ((x - cx) * px) / d, cy + ((y - cy) * px) / d);
    return false;
  };
  const wheel = (deltaY: number) =>
    window.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
  const clamp = ([x, y]: [number, number]): [number, number] => {
    const f = field();
    return [Math.max(f.x0, Math.min(f.x1, x)), Math.max(f.y0, Math.min(f.y1, y))];
  };
  /** A point of the field from two draws in [0, 1). */
  const spot = (u: number, v: number): [number, number] => {
    const f = field();
    return [f.x0 + u * (f.x1 - f.x0), f.y0 + v * (f.y1 - f.y0)];
  };

  const team = () => rts.side.team();
  const mine = () => rts.side.squads().filter(s => s.team === team());
  /** The runners of `side` (ours when `own`) who are up and seen, as screen points. */
  const runners = (own: boolean) => {
    const out: { id: number; at: [number, number]; d: number }[] = [];
    const me = team();
    const f = field();
    for (const sq of rts.side.squads()) {
      if ((sq.team === me) !== own) {
        continue;
      }
      for (const id of sq.ids) {
        const p = rts.side.sees(me, id) ? rts.side.alive(id) : undefined;
        const s = p && rts.screen(p.x, p.y, p.z);
        if (s && s[0] > f.x0 && s[0] < f.x1 && s[1] > f.y0 && s[1] < f.y1) {
          out.push({ id, at: s, d: 0 });
        }
      }
    }
    return out;
  };
  /** Where the goal is on the ground. */
  const goalAt = (st: RtsStep): { x: number; z: number } => {
    const cam = rts.cam;
    if (st.goal === 'roam') {
      return {
        x: cam.x - Math.sin(st.r[3] * TAU) * 80,
        z: cam.z - Math.cos(st.r[3] * TAU) * 80,
      };
    }
    const c = rts.crowd();
    return c.n ? c : cam;
  };

  /** One tick of the step under way: the keys, buttons and cursor it moves. */
  const play = (st: RtsStep, u: number) => {
    if (mem.i !== st.i) {
      // A step that ends early lets go of what it held.
      for (const c of [...held]) {
        key(c, false);
      }
      if (buttons) {
        const [cx, cy] = rts.control.cursor().at;
        release(cx, cy, buttons === 2 ? 2 : 0);
      }
      trigger(false);
      // Out of the hero's eyes at the end of his step (his death may have left them already).
      if (!rts.overhead()) {
        tab();
      }
      mem = { i: st.i, phase: 0 };
    }
    const want = new Set<string>();
    const [r0, r1, r2] = st.r;
    const [cx, cy] = rts.control.cursor().at;
    const f = field();
    switch (st.act) {
      case 'pan': {
        // The arrows toward the goal, as the camera sees it: its screen place against the view's middle.
        const g = goalAt(st);
        const s = rts.screen(g.x, rts.cam.y, g.z);
        const [mx, my] = [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2];
        if (!s || Math.abs(s[0] - mx) > 40) {
          want.add(s && s[0] < mx ? 'ArrowLeft' : 'ArrowRight');
        }
        if (!s || Math.abs(s[1] - my) > 40) {
          want.add(s && s[1] > my ? 'ArrowDown' : 'ArrowUp');
        }
        break;
      }
      case 'edge': {
        // The cursor on a window edge (the corners too): the view scrolls.
        const to: [number, number] = [
          r0 < 0.33 ? 1 : r0 < 0.66 ? innerWidth - SIDEBAR_W - 2 : cx,
          r1 < 0.33 ? 1 : r1 < 0.66 ? innerHeight - 2 : cy,
        ];
        glide(to[0], to[1], 60);
        break;
      }
      case 'zoom':
        // A few notches in or out, then the other way.
        if (u % 0.25 < 0.016) {
          wheel((u < st.dur / 2 ? 1 : -1) * (r0 < 0.5 ? 100 : -100));
          if (mem.phase++ === 0) {
            note(r0 < 0.5 ? 'zoom out' : 'zoom in');
          }
        }
        break;
      case 'turn':
        if (r2 < 0.5) {
          want.add(r0 < 0.5 ? 'KeyQ' : 'KeyE');
        } else if (mem.phase === 0) {
          // A right drag turns and tilts the view (no squad selected) or sets a move's facing.
          mem.phase = 1;
          press(cx, cy, 2);
        } else if (u < st.dur - 0.1) {
          mouse('mousemove', cx + (r0 - 0.5) * 20, cy + (r1 - 0.5) * 6);
        } else if (mem.phase === 1) {
          mem.phase = 2;
          release(cx, cy, 2);
        }
        break;
      case 'select': {
        if (mem.phase) {
          break;
        }
        const own = runners(true);
        if (r0 < 0.6 && own.length) {
          // A click on one of ours.
          const m = own[Math.floor(r1 * own.length)].at;
          if (glide(m[0], m[1], 200)) {
            mem.phase = 1;
            press(m[0], m[1], 0);
            release(m[0], m[1], 0);
            note('select click');
          }
        } else {
          mem.phase = 1;
          const sq = mine();
          tap(
            sq.length && r1 < 0.8
              ? `Digit${1 + Math.floor(r2 * Math.min(4, sq.length))}`
              : 'Digit0',
          );
          note('select key');
        }
        break;
      }
      case 'box': {
        // A left drag over a stretch of the field: the squads with fighters in it are selected.
        if (mem.phase === 0) {
          const a = spot(0.15 + r0 * 0.4, 0.15 + r1 * 0.4);
          if (glide(a[0], a[1], 200)) {
            mem.phase = 1;
            mem.a = a;
            mem.b = spot(0.55 + r2 * 0.4, 0.55 + st.r[3] * 0.4);
            press(a[0], a[1], 0);
          }
        } else if (mem.phase === 1) {
          if (glide(mem.b![0], mem.b![1], 30)) {
            mem.phase = 2;
          }
        } else if (mem.phase === 2) {
          mem.phase = 3;
          release(mem.b![0], mem.b![1], 0);
          note('select box');
        }
        break;
      }
      case 'move':
      case 'attack': {
        if (mem.phase) {
          break;
        }
        if (!rts.control.selected().length) {
          mem.phase = 1;
          tap('Digit0');
          break;
        }
        const foes = st.act === 'attack' ? runners(false) : [];
        // Attack: a click on a foe in view (none: on the ground); move: on the ground.
        const at = foes.length ? foes[Math.floor(r1 * foes.length)].at : clamp(spot(r0, r1));
        if (glide(at[0], at[1], 200)) {
          mem.phase = 1;
          press(at[0], at[1], 2);
          release(at[0], at[1], 2);
          note(foes.length ? 'attack order' : 'move order');
        }
        break;
      }
      case 'order':
        if (!mem.phase) {
          mem.phase = 1;
          if (!rts.control.selected().length) {
            tap('Digit0');
          }
          const code = ORDER_KEYS[Math.floor(r0 * ORDER_KEYS.length)];
          tap(code);
          note(`order ${code.slice(3)}`);
        }
        break;
      case 'buy':
        if (!mem.phase) {
          mem.phase = 1;
          tap(`Digit${1 + Math.floor(r1 * 3)}`, true);
          note('recruit');
        }
        break;
      case 'hero': {
        // Tab, again while the hero is down; then he runs, looks round and fires in bursts.
        if (rts.overhead()) {
          trigger(false);
          if (!tabs.some(s => s.hero && s.t >= st.t) && u >= mem.phase * TAB_RETRY) {
            mem.phase++;
            tab();
          }
          break;
        }
        const beat = Math.floor(u / 0.8);
        HERO_KEYS[Math.floor(((r0 + beat * 0.37) % 1) * HERO_KEYS.length)].forEach(c =>
          want.add(c),
        );
        document.dispatchEvent(
          new MouseEvent('mousemove', {
            movementX: 14 * Math.sin(u * (1 + r1) + r2 * TAU),
            movementY: 2 * Math.sin(u * 2.3 + st.r[3] * TAU),
            bubbles: true,
          }),
        );
        trigger(u % 1.2 < 0.7);
        break;
      }
    }
    for (const c of [...held]) {
      // tap() lets go of its own: what is held here is a step's.
      if (!want.has(c)) {
        key(c, false);
      }
    }
    for (const c of want) {
      key(c, true);
    }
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
      if (d) {
        const cam = rts.cam;
        const st = steps[Math.max(0, d.step)];
        const k: Kept = {
          ...d,
          act: st?.act ?? '',
          goal: st?.goal ?? '',
          // The camera in the place of the player: the point looked at, the height, the turn and tilt.
          where: {
            x: +cam.x.toFixed(1),
            y: +cam.h.toFixed(1),
            z: +cam.z.toFixed(1),
            yaw: +cam.yaw.toFixed(2),
            pitch: +(cam.pitch ?? 0).toFixed(2),
            ship: false,
            hp: 1,
          },
          // Runners within 30 m of the point looked at.
          near: [...rts.side.squads()].reduce(
            (n, sq) =>
              n +
              sq.ids.filter(id => {
                const p = rts.side.alive(id);
                return p && Math.hypot(p.x - cam.x, p.z - cam.z) < 30;
              }).length,
            0,
          ),
        };
        kept.push(k);
        fresh.push(k);
      }
    }
  };

  const tick = () => {
    const t = now();
    k = stepAt(steps, t, k);
    probe.step = k;
    if (!rec && t >= from && t < to) {
      rec = newRec();
      recording = rec;
    }
    play(steps[k], t - steps[k].t);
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
    trigger(false);
    recording = undefined;
    probe.clock = undefined;
    done?.();
  };

  return {
    /** Plays `seed` for `secs` s, recording from `from` to `to`. */
    monkey: (o: { seed: number; secs: number; from?: number; to?: number; capped?: boolean }) => {
      steps = rtsPlan(o.seed, o.secs);
      [k, seen, rec, fresh, det] = [0, 0, undefined, [], new Detector(!!o.capped)];
      kept.length = log.length = tabs.length = 0;
      from = o.from ?? 0;
      to = o.to ?? o.secs;
      t0 = performance.now();
      probe.clock = now;
      timer = window.setInterval(tick, 16);
      return { steps: steps.length, ships: false };
    },
    /** The drops opened since the last call, waiting up to 500 ms for one (as the FPS page's). */
    poll: async () => {
      const end = performance.now() + 500;
      while (!fresh.length && timer && performance.now() < end) {
        await new Promise(r => setTimeout(r, 25));
      }
      const out = fresh;
      fresh = [];
      if (out.length) {
        det.hold(performance.now());
      }
      return { fresh: out.map(d => ({ id: d.id, t: d.t })), done: !timer, t: now() };
    },
    /** The harness is done with the drops of the last poll, a screenshot taken or not: judge again. */
    shot: (taken: boolean) => det.release(performance.now(), taken),
    end: async () => {
      await new Promise<void>(r => (timer ? (done = r) : r()));
      await settled();
      const r = rec ?? newRec();
      return {
        drops: kept,
        log,
        // Each switch recorded, and the longest frame of the second after it.
        tabs: tabs
          .filter(s => s.t >= from)
          .map(s => ({
            t: +s.t.toFixed(2),
            hero: s.hero,
            ms: +r.at
              .reduce(
                (m, at, i) =>
                  i && (r.game?.[i] ?? 0) >= s.t && (r.game?.[i] ?? 0) < s.t + TAB_SECS
                    ? Math.max(m, at - r.at[i - 1])
                    : m,
                0,
              )
              .toFixed(1),
          })),
        quiets: det.quiets,
        steps: steps.map(s => ({ t: +s.t.toFixed(2), act: s.act, goal: s.goal })),
        cols: { at: r.at, cpu: r.cpu, gpu: r.gpu, game: r.game ?? [], step: r.step ?? [] },
        paused: r.paused,
      };
    },
  };
};

const run = monkey();
(window as unknown as { perf: unknown }).perf = {
  /** The match is up and draws. */
  begin: async () => {
    await match.ready;
    while (probe.drawn < 100) {
      await new Promise(r => setTimeout(r, 100));
    }
    return { ms: 0, timer: probe.timer, map: q.get('map'), id: 0 };
  },
  /** Where the start stands (for a hang): the lock, the frames drawn, the timer query. */
  state: () => ({
    lock: !!probe.lock,
    drawn: probe.drawn,
    timer: probe.timer,
    rec: probe.rec?.at.length ?? -1,
    paused: probe.rec?.paused ?? -1,
  }),
  monkey: run.monkey,
  monkeyPoll: run.poll,
  monkeyShot: run.shot,
  monkeyEnd: run.end,
};
document.title = 'READY';
