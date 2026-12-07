// What the rocket launcher's volleys look like: the rockets and their flames and smoke, the grenades,
// the flash at the barrels and the explosions. The tracer owns it (beams/tracer.ts). No DOM, no GL.
import { BOUNCER } from '../../shared/rocket/constants';
import { rocketOf } from '../../shared/rocket/shells';
import type { Orb } from '../beams';
import { LIGHT } from '../render/lights';
import type { Light } from '../render/lights';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { BALL, CAN, FLAME, FLASH, KIND, TRAIL, WISP } from './constants';
import { createPuffs } from './puffs';
import type { Puffs } from './puffs';
import { drawGrenade, drawRocket, grown, tailOf, tumble } from './shells';
import type { Tumble } from './shells';
import { LEHMER, lehmer } from '../../shared/maths/rng';

/** One in flight, kept from frame to frame by its Orb.key. */
interface Shell extends Tumble {
  orb: Orb;
  /** Where its smoke has got to, the speed and the way it went at the last frame, m/s. */
  from: Vec3;
  v: Vec3;
  /** How far it has flown, metres. */
  gone: number;
}
interface Flash {
  p: Vec3;
  d: Vec3;
  age: number;
  own: boolean;
}

export interface RocketFx {
  /** The clock the puffs are aged by, seconds, and their store: what the renderer draws. */
  time(): number;
  puffs: Puffs;
  /** Moves the clock on and drops what is over. */
  update(dt: number): void;
  /** The balls in flight this frame, of any weapon: the launcher's leave their smoke. */
  fly(orbs: Orb[]): void;
  /** Where grenades bounced since the last fly(), and how hard (m/s). */
  bounced(): [Vec3, number][];
  /** A volley leaves the barrels at `p` along `d`; the `own` flash stays on its muzzle (mount()). */
  launch(p: Vec3, d: Vec3, own: boolean): void;
  mount(p: Vec3): void;
  explode(p: Vec3): void;
  /** The rockets and the grenades, lit as the bodies are. */
  solids(out: Out): void;
  lights(seen: Vec3): Light[];
}

/** A bounce slower than this (m/s across the face) makes no sound. */
const SOFT = 1.5;
/** How far off (m) the own rocket's smoke is as thick as another's. */
const CLEARED = 10;
/** Rockets, then explosions, that light what is round them: each light costs every pixel it reaches. */
const LIT = [2, 2];

const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lamp = (p: Vec3, range: number, k: number): Light => ({
  kind: LIGHT.POINT,
  p,
  d: [0, -1, 0],
  cone: 0,
  range,
  color: [1.8 * k, 0.75 * k, 0.22 * k],
  shadow: false,
});

export const createRocketFx = (): RocketFx => {
  const puffs = createPuffs();
  const shells = new Map<number, Shell>();
  let flashes: Flash[] = [];
  let booms: { p: Vec3; age: number }[] = [];
  let bounces: [Vec3, number][] = [];
  let [clock, step] = [0, 1 / 60];
  const next = lehmer(11);
  /** A number in [0, 1), the same ones each run. */
  const rnd = () => next() / LEHMER;
  const any = (k: number): Vec3 => [(2 * rnd() - 1) * k, (2 * rnd() - 1) * k, (2 * rnd() - 1) * k];

  /** The smoke the shell `s` leaves on its way to `to`, as many puffs as it takes whatever the frame's length. */
  const smoke = (s: Shell, to: Vec3, t: typeof TRAIL) => {
    const l = far(s.from, to);
    const n = Math.min(Math.floor(l / t.step), 60);
    // The own one's starts thin: it leaves across the view, from the muzzle to the line of sight.
    const thin = s.orb.own ? Math.min(1, s.gone / CLEARED) : 1;
    s.gone += l;
    const d = to.map((c, j) => (c - s.from[j]) / (l || 1)) as Vec3;
    const from = s.from;
    for (let i = 1; i <= n; i++) {
      const k = (i * t.step) / l;
      const p = from.map((c, j) => c + (to[j] - c) * k) as Vec3;
      puffs.add(
        KIND.TRAIL,
        p,
        clock - step * (1 - k),
        d,
        t.life * (0.8 + 0.4 * rnd()),
        t.from,
        t.to * (0.75 + 0.5 * rnd()),
        t.thick * thin,
        rnd(),
      );
      s.from = p;
    }
  };

  return {
    puffs,
    time: () => clock,
    update(dt) {
      clock += dt;
      step = Math.max(dt, 1e-3);
      flashes.forEach(f => (f.age += dt));
      booms.forEach(b => (b.age += dt));
      flashes = flashes.filter(f => f.age < FLASH.life);
      booms = booms.filter(b => b.age < BALL.glow);
      puffs.prune(clock);
    },
    fly(orbs) {
      bounces = [];
      puffs.dim();
      const gone = new Set(shells.keys());
      for (const orb of orbs) {
        const { key, p, d, power, tail } = orb;
        if (key === undefined || !rocketOf(orb)) {
          continue;
        }
        gone.delete(key);
        const rolls = power === BOUNCER;
        const at = rolls ? p : tailOf(p, d, grown(tail));
        let s = shells.get(key);
        if (!s) {
          s = { orb, from: at, v: [0, 0, 0], gone: 0, tip: rnd() * 6, roll: 0, way: [0, 0, -1] };
          shells.set(key, s);
        }
        if (rolls) {
          const v = p.map((c, i) => (c - s.orb.p[i]) / step) as Vec3;
          const speed = Math.hypot(...v);
          // It turned from the floor, or off a wall, since the last frame.
          const turn = s.v.map((c, i) => v[i] - c) as Vec3;
          const hit = Math.hypot(...turn);
          if ((s.v[1] < -0.3 && v[1] > 0.05) || Math.hypot(turn[0], turn[2]) > 4) {
            if (hit > SOFT && s.v.some(c => c)) {
              bounces.push([p, hit]);
            }
          }
          tumble(s, d, speed, step);
          s.v = v;
          smoke(s, at, WISP);
        } else {
          smoke(s, at, TRAIL);
          const k = 0.85 + 0.3 * rnd();
          const long = FLAME.long * k * Math.min(1, 0.3 + tail);
          puffs.glow(at, d.map(c => -c * long) as Vec3, FLAME.wide * k, 0.95);
        }
        s.orb = orb;
      }
      gone.forEach(k => shells.delete(k));
      for (const f of flashes) {
        const k = 1 - f.age / FLASH.life;
        const w = FLASH.wide * (f.own ? 0.3 : 1) * (0.6 + 0.4 * k);
        puffs.glow(f.p, f.d.map(c => c * w * 2) as Vec3, w, 0.9 * k);
      }
    },
    bounced: () => bounces,
    launch(p, d, own) {
      flashes = [...flashes, { p, d, age: 0, own }].slice(-8);
      for (let i = 0; i < 9; i++) {
        const v = any(1.1).map((c, j) => c + d[j] * (1 + 4 * rnd())) as Vec3;
        const at = p.map((c, j) => c + d[j] * 0.1) as Vec3;
        puffs.add(KIND.SMOKE, at, clock, v, 0.5 + 0.4 * rnd(), 0.08, 0.4, own ? 0.22 : 0.5, rnd());
      }
    },
    mount(p) {
      flashes.forEach(f => f.own && (f.p = p));
    },
    explode(p) {
      booms = [...booms, { p, age: 0 }].slice(-8);
      const { life, r } = BALL;
      for (let i = 0; i < BALL.smoke; i++) {
        const at = any(0.5 * r).map((c, j) => c + p[j] + (j == 1 ? 0.2 : 0)) as Vec3;
        const born = clock + life * (0.35 + 0.3 * rnd());
        puffs.add(KIND.SMOKE, at, born, any(0.8), 0.9 + 0.5 * rnd(), 0.6, 1.1, 0.3, rnd());
      }
      for (let i = 0; i < BALL.puffs; i++) {
        // Round the middle, evenly: a golden spiral over the ball.
        const y = 1 - (2 * i + 1) / BALL.puffs;
        const [a, w] = [i * 2.4 + 6 * rnd(), Math.sqrt(1 - y * y)];
        const out: Vec3 = [Math.cos(a) * w, y, Math.sin(a) * w];
        const at = p.map((c, j) => c + out[j] * 0.22 * r) as Vec3;
        const v = out.map(c => c * 2.4 * r) as Vec3;
        const born = clock + 0.03 * rnd();
        puffs.add(KIND.FIRE, at, born, v, life * (0.9 + 0.2 * rnd()), 0.2, 0.62 * r, 0.95, rnd());
      }
      puffs.add(KIND.FIRE, p, clock, [0, 0, 0], life * 0.9, 0.35, 0.95 * r, 0.98, rnd());
    },
    solids(out) {
      for (const s of shells.values()) {
        const { p, d, power, tail } = s.orb;
        if (power === BOUNCER) {
          drawGrenade(out, p, s, grown(tail, CAN));
        } else {
          drawRocket(out, p, d, grown(tail));
        }
      }
    },
    lights(seen) {
      const flying = [...shells.values()]
        .filter(s => s.orb.power !== BOUNCER)
        .sort((a, b) => far(a.orb.p, seen) - far(b.orb.p, seen))
        .slice(0, LIT[0]);
      return [
        ...booms.slice(-LIT[1]).map(b => lamp(b.p, BALL.range, 1.4 * (1 - b.age / BALL.glow) ** 2)),
        ...flashes.slice(-1).map(f => lamp(f.p, 6, 0.9 * (1 - f.age / FLASH.life))),
        ...flying.map(s => lamp(s.orb.p, FLAME.range, 0.4)),
      ];
    },
  };
};
