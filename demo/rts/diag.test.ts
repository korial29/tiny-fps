// A diagnosis harness (lot 1c, 2026-12-19), run by hand: DIAG=<file> npx vitest run demo/rts/diag.test.ts
// Both sides' squads ordered the same way on Highline, no respawn, for a few seeds (idle ticks
// before the orders); kills and deaths per side and class written to <file>.
import { appendFileSync } from 'node:fs';
import { describe, it } from 'vitest';
import { TICK_HZ } from '../../src/shared/constants/core';
import { Room } from '../../src/shared/room';
import { join } from '../../test/bot';
import { SQUAD_NAMES } from './data';
import { createTactics } from './tactics';

const OUT = process.env.DIAG;
const B: [number, number, number] = [44, 17.2, 120];

const match = (seed: number, mirrored: boolean, seconds = 90) => {
  const room = new Room({
    map: 'highline',
    bots: 24,
    maxPlayers: 24,
    botSkill: 4,
    scoreLimit: 120,
    timeLimit: 1800,
  });
  join(room, 'hero');
  const t = createTactics(room, 'highline', { commander: !mirrored });
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  const hero = room.players().find(p => !p.bot)!;
  t.setup(hero.info.id);
  for (let k = 0; k < seed * 37; k++) {
    room.tick();
  }
  // The hero is out of it: put down at once (his side plays 11).
  hero.state.down = 30;
  for (const sq of t.squads()) {
    if (mirrored || sq.team === t.team()) {
      t.move(sq, B);
    }
  }
  // The baseline: no order at all, the bots play their own capture the flag (no respawn still).
  if (process.env.NOORDER) {
    const after = t.after;
    room.tick = () => {
      tick();
      after();
      room.orders.clear();
    };
  }
  // Per class: ticks sampled with an enemy up within 25 m, and of those how many it fought him.
  const near = new Map<number, [number, number]>();
  const roleOf = (id: number) => room.players().find(p => p.info.id === id)!.info.role ?? 0;
  for (let k = 0; k < seconds * TICK_HZ && !room.ctf.over; k++) {
    room.tick();
    if (k % 10 === 0) {
      const ps = room.players();
      for (const p of ps) {
        if (!p.bot || p.state.down) {
          continue;
        }
        const close = ps.some(
          q =>
            q.info.team !== p.info.team &&
            !q.state.down &&
            Math.hypot(q.state.x - p.state.x, q.state.z - p.state.z) < 25,
        );
        if (close) {
          const r = near.get(roleOf(p.info.id)) ?? [0, 0];
          r[0]++;
          r[1] += p.bot.view().foe >= 0 ? 1 : 0;
          near.set(roleOf(p.info.id), r);
        }
      }
    }
  }
  if (OUT) {
    appendFileSync(OUT, `engaged ${JSON.stringify([...near])}\n`);
  }
  const frags = new Map(room.ctf.tally().map(x => [x.id, x.frags]));
  const state = (id: number) => room.players().find(p => p.info.id === id)!.state;
  const rows = t.squads().map(sq => ({
    side: sq.team,
    squad: SQUAD_NAMES[sq.n],
    kills: sq.ids.reduce((s, id) => s + (frags.get(id) ?? 0), 0),
    up: t.up(sq),
    shots: sq.ids.reduce((s, id) => s + state(id).shots, 0),
    hits: sq.ids.reduce((s, id) => s + state(id).hits, 0),
  }));
  return { seed, mirrored, s: Math.round(t.seconds()), rows };
};

describe.runIf(OUT)('diagnosis', () => {
  it('mirrored and asymmetric fights for B', () => {
    for (const mirrored of process.env.ASYM === '0' ? [true] : [true, false]) {
      for (
        let seed = +(process.env.SEED0 ?? 0);
        seed < (process.env.SEEDS ? +process.env.SEEDS : 4);
        seed++
      ) {
        const r = match(seed, mirrored);
        appendFileSync(
          OUT!,
          `${mirrored ? 'mirror' : 'asym'} seed ${seed} ${r.s}s ` +
            r.rows
              .map(x => `${'RB'[x.side]}-${x.squad} k${x.kills} up${x.up} s${x.shots} h${x.hits}`)
              .join(' | ') +
            '\n',
        );
      }
    }
  }, 600_000);
});
