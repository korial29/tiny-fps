// The sure jumps of a bot under a commander's order (the user, 2026-12-22): it never falls, unless an
// enemy throws it.
import { FULL } from '../../../../test/tactics';
import { describe, expect, it, vi } from 'vitest';
import type { Assault } from '../../assault/match';
import { navOf } from '../../nav';
import type { Edge, Vec3 } from '../../nav';
import { stumble } from '../../physics/state';
import { Room } from '../../room';
import { shell } from '../../room/shells';
import { createMatch } from '../../tactics/match';
import { EV, MODE } from '../../types';
import { join, ticks } from '../../../../test/bot';
import { Sure } from '.';

/** The parts of a bot's mind a test sets to put it on a link. */
interface Mind {
  goal?: Vec3;
  why: string;
  plannedWhy: string;
  last: Vec3;
  planned: number;
  ticks: number;
  steps: unknown[];
  step: number;
  flight?: unknown;
  best: number;
  better: number;
  sure: Sure;
}

/** A room on `map` with one bot and an idle person: nobody shoots it. */
const lone = (map: string) => {
  const room = new Room({ map, bots: 2 });
  join(room, 'me');
  const bot = room.players().find(p => p.bot)!;
  return { room, bot, s: bot.state, mind: bot.bot as unknown as Mind };
};
type Lone = ReturnType<typeof lone>;

/** Puts the bot at rest at the start of the link `e`, ordered to its end, its way the link's legs. */
const start = ({ room, bot, s, mind }: Lone, e: Edge) => {
  const [x, y, z] = e.from!;
  Object.assign(s, { x, y, z, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND, ground: true });
  Object.assign(s, { hp: 8, stun: 0, dash: 0, held: 0, jumps: 1, dashes: 1, t: 0, wall: 0, ev: 0 });
  room.orders.set(bot.info.id, { to: e.end! });
  Object.assign(mind, { goal: e.end, why: 'order', plannedWhy: 'order', last: [x, y, z] });
  Object.assign(mind, { planned: mind.ticks, step: 0, flight: undefined, best: Infinity });
  mind.better = mind.ticks;
  mind.steps = [
    ...e.legs!.map(l => ({ to: [l.to[0], l.y, l.to[1]], leg: l, edge: e })),
    { to: e.end },
  ];
  mind.sure.clear();
};

/** Seconds a link may take, replanned way included. */
const LONG = 12;

/** Flies `e`: 'there' once it stands by its end, 'fell' under the kill floor, else 'short'. */
const fly = (l: Lone, e: Edge, each: (air: number) => void = () => {}) => {
  start(l, e);
  const [x, y, z] = e.end!;
  let air = 0;
  for (let k = 0; k < LONG * 60; k++) {
    l.room.tick();
    if (l.s.ev & EV.RESPAWN || l.s.down) {
      return 'fell';
    }
    air = l.s.ground ? 0 : air + 1;
    each(air);
    // On a rock's top over the end, as near as a body stands to it, counts.
    if (l.s.ground && Math.hypot(l.s.x - x, l.s.z - z) < 1.6 && l.s.y > y - 0.6) {
      return 'there';
    }
  }
  return 'short';
};

/** The links of a map's nav, `most` of them at most, spread over the list. */
const linksOf = (l: Lone, most: number) => {
  const all = navOf(l.room.world).out.flatMap(es => es.filter(e => e.legs));
  const k = Math.max(1, all.length / most);
  return all.filter((_, i) => Math.floor(i / k) !== Math.floor((i - 1) / k));
};

describe.each([
  // Every link of Highline, a sample of the 405 and 616 of the two others.
  ['highline', 185],
  ['tranquility', 130],
  ['landfall', 130],
])('an ordered bot on %s', (map, most) => {
  it('flies every link without a fall', () => {
    const l = lone(map);
    const links = linksOf(l, most);
    expect(links.length).toBeGreaterThan(120);
    const ends = links.map(e => fly(l, e));
    expect(ends.filter(r => r === 'fell')).toEqual([]);
    // One link of Landfall's sample starts from a run-up a wall crosses: walked round, not a fall.
    expect(ends.filter(r => r === 'short').length).toBeLessThanOrEqual(1);
  }, 60_000);

  it('makes the jump though shoved short in mid-flight', () => {
    const l = lone(map);
    const links = linksOf(l, most / 3);
    const ends = links.map(e =>
      fly(l, e, air => {
        if (air === 12) {
          [l.s.vx, l.s.vz] = [-0.2 * l.s.vx, -0.2 * l.s.vz];
        }
      }),
    );
    expect(ends.filter(r => r === 'fell')).toEqual([]);
  }, 60_000);
});

/** Highline's jump up off the plaza's beam, over the void. */
const gap = (l: Lone) =>
  navOf(l.room.world)
    .out.flat()
    .find(e => e.legs?.at(-1)?.k === 'leap' && e.from![2] === 138 && e.end![2] === 150)!;

/** Runs `n` ticks; the most it moved in one of them, and whether it fell. */
const run = (l: Lone, n: number) => {
  let most = 0;
  for (let k = 0; k < n; k++) {
    const { x, y, z } = l.s;
    l.room.tick();
    if (l.s.ev & EV.RESPAWN || l.s.down) {
      return { fell: true, most };
    }
    most = Math.max(most, Math.hypot(l.s.x - x, l.s.y - y, l.s.z - z));
  }
  return { fell: false, most };
};

/** On the way over the gap of Highline, off the floor. */
const over = () => {
  const l = lone('highline');
  start(l, gap(l));
  do {
    l.room.tick();
  } while (l.s.ground);
  ticks(l.room, 3);
  return l;
};

/** Metres a tick a body flies at most (a dash): no jump in place. */
const FLIGHT = 0.4;

describe('a fall under an order', () => {
  it('is bent to the edge a little a tick, not put there', () => {
    const l = over();
    [l.s.vx, l.s.vz] = [3, -1];
    const r = run(l, 240);
    expect(r.fell).toBe(false);
    expect(r.most).toBeLessThan(FLIGHT);
    expect(l.s.y).toBeGreaterThan(17);
  });

  it('comes back from a step off the edge', () => {
    const l = lone('highline');
    start(l, gap(l));
    ticks(l.room, 2);
    // Beside the beam, over the void, walking on.
    Object.assign(l.s, { x: l.s.x + 1.5, mode: MODE.AIR, ground: false, vy: -1 });
    const r = run(l, 240);
    expect(r.fell).toBe(false);
    expect(r.most).toBeLessThan(FLIGHT);
    expect(l.mind.sure.bent).toBe(false);
  });

  it('is left to itself from the sky: no jump it missed', () => {
    const l = lone('highline');
    start(l, gap(l));
    ticks(l.room, 2);
    for (let k = 0; k < 30; k++) {
      Object.assign(l.s, { y: 200, vy: 0 });
      l.room.tick();
      expect(l.s.y).toBeGreaterThan(199);
      expect(l.mind.sure.bent).toBe(false);
    }
  });

  it('is left to itself when an enemy throws the body: a blast, a bump', () => {
    const blast = over();
    // Under the roofs' edges, out of the hands' reach, with the health to live through it.
    Object.assign(blast.s, { y: blast.s.y - 3, hp: 50 });
    const { x, y, z } = blast.s;
    const a = {
      t: 10,
      last: 0,
      shells: [{ x: x - 2, y: y - 0.5, z, hit: 10 }],
      locked: () => false,
    };
    shell(blast.room, a as unknown as Assault, [blast.bot]);
    expect(blast.s.stun).toBeGreaterThan(0);
    expect(run(blast, 300).fell).toBe(true);
    const bump = over();
    bump.s.y -= 3;
    stumble(bump.s, 1, 0);
    expect(run(bump, 300).fell).toBe(true);
  });
});

describe('the sure jumps', () => {
  it('are no unordered bot’s: the same shove off the beam drops it', () => {
    const [bidden, free] = [over(), over()];
    free.room.orders.clear();
    for (const { s } of [bidden, free]) {
      Object.assign(s, { x: s.x + 3, y: s.y - 1, vx: 3, vy: -2, vz: 0, jumps: 0, dashes: 0 });
    }
    expect(run(bidden, 300).fell).toBe(false);
    expect(run(free, 300).fell).toBe(true);
  });

  it('run for ordered fighters alone, the hero while his bot plays him, never by hand', () => {
    const m = createMatch({ ...FULL, map: 'highline', seed: 5 }, () => () => {});
    join(m.room, 'hero');
    m.seat();
    m.start();
    m.tactics.setup(m.human()!.info.id);
    m.go();
    const hero = m.human()!;
    const seen = new Set<unknown>();
    const spy = vi.spyOn(Sure.prototype, 'after').mockImplementation(p => void seen.add(p));
    ticks(m.room, 30);
    expect(seen.has(hero.state)).toBe(true);
    expect(seen.size).toBeGreaterThan(8);
    m.tactics.possess(true);
    seen.clear();
    ticks(m.room, 30);
    expect(seen.has(hero.state)).toBe(false);
    m.room.orders.clear();
    seen.clear();
    ticks(m.room, 1);
    expect(seen.size).toBe(0);
    spy.mockRestore();
    m.destroy();
  });
});
