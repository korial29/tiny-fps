import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { EXEC, GLORY_HP, GLORY_TICKS, HP_MAX } from '../../constants/health';
import { ROLE } from '../../kit';
import { ROOFTOPS } from '../../map';
import { gravity, move } from '../../physics';
import { eyeHeight } from '../../physics';
import { launch } from '../../plasma';
import type { ServerText } from '../../protocol/text';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { glory } from '../../tackle';
import { EV, KEY, LIMB, MODE } from '../../types';
import type { Conn } from '../../types';
import { ray } from '../../world';
import { HUMANS, NEUTRAL_COLOR, WAVE_BREAK, XENOS } from '..';
import {
  CRAWLER_HP,
  FACE_OFF,
  KIND,
  LATCH_HP,
  LEAP_HP,
  RISE,
  ZOMBIE_HP,
  ZOMBIE_NAME,
  ZOMBIE_RISE,
  ZOMBIE_SPEED,
} from './data';
import { crawlersOf } from './kits';
import { arcTo, faceOf, midOf, onFace } from './leap';
import { crawl } from './latch';

const peer = (): Conn => ({ send: () => undefined });

/** A survival room on ROOFTOPS, `n` people in it, its first wave in. */
const survival = (n = 1, only = false) => {
  const r = new Room(
    { mode: 'survival', bots: 0, botSkill: 2, ...(only ? { crawlers: 'only' as const } : {}) },
    ROOFTOPS,
  );
  for (let k = 0; k < n; k++) {
    const c = peer();
    r.connect(c);
    r.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role: ROLE.NINJA, tone: 2 }));
  }
  for (let k = 0; k < WAVE_BREAK * TICK_HZ; k++) {
    r.tick();
  }
  return r;
};
const xenos = (r: Room) => r.players().filter(p => p.info.team === XENOS);
const humans = (r: Room) => r.players().filter(p => p.info.team === HUMANS);

/** A free metre of floor `d` from `h`, in sight of him: the direction (dx, dz). */
const clear = (r: Room, h: Player, d: number): [number, number] => {
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const { x, y, z } = h.state;
    const open = ray(r.world, [x, y + 0.5, z], [dx, 0, dz], d + 0.5) >= d + 0.5;
    const floor = ray(r.world, [x + dx * d, y + 0.5, z + dz * d], [0, -1, 0], 1) < 1;
    if (open && floor) {
      return [dx, dz];
    }
  }
  throw new Error('no clear floor round the spawn');
};

/** The first xenomorph made a crawler `d` metres from the human, on his floor; the others down. */
const crawler = (r: Room, d = 3) => {
  const [h] = humans(r);
  const [c, ...rest] = xenos(r);
  rest.forEach(p => r.harm(p, Infinity));
  c.info.kind = KIND.CRAWLER;
  const [dx, dz] = clear(r, h, d);
  Object.assign(c.state, {
    x: h.state.x + dx * d,
    y: h.state.y,
    z: h.state.z + dz * d,
    vx: 0,
    vy: 0,
    vz: 0,
    mode: MODE.GROUND,
    hp: CRAWLER_HP,
  });
  return { h, c };
};

/** The crawler `c` in flight on the face of `h` this tick. */
const onHisFace = (c: Player, h: Player) => {
  const [x, y, z] = faceOf(h.state);
  Object.assign(c.state, { x, y: y - midOf(c.state)[1] + c.state.y, z, mode: MODE.AIR });
  c.leap = { prey: h.info.id, ticks: 10 };
};

/** The latch of `c` on `h`, run to its end. */
const latchKill = (r: Room, c: Player, h: Player) => {
  h.state.hp = LATCH_HP;
  onHisFace(c, h);
  crawl(r, r.players());
  expect(h.state.lock).toBe(GLORY_TICKS);
  for (let k = 0; k < GLORY_TICKS + 2 && !h.state.down; k++) {
    r.tick();
  }
};

describe('survival crawlers: in the waves', () => {
  it('mixes about one crawler to three xenomorphs from wave 2', () => {
    expect([1, 2, 3].map(n => crawlersOf(n, 4))).toEqual([0, 1, 1]);
    expect(crawlersOf(2, 3)).toBe(1);
    expect(crawlersOf(4, 12)).toBe(3);
  });

  it('brings no crawler in wave 1, then crawlers of the horde from wave 2', () => {
    const r = survival(3);
    expect(r.wave).toBe(1);
    expect(xenos(r).some(p => p.info.kind === KIND.CRAWLER)).toBe(false);
    xenos(r).forEach(p => r.harm(p, Infinity));
    for (let k = 0; k <= WAVE_BREAK * TICK_HZ + 1; k++) {
      r.tick();
    }
    expect(r.wave).toBe(2);
    expect(xenos(r)).toHaveLength(r.horde);
    expect(xenos(r).filter(p => p.info.kind === KIND.CRAWLER)).toHaveLength(crawlersOf(2, r.horde));
    const c = xenos(r).find(p => p.info.kind === KIND.CRAWLER)!;
    expect(r.kit(c)).toMatchObject({ crawler: true, hp: CRAWLER_HP });
    expect(r.kit(c).run).toBeGreaterThan(r.kit(humans(r)[0]).run * 1.25);
  });

  it('brings crawlers only, from wave 1, under the debug switch crawlers: only', () => {
    const r = survival(3, true);
    expect(r.wave).toBe(1);
    expect(xenos(r).length).toBeGreaterThan(0);
    expect(xenos(r).every(p => p.info.kind === KIND.CRAWLER)).toBe(true);
  });
});

describe('survival crawlers: the leap', () => {
  it('flies an arc that ends on the face', () => {
    const r = survival();
    const { h, c } = crawler(r);
    const arc = arcTo(c.state, h.state, gravity(r.world))!;
    expect(arc).toBeDefined();
    const g = gravity(r.world);
    const [x0, y0, z0] = midOf(c.state);
    // It ends where his body meets its own, FACE_OFF from his axis, at his eyes' height.
    const go = Math.hypot(h.state.x - c.state.x, h.state.z - c.state.z) - FACE_OFF;
    const t = go / Math.hypot(arc.vx, arc.vz);
    const y = y0 + arc.vy * t - 0.5 * g * t * t;
    const end = {
      ...c.state,
      x: x0 + arc.vx * t,
      y: y - midOf(c.state)[1] + c.state.y,
      z: z0 + arc.vz * t,
    };
    expect(onFace(end, h.state)).toBe(true);
    expect(Math.abs(y - faceOf(h.state)[1])).toBeLessThan(0.05);
    // Right against him, it leaps straight up at his face.
    const close = arcTo({ ...c.state, x: h.state.x + FACE_OFF, z: h.state.z }, h.state, g)!;
    expect(Math.hypot(close.vx, close.vz)).toBe(0);
    expect(close.vy).toBeGreaterThan(0);
    expect(arcTo({ ...c.state, x: h.state.x + 10 }, h.state, g)).toBeUndefined();
  });

  it('leaps at a man in reach, its keys dead until it lands', () => {
    const r = survival();
    const { h, c } = crawler(r);
    crawl(r, r.players());
    expect(c.leap?.prey).toBe(h.info.id);
    expect(c.state.mode).toBe(MODE.AIR);
    expect(c.state.vy).toBeGreaterThan(0);
  });

  it('takes LEAP_HP from a man it reaches with more than LATCH_HP, and bounces off', () => {
    const r = survival();
    const { h, c } = crawler(r);
    h.state.hp = HP_MAX;
    onHisFace(c, h);
    crawl(r, r.players());
    expect(h.state.hp).toBe(HP_MAX - LEAP_HP);
    expect(h.state.lock ?? 0).toBe(0);
    expect(c.leap?.prey).toBe(-1);
    expect(c.state.stun).toBeGreaterThan(0);
  });

  // The playtest of 2026-12-12: a crawler with a double damage, or late in the waves, took 2.
  it('takes exactly LEAP_HP whatever the wave or a double damage it holds', () => {
    const r = survival();
    const { h, c } = crawler(r);
    r.wave = 9;
    c.state.fury = 600;
    h.state.hp = HP_MAX;
    onHisFace(c, h);
    crawl(r, r.players());
    expect(h.state.hp).toBe(HP_MAX - LEAP_HP);
  });

  // The playtest of 2026-12-12: aimed where he stood, a leap at a man on the move fell short.
  it('aims where a running man will be, and turns in flight after him', () => {
    const r = survival();
    const { h, c } = crawler(r);
    const g = gravity(r.world);
    const still = arcTo(c.state, h.state, g)!;
    const [dx, dz] = [h.state.x - c.state.x, h.state.z - c.state.z];
    const away = arcTo(c.state, { ...h.state, vx: dx * 2, vz: dz * 2 }, g)!;
    expect(Math.hypot(away.vx, away.vz)).toBeGreaterThan(Math.hypot(still.vx, still.vz));
    // He steps aside a metre and a half once it has left the ground: it still reaches his face.
    h.state.hp = HP_MAX;
    crawl(r, r.players());
    expect(c.leap?.prey).toBe(h.info.id);
    const [sx, sz] = [-dz / Math.hypot(dx, dz), dx / Math.hypot(dx, dz)];
    for (let k = 0; k < 2 * TICK_HZ && (c.leap?.prey ?? -1) >= 0; k++) {
      r.tick();
      if (k < 15) {
        // He slides aside 1.5 m over its first quarter second of flight.
        h.state.x += sx * 0.1;
        h.state.z += sz * 0.1;
      }
    }
    expect(h.state.hp).toBe(HP_MAX - LEAP_HP);
  });

  // The playtest of 2026-12-12: in a crawler wave their acid killed men at 1 HP, outside the latch.
  it('bleeds no acid: no burn on the fist, no pool, no splash', () => {
    const r = survival();
    const { h, c } = crawler(r, 1);
    h.state.hp = HP_MAX;
    r.acid(c, h);
    r.harm(c, Infinity, h);
    expect(c.state.down).toBeGreaterThan(0);
    Object.assign(h.state, { x: c.state.x, y: c.state.y, z: c.state.z });
    for (let k = 0; k < TICK_HZ; k++) {
      r.sear([h], [c]);
    }
    expect(h.state.hp).toBe(HP_MAX);
  });

  it('lies stunned on the ground after a miss', () => {
    const r = survival();
    const { h, c } = crawler(r);
    crawl(r, r.players());
    // He steps aside: the leap lands on nothing.
    h.state.x += 20;
    let k = 0;
    for (; k < TICK_HZ && (c.leap?.prey ?? -1) >= 0; k++) {
      r.tick();
    }
    expect(c.leap?.prey).toBe(-1);
    expect(c.state.stun).toBeGreaterThan(0);
    expect(h.state.hp).toBe(HP_MAX);
  });
});

describe('survival crawlers: the latch', () => {
  it('is no prey of an execution: too small, it bursts', () => {
    const r = survival();
    const { h, c } = crawler(r, 1.5);
    r.tick();
    Object.assign(c.state, { x: h.state.x, y: h.state.y, z: h.state.z - 1.5, hp: 1 });
    h.state.yaw = 0;
    expect(c.state.crawler).toBe(true);
    expect(glory(h.state, [c.state])).toBeUndefined();
    expect(r.feast(h, r.ticks & 0xffff)).toBe(false);
    // A plain xenomorph there is one.
    c.state.crawler = false;
    expect(glory(h.state, [c.state])?.id).toBe(c.info.id);
    expect(r.feast(h, r.ticks & 0xffff)).toBe(true);
  });

  it('latches only onto a man with LATCH_HP or less', () => {
    const r = survival();
    const { h, c } = crawler(r);
    h.state.hp = LATCH_HP + 1;
    onHisFace(c, h);
    crawl(r, r.players());
    expect(h.state.lock ?? 0).toBe(0);
    c.leap = undefined;
    h.state.hp = LATCH_HP;
    onHisFace(c, h);
    crawl(r, r.players());
    expect(h.state.hp).toBe(LATCH_HP);
    expect([h.state.lock, h.state.foe, c.state.lock, c.state.foe]).toEqual([
      GLORY_TICKS,
      c.info.id,
      GLORY_TICKS,
      h.info.id,
    ]);
  });

  it('always kills: no shot hurts the crawler, nothing saves the man', () => {
    const r = survival(2);
    const [h, mate] = humans(r);
    const { c } = crawler(r);
    h.state.hp = LATCH_HP;
    onHisFace(c, h);
    crawl(r, r.players());
    expect(r.harm(c, 5, mate)).toBe(false);
    expect(c.state.hp).toBe(CRAWLER_HP);
    r.tick();
    expect(h.state.down).toBe(0);
    for (let k = 0; k < GLORY_TICKS + 2 && !h.state.down; k++) {
      r.tick();
    }
    expect(h.state.down).toBeGreaterThan(0);
    expect(h.state.lost).toBe(LIMB.NONE);
    // The crawler went into the body.
    expect(c.state.down).toBeGreaterThan(0);
    expect(c.grave?.of).toBe(h.info.id);
  });
});

describe('survival crawlers: the zombie', () => {
  /** A latch run to its end and the rise waited for: the zombie and its victim. */
  const zombie = (people = 2) => {
    const r = survival(people);
    const { h, c } = crawler(r);
    const fell = { x: h.state.x, y: h.state.y, z: h.state.z };
    const count = r.players().length;
    latchKill(r, c, h);
    for (let k = 0; k < ZOMBIE_RISE * TICK_HZ + 1; k++) {
      r.tick();
    }
    return { r, h, z: c, fell, count };
  };

  // The user, 2026-12-12, round 5: in the victim's own colours (only its name is written in the
  // xenomorphs' red, by the clients), and named Zombie wherever a name shows (roster, over its
  // head, kill feed), not the victim's name nor the bot's.
  it('rises where the victim fell, in his class, body and colours, named Zombie, slow, in the crawler place', () => {
    const { r, h, z, fell, count } = zombie();
    expect(z.state.down).toBe(0);
    expect(z.info).toMatchObject({
      kind: KIND.ZOMBIE,
      of: h.info.id,
      role: ROLE.NINJA,
      tone: 2,
      color: NEUTRAL_COLOR,
      name: ZOMBIE_NAME,
      team: XENOS,
    });
    expect(h.info.color).toBe(NEUTRAL_COLOR);
    expect(Math.hypot(z.state.x - fell.x, z.state.z - fell.z)).toBeLessThan(1);
    expect(r.kit(z)).toMatchObject({ zombie: true, run: ZOMBIE_SPEED, hp: ZOMBIE_HP });
    expect(r.kit(z).run).toBeLessThan(3);
    // No player more: the crawler's place is the zombie's.
    expect(r.players()).toHaveLength(count);
  });

  // The user, 2026-12-13: slow, no dash nor any burst of speed. It dashed, and gained speed jumping.
  it('never passes ZOMBIE_SPEED in a chase, whatever its bot presses', () => {
    const { r, h, z } = zombie();
    const ev = { dash: 0, run: 0 };
    let [top, far] = [0, 0];
    const from = { x: z.state.x, z: z.state.z };
    z.state.rise = 0;
    for (let k = 0; k < 40 * TICK_HZ; k++) {
      // A man always well ahead of it on the roof, unhurt.
      const way = Math.floor(k / (8 * TICK_HZ)) % 2 ? 1 : -1;
      Object.assign(h.state, { x: from.x + way * 14, z: from.z, hp: HP_MAX, down: 0 });
      r.tick();
      ev.dash += +((z.state.ev & EV.DASH) !== 0);
      ev.run += +(z.state.mode === MODE.WALLRUN);
      if (!z.state.stun && !z.state.down) {
        top = Math.max(top, Math.hypot(z.state.vx, z.state.vz));
      }
      far = Math.max(far, Math.hypot(z.state.x - from.x, z.state.z - from.z));
    }
    expect(far).toBeGreaterThan(3);
    expect(ev).toEqual({ dash: 0, run: 0 });
    // A turn keeps a little of the old way's speed under the new one's, as any runner's.
    expect(top).toBeLessThan(ZOMBIE_SPEED * 1.05);
    expect(top).toBeGreaterThan(ZOMBIE_SPEED - 0.1);
  });

  it('gets no burst from its body either: keys for a dash, a sprint, jumps and a crouch', () => {
    const { r, z } = zombie();
    const kit = r.kit(z);
    const p = { ...z.state, rise: 0, stun: 0 };
    let top = 0;
    for (let k = 0; k < 5 * TICK_HZ; k++) {
      const tap = k % 2 ? KEY.DASH | KEY.JUMP : 0;
      const low = k > 4 * TICK_HZ ? KEY.CROUCH : 0;
      const keys = KEY.FORWARD | KEY.SPRINT | (low || tap);
      move(p, { seq: k, keys, yaw: k / 60, pitch: 0 }, r.world, XENOS, [], kit);
      top = Math.max(top, Math.hypot(p.vx, p.vz));
    }
    expect(top).toBeLessThanOrEqual(ZOMBIE_SPEED + 1e-3);
  });

  it('can be executed once weak, its body then down, the killer free', () => {
    const { r, z } = zombie(3);
    const man = humans(r)[1];
    z.state.rise = 0;
    z.state.hp = GLORY_HP;
    const { x, y, z: at } = z.state;
    Object.assign(man.state, { x, y, z: at + 1.5, yaw: 0, mode: MODE.GROUND, fists: true });
    expect(r.feast(man, r.ticks & 0xffff)).toBe(true);
    for (let k = 0; k <= EXEC.TICKS; k++) {
      r.tick();
    }
    expect(z.state.down).toBeGreaterThan(0);
    expect(man.state.lock).toBeFalsy();
  });

  it('keeps one zombie of a man up at a time', () => {
    const { r, h, z } = zombie();
    // The man is back, and weak again; another crawler latches him.
    Object.assign(h.state, { down: 0, hp: HP_MAX });
    const other = xenos(r).find(p => p !== z)!;
    Object.assign(other.state, { down: 0, hp: CRAWLER_HP, lock: 0 });
    other.info.kind = KIND.CRAWLER;
    other.grave = undefined;
    latchKill(r, other, h);
    expect(h.state.down).toBeGreaterThan(0);
    expect(other.grave).toBeUndefined();
    expect(xenos(r).filter(p => p.info.kind === KIND.ZOMBIE)).toHaveLength(1);
  });

  it('counts the zombie in the horde: the next wave never passes maxPlayers', () => {
    const { r } = zombie(3);
    const people = humans(r).length;
    r.horde = 0;
    r.rise(people);
    expect(r.players().length).toBeLessThanOrEqual(r.rules.maxPlayers);
    expect(xenos(r)).toHaveLength(r.horde);
    expect(xenos(r).filter(p => p.info.kind === KIND.ZOMBIE)).toHaveLength(1);
  });

  /** A shot of `shooter` at `z`, `height` metres over its feet. */
  const aimAt = (r: Room, shooter: Player, z: Player, height: number) => {
    const s = shooter.state;
    const [dx, dy, dz] = [
      z.state.x - s.x,
      z.state.y + height - s.y - eyeHeight(s),
      z.state.z - s.z,
    ];
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const b = launch({ ...s, yaw, pitch, rifled: false }, HUMANS);
    r.balls.push(b);
    r.fly(b, Math.hypot(dx, dy, dz) + 1);
  };
  /** The second man up, 4 m off the zombie on its floor. */
  const shooterOf = (r: Room, z: Player): Player => {
    const [, shooter] = humans(r);
    const [dx, dz] = clear(r, z, 4);
    Object.assign(shooter.state, {
      down: 0,
      hp: HP_MAX,
      x: z.state.x + dx * 4,
      y: z.state.y,
      z: z.state.z + dz * 4,
      mode: MODE.GROUND,
    });
    return shooter;
  };

  // The user, 2026-12-12, round 5: the body lies, then rises over RISE seconds, unable to move or
  // strike meanwhile.
  it('rises lying in place over RISE seconds, its keys dead, then fights', () => {
    const { r, z } = zombie();
    const left = z.state.rise!;
    expect(left).toBeGreaterThan(RISE * TICK_HZ - 4);
    expect(left).toBeLessThanOrEqual(RISE * TICK_HZ);
    const at = { x: z.state.x, z: z.state.z, yaw: z.state.yaw };
    const man = humans(r)[0];
    Object.assign(man.state, {
      down: 0,
      hp: HP_MAX,
      x: z.state.x + 0.9,
      y: z.state.y,
      z: z.state.z,
    });
    for (let k = 0; k < left - 1; k++) {
      r.tick();
      man.state.hp = HP_MAX;
    }
    expect(z.state.rise).toBe(1);
    expect(Math.hypot(z.state.x - at.x, z.state.z - at.z)).toBeLessThan(0.05);
    expect(z.state.yaw).toBeCloseTo(at.yaw, 3);
    expect(z.state.swing ?? 0).toBe(0);
    r.tick();
    expect(z.state.rise).toBe(0);
  });

  it('bursts of a shot in the head as it rises: the top of a crouching body', () => {
    const { r, z } = zombie();
    const shooter = shooterOf(r, z);
    aimAt(r, shooter, z, 0.3);
    expect(z.state.down).toBe(0);
    expect(z.state.rise).toBeGreaterThan(0);
    aimAt(r, shooter, z, 0.8);
    expect(z.state.down).toBeGreaterThan(0);
    expect(z.state.lost).toBe(LIMB.HEAD);
  });

  it('dies of a shot in the head, not of one in the body', () => {
    const { r, z } = zombie();
    // Risen.
    z.state.rise = 0;
    const [, shooter] = humans(r);
    Object.assign(shooter.state, { down: 0, hp: HP_MAX });
    const aim = (height: number) => {
      const s = shooter.state;
      const [dx, dy, dz] = [
        z.state.x - s.x,
        z.state.y + height - s.y - eyeHeight(s),
        z.state.z - s.z,
      ];
      const yaw = Math.atan2(-dx, -dz);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));
      const b = launch({ ...s, yaw, pitch, rifled: false }, HUMANS);
      r.balls.push(b);
      r.fly(b, Math.hypot(dx, dy, dz) + 1);
    };
    // Put the shooter 4 m off, on the zombie's floor.
    const [dx, dz] = clear(r, z, 4);
    Object.assign(shooter.state, {
      x: z.state.x + dx * 4,
      y: z.state.y,
      z: z.state.z + dz * 4,
      mode: MODE.GROUND,
    });
    aim(1);
    expect(z.state.down).toBe(0);
    expect(z.state.hp).toBeLessThan(ZOMBIE_HP);
    aim(1.65);
    expect(z.state.down).toBeGreaterThan(0);
    expect(z.state.lost).toBe(LIMB.HEAD);
  });
});

describe('survival crawlers: in a real match', () => {
  /** A survival room whose peers keep what the room tells them, `bots` in the menu. */
  const told = (bots = 0) => {
    const r = new Room({ mode: 'survival', bots, botSkill: 2 }, ROOFTOPS);
    const texts: ServerText[] = [];
    const c: Conn = { send: d => typeof d === 'string' && texts.push(JSON.parse(d)) };
    r.connect(c);
    r.receive(c, JSON.stringify({ t: 'join', name: 'p0' }));
    for (let k = 0; k < WAVE_BREAK * TICK_HZ; k++) {
      r.tick();
    }
    return { r, texts };
  };
  /** The first xenomorph a crawler `d` m from `h` on his floor, a bot run by the room; the others down. */
  const loose = (r: Room, h: Player, d = 8) => {
    const [c, ...rest] = xenos(r);
    rest.forEach(p => r.harm(p, Infinity));
    c.info.kind = KIND.CRAWLER;
    const [dx, dz] = clear(r, h, Math.min(d, 3));
    Object.assign(c.state, { x: h.state.x + dx * d, y: h.state.y, z: h.state.z + dz * d });
    return c;
  };

  it('hurts a man: a bot crawler run by the room ticks takes his health', () => {
    const { r, texts } = told();
    const [h] = humans(r);
    loose(r, h, 3);
    for (let k = 0; k < 5 * TICK_HZ && h.state.hp === HP_MAX; k++) {
      r.tick();
    }
    expect(h.state.hp).toBe(HP_MAX - LEAP_HP);
    // Nothing told: no damage arc, no kill feed.
    expect(texts.filter(m => m.t === 'hurt' || m.t === 'frag')).toHaveLength(0);
  });

  it('harasses him leap after leap down to LATCH_HP, then latches and kills him, quietly', () => {
    const { r, texts } = told();
    const [h] = humans(r);
    const c = loose(r, h);
    const seen: number[] = [];
    let latchedAt = -1;
    for (let k = 0; k < 40 * TICK_HZ && !h.state.down; k++) {
      r.tick();
      if (seen.at(-1) !== h.state.hp) {
        seen.push(h.state.hp);
      }
      if (latchedAt < 0 && h.state.lock && h.state.foe === c.info.id) {
        latchedAt = h.state.hp;
      }
    }
    // One point a leap, from his full health to LATCH_HP; the latch then, and his death.
    expect(seen.slice(0, HP_MAX - LATCH_HP + 1)).toEqual(
      Array.from({ length: HP_MAX - LATCH_HP + 1 }, (_, k) => HP_MAX - k),
    );
    expect(latchedAt).toBe(LATCH_HP);
    expect(h.state.down).toBeGreaterThan(0);
    expect(c.grave?.of).toBe(h.info.id);
    expect(texts.filter(m => m.t === 'hurt' || m.t === 'frag')).toHaveLength(0);
  });

  it('turns an allied bot it latched into a standing zombie', () => {
    const { r } = told(4);
    const [h, ally] = humans(r);
    expect(ally.bot).toBeDefined();
    ally.state.hp = LATCH_HP;
    const c = loose(r, ally, 3);
    let zombie: Player | undefined;
    for (let k = 0; k < 20 * TICK_HZ && !zombie; k++) {
      // The person stays out of it, far off.
      Object.assign(h.state, { x: ally.state.x + 60, hp: HP_MAX });
      r.tick();
      zombie = xenos(r).find(p => p.info.kind === KIND.ZOMBIE && !p.state.down);
    }
    expect(zombie).toBe(c);
    expect(zombie?.info).toMatchObject({ of: ally.info.id, role: ally.info.role, team: XENOS });
  });
});
