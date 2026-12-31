// What the weapons light up: the plasma balls, each a blue-white core in a soft halo with a short
// trail, a blue flash at the muzzle of a shot, a splash of light and sparks where a ball bursts,
// the bolts and sparks of the katana's shock, the katana's arcs of energy, and the rail gun's lightning, a new shape each frame. Everything turns to face the camera and is
// unlit and above 1, so that the bloom makes it glow, but the blood of a glory kill, dark. No DOM, no GL.
import {
  boltKind,
  DISK,
  DISK_RETURN,
  HARPOON,
  NADE,
  NADE_R,
  RIFLE_SPEED,
} from '../../shared/constants/guns';
import { FLAK_PELLET, FLAK_SHARD } from '../../shared/flak/constants';
import { MELT, MELTS, melt } from '../melt';
import type { Melt } from '../melt';
import { LIGHT } from '../render/lights';
import type { Light } from '../render/lights';
import type { Vec3 } from '../mesh';
import type { Zap } from '../tesla/types';
import {
  FLASH,
  SPLASH,
  SPARK,
  BOOM,
  TESLA,
  EMBER,
  IMPACT,
  IMPACT_FLASH,
  GUN_GLIMMER,
  GUN_LIGHT,
  DUST_PUFFS,
  STEEL_SPARKS,
  RICOCHET_SPARKS,
  STREAK,
  GORE,
  EMBERS,
  PUFFS,
  SPARKS,
  MAX,
  BURST_SPARKS,
  BURST_SPEED,
  BOLT,
  BOLTS,
  SHOCK_SPARKS,
  LIT,
  DISC_SPIN,
  RED,
  RAY,
  FLARE,
  FLARE_LIGHT,
  FLARE_RANGE,
  JOLT_SPARKS,
  SEAR,
  SOOT_R,
  CANNON_MARK,
} from './constants';
import type { Orb, Spark, Glow, Bolt, Tracer } from './types';
import { HEARD } from '../fauna/types';
import { STRUCK } from '../marks/types';
import { sub } from '../mesh';
import { spun } from './geometry';
import { QUARREL } from '../../shared/crossbow/constants';
import { ninjaKind } from '../../shared/ninja/constants';
import { tumbling } from '../ninja/bomb/fuse';
import { flying, reeling } from '../ninja/flight';
import { createClouds } from '../ninja/smoke';
import { rocketOf } from '../../shared/rocket/shells';
import { createRocketFx } from '../rocket/fx';
import { createFlakFx } from './flak';
import { paint } from './paint';
import { glows as shine } from '../tesla/victims';
import type { Victim } from '../tesla/victims';
import { createAges, zapLights } from '../tesla/zaps';
import { LEHMER, lehmer } from '../../shared/maths/rng';

export const createTracer = (): Tracer => {
  /** The ninja's smoke bombs' clouds. */
  const clouds = createClouds();
  const rockets = createRocketFx();
  const flak = createFlakFx(rockets.puffs, rockets.time);
  let glows: Glow[] = [];
  let sparks: Spark[] = [];
  let bolts: Bolt[] = [];
  let balls: Orb[] = [];
  let zaps: Zap[] = [];
  let shocks: Victim[] = [];
  const jolts = new Map<number, [number, number]>();
  const smites = new Map<number, { way: [number, number]; hold: number }>();
  /** How long each bolt has been out (tesla/zaps.ts), and the last frame's step. */
  const ages = createAges();
  let step = 0;
  /** Seconds since the Tesla guns' bolts last burnt the walls they play on. */
  let seared = 0;
  let hot: { p: Vec3; k: number }[] = [];
  let rays: { p: Vec3; age: number; from?: Vec3 }[] = [];
  let lasers: { a: Vec3; b: Vec3; age: number }[] = [];
  let streaks: { a: Vec3; b: Vec3; age: number }[] = [];
  let landed: Vec3[] = [];
  /** The marks of molten metal that bursts leave on the faces they hit. */
  let melts: Melt[] = [];
  /** Seconds since the tracer was made: the discs' spin. */
  let clock = 0;
  /** The eye of the last frame drawn: the balls nearest to it light the scene. */
  let seen: Vec3 = [0, 0, 0];
  const next = lehmer(7);
  /** A number in [-1, 1) from a small generator: the same run draws the same sparks. */
  const rnd = () => (next() / LEHMER) * 2 - 1;

  /** A bolt of about `len` metres from `p`, any way. */
  const bolt = (p: Vec3, len: number) => {
    const d = [rnd(), rnd(), rnd()].map(v => v * len) as Vec3;
    const b = [0, 1, 2].map(i => p[i] + d[i]) as Vec3;
    const m = [0, 1, 2].map(i => p[i] + d[i] / 2 + rnd() * len * 0.3) as Vec3;
    bolts = [...bolts, { a: p, m, b, age: 0 }].slice(-BOLTS);
  };
  /** n sparks from `at`, at `speed` m/s each way and a little up. */
  const spray = (at: Vec3, n: number, speed: number, red?: boolean, steel?: boolean) => {
    for (let i = 0; i < n; i++) {
      sparks.push({
        p: at,
        v: [rnd() * speed, rnd() * speed + 1.5, rnd() * speed],
        age: 0,
        red,
        steel,
      });
    }
    sparks = sparks.slice(-MAX * SPARKS);
  };

  const tracer: Tracer = {
    rockets,
    flak,
    guns: new Map(),
    flash(a, own, k = 0, gold = false, green = false) {
      // The own shots alone: another's muzzle would say where he is.
      if (own) {
        tracer.stir?.(...a, HEARD.shot);
      }
      glows = [...glows, { p: a, age: 0, own, hot: k, gold, green }].slice(-MAX);
    },
    charging(list) {
      hot = list;
    },
    lightning(list) {
      zaps = list;
      ages(list, step);
      // Sparks spray where it ends, more as it holds, and where a branch strikes.
      seared = seared >= SEAR ? step : seared + step;
      for (const { a, b, k = 0, strike, on } of list) {
        if (rnd() > 0.2) {
          spray(b, 3 + Math.round(4 * k), 3.5 + 2.5 * k);
        }
        if (strike && rnd() > 0) {
          spray(strike.p, 2, 2.5);
        }
        // On a wall, a burn each SEAR as it plays there.
        if (seared >= SEAR && !on) {
          tracer.marks?.hit(STRUCK.TESLA, b, sub(b, a));
        }
      }
    },
    held: id => zaps.find(z => z.id === id)?.k ?? 0,
    electrify(list) {
      shocks = list;
    },
    jolt(id, way, at, red = false) {
      jolts.set(id, way);
      spray(at, ...JOLT_SPARKS[+red], red);
    },
    smote(id, way, hold) {
      smites.set(id, { way, hold });
    },
    smitten(id) {
      const s = smites.get(id);
      smites.delete(id);
      return s;
    },
    jolted(id) {
      const way = jolts.get(id);
      jolts.delete(id);
      return way;
    },
    shocked: id => shocks.find(v => v.id === id)?.k ?? 0,
    burst(at, red, big, face, gold = false) {
      tracer.stir?.(...at, HEARD.burst);
      glows = [
        ...glows,
        { p: at, age: 0, splash: true, fine: !big, hot: red ? -0.6 : 0, gold },
      ].slice(-MAX);
      if (big) {
        spray(at, 2 * SPARKS, 7, red);
        return;
      }
      spray(at, BURST_SPARKS[+!!red], BURST_SPEED[+!!red], red);
      if (face) {
        melts = [...melts, melt(face.p, face.n, rnd)].slice(-MELTS);
      }
    },
    impact(at) {
      const puffs = Array.from({ length: DUST_PUFFS }, (): Vec3 => [
        rnd() * 0.07,
        rnd() * 0.05 + 0.03,
        rnd() * 0.07,
      ]);
      glows = [...glows, { p: at, age: 0, impact: true, puffs }].slice(-MAX);
      spray(at, STEEL_SPARKS, 7, false, true);
    },
    streak(a, b) {
      streaks = [...streaks, { a, b, age: 0 }].slice(-MAX);
    },
    ricochet(at, end = false) {
      glows = [...glows, { p: at, age: 0, splash: true, fine: true, hot: 1 }].slice(-MAX);
      spray(at, RICOCHET_SPARKS[+end], end ? 3 : 6, false, true);
    },
    blast(at, size = 1) {
      tracer.marks?.boom(at, SOOT_R * size);
      tracer.stir?.(...at, HEARD.boom);
      const puffs = Array.from({ length: PUFFS }, (): Vec3 => [
        rnd() * 0.7,
        rnd() * 0.5 + 0.2,
        rnd() * 0.7,
      ]);
      glows = [...glows, { p: at, age: 0, boom: true, puffs, size }].slice(-MAX);
      for (let i = 0; i < EMBERS; i++) {
        sparks.push({
          p: at,
          v: [rnd() * 9 * size, (rnd() * 7 + 5) * size, rnd() * 9 * size],
          age: 0,
          hot: true,
        });
      }
      sparks = sparks.slice(-MAX * SPARKS);
    },
    ring(at, r) {
      glows = [...glows, { p: at, age: 0, boom: true, ring: true, size: r }].slice(-MAX);
    },
    tesla(at, r) {
      glows = [...glows, { p: at, age: 0, tesla: true, size: r }].slice(-MAX);
    },
    arc(a, b, wide = 3) {
      const l = Math.hypot(...sub(b, a));
      const m = a.map((v, i) => (v + b[i]) / 2 + rnd() * l * 0.3) as Vec3;
      // The fork: from the kink, half as long, its own way.
      const f = m.map(v => v + rnd() * l * 0.4) as Vec3;
      const n = m.map((v, i) => (v + f[i]) / 2 + rnd() * l * 0.12) as Vec3;
      bolts = [...bolts, { a, m, b, age: 0, wide }, { a: m, m: n, b: f, age: 0, wide }].slice(
        -BOLTS,
      );
    },
    orbs(list) {
      balls = list;
      rockets.fly(list);
      flak.glow();
    },
    shock(at) {
      spray(at, SHOCK_SPARKS, 4);
      for (let i = 0; i < SHOCK_SPARKS; i += 2) {
        bolt(at, 0.6);
      }
    },
    crackle(at) {
      for (let i = 0; i < 2; i++) {
        if (rnd() > 0) {
          bolt([at[0] + rnd() * 0.4, at[1] + rnd() * 0.7, at[2] + rnd() * 0.4], 0.35);
        }
      }
    },
    spit(at) {
      sparks.push({ p: at, v: [rnd(), rnd() + 2, rnd()], age: 0 });
    },
    gore(at, n, speed = 2, dir, acid, near) {
      for (let i = 0; i < n; i++) {
        // Thrown along `dir` (m/s) on top of the spray, when the blow has a way.
        const v: Vec3 = [
          rnd() * speed + (dir?.[0] ?? 0) * (0.6 + 0.4 * Math.abs(rnd())),
          rnd() * speed + speed * 0.8 + (dir?.[1] ?? 0),
          rnd() * speed + (dir?.[2] ?? 0) * (0.6 + 0.4 * Math.abs(rnd())),
        ];
        sparks.push({ p: at, v, age: 0, blood: true, acid, near });
      }
      sparks = sparks.slice(-MAX * SPARKS);
    },
    laser(a, b) {
      lasers.push({ a, b, age: 0 });
    },
    landed() {
      const at = landed;
      landed = [];
      return at;
    },
    strike(at, from) {
      rays.push({ p: at, age: 0, from });
    },
    mount(a) {
      glows.forEach(g => g.own && (g.p = a));
      rockets.mount(a);
      flak.mount(a);
    },
    smoke(at) {
      clouds.add(at);
    },
    thick: () => clouds.thick(),
    update(dt) {
      clock += dt;
      step = dt;
      clouds.update(dt);
      rockets.update(dt);
      flak.update(dt);
      tracer.marks?.update(dt);
      for (const x of [...glows, ...sparks, ...bolts, ...rays, ...lasers, ...melts, ...streaks]) {
        x.age += dt;
      }
      // A cannon's ball that has got to its end bursts there.
      for (const l of lasers) {
        if (l.age * RIFLE_SPEED >= Math.hypot(...sub(l.b, l.a))) {
          glows = [
            ...glows,
            { p: l.b, age: 0, splash: true, hot: -0.6 },
            { p: l.b, age: 0, flare: true },
          ].slice(-MAX);
          spray(l.b, 2 * SPARKS, 7, true);
          tracer.marks?.hit(STRUCK.LASER, l.b, sub(l.b, l.a), CANNON_MARK);
          landed = [...landed, l.b].slice(-MAX);
        }
      }
      lasers = lasers.filter(l => l.age * RIFLE_SPEED < Math.hypot(...sub(l.b, l.a)));
      rays = rays.filter(r => r.age < RAY);
      streaks = streaks.filter(s => s.age < STREAK);
      melts = melts.filter(m => m.age < MELT);
      glows = glows.filter(
        g =>
          g.age <
          (g.flare
            ? FLARE
            : g.impact
              ? IMPACT
              : g.tesla
                ? TESLA
                : g.boom
                  ? BOOM
                  : g.splash
                    ? SPLASH
                    : FLASH),
      );
      sparks = sparks.filter(s => s.age < (s.hot ? EMBER : s.blood ? GORE : SPARK));
      bolts = bolts.filter(b => b.age < BOLT);
      for (const s of sparks) {
        s.v[1] -= 9 * dt;
        s.p = s.p.map((v, i) => v + s.v[i] * dt) as Vec3;
      }
    },
    chain: id => balls.find(o => o.hand && o.by === id),
    pulled: id => balls.some(o => o.on === id),
    solids(out) {
      for (const { p, d, power, tail, smoke, bomb, hand } of balls) {
        if (hand) {
          reeling(out, hand, p, power!, seen);
        } else if (smoke || bomb) {
          tumbling(out, p, !!smoke, clock, tail);
        } else if (power === DISK || power === DISK_RETURN) {
          spun(out, p, d, clock * DISC_SPIN);
        } else if (ninjaKind(power)) {
          flying(out, p, d, power!, clock);
        }
      }
      clouds.draw(out);
      rockets.solids(out);
    },
    draw(out, eye) {
      seen = eye;
      paint(
        out,
        eye,
        { glows, sparks, bolts, balls, zaps, hot, rays, lasers, melts, streaks },
        rnd,
      );
    },
    lights() {
      const point = (p: Vec3, range: number, k: number, rgb: Vec3): Light => ({
        kind: LIGHT.POINT,
        p,
        d: [0, -1, 0],
        cone: 0,
        range,
        color: rgb.map(c => c * k) as Vec3,
        shadow: false,
      });
      const dist = (o: Orb) => Math.hypot(...sub(o.p, seen));
      return [
        ...rockets.lights(seen),
        ...flak.lights(),
        ...bolts.slice(-2).map(b => point(b.m, 3, 0.8 * (1 - b.age / BOLT), [0.3, 0.7, 1.3])),
        // Each bolt's muzzle, and where one that holds no body ends: one that holds a body lights
        // it as a victim (tesla/).
        ...zapLights(zaps, clock),
        ...shine(shocks, seen, clock),
        ...glows
          .slice(-4)
          .map(g =>
            g.flare
              ? point(g.p, FLARE_RANGE, FLARE_LIGHT * (1 - g.age / FLARE) ** 2, [1, 1.05, 1.5])
              : g.impact
                ? point(g.p, 4, 2 * Math.max(0, 1 - g.age / (3 * IMPACT_FLASH)), [1.6, 1.3, 0.9])
                : g.tesla
                  ? point(g.p, 5, 1 - g.age / TESLA, [0.6, 0.5, 1.8])
                  : g.boom
                    ? point(
                        g.p,
                        4 * NADE_R * (g.ring ? 1 : (g.size ?? 1)),
                        6 * (1 - g.age / BOOM),
                        [1.6, 0.8, 0.3],
                      )
                    : g.splash
                      ? point(
                          g.p,
                          g.fine ? 3 : 7,
                          (g.fine ? 1.2 : 2) * (1 - g.age / SPLASH),
                          (g.hot! < 0
                            ? RED[0]
                            : g.hot! > 0
                              ? [0.9, 0.4, 0.12]
                              : g.gold
                                ? [1.6, 1.2, 0.2]
                                : [0.35, 0.7, 1.6]) as Vec3,
                        )
                      : point(
                          g.p,
                          6,
                          1.3 * (g.green ? GUN_GLIMMER : 1) * (1 - g.age / FLASH),
                          g.green ? GUN_LIGHT : g.gold ? [1.6, 1.2, 0.2] : [0.25, 0.55, 1.6],
                        ),
          ),
        // The ninja's projectiles are steel and wood, his smoke bomb has no fire: they cast no light;
        // but for his crossbow's bolt, energy.
        ...[...balls]
          .filter(o => (!ninjaKind(o.power) || o.power === QUARREL) && !o.smoke && !rocketOf(o))
          .sort((a, b) => dist(a) - dist(b))
          .slice(0, LIT)
          .map(o =>
            o.power === HARPOON
              ? point(o.p, 4, 1.2, [1.4, 0.55, 0.18])
              : o.power === DISK || o.power === DISK_RETURN
                ? point(o.p, 5, 1.4, [1.4, 0.7, 0.25])
                : o.power === QUARREL
                  ? point(o.p, 4, 1, [1.5, 0.8, 0.15])
                  : o.power === FLAK_SHARD || o.power === FLAK_PELLET
                    ? point(o.p, 2.5, 0.8, [1.5, 0.6, 0.2])
                    : boltKind(o.power)
                      ? // A vehicle's or a bunker gun's bolt: green as its streak, not a charged ball's orange.
                        point(o.p, 5, 0.25, GUN_LIGHT)
                      : (o.power ?? 1) > 1
                        ? point(
                            o.p,
                            o.power === NADE ? 3 : 6,
                            o.bomb ? 0.5 : 1.5,
                            [1.4, 0.55, 0.15],
                          )
                        : point(
                            o.p,
                            4,
                            1,
                            o.power === 0
                              ? [1.4, 0.15, 0.1]
                              : o.gold
                                ? [1.4, 1.05, 0.15]
                                : [0.25, 0.5, 1.4],
                          ),
          ),
        ...hot.slice(0, 2).map(({ p, k }) => point(p, 2 + 3 * k, 0.4 + 1.2 * k, [1.4, 0.55, 0.15])),
        ...rays
          .slice(-3)
          .map(r =>
            point([r.p[0], r.p[1] + 1, r.p[2]], 14, 5 * (1 - r.age / RAY), [1.8, 0.3, 0.15]),
          ),
      ];
    },
  };
  return tracer;
};
