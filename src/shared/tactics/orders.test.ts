import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { decodeTactics, encodeTactics } from '../protocol/tactics';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { createMatch } from './match';
import { landingOf } from './reinforce';
import { ordersOf } from './squads';
import { frameOf } from './view';

const every: Every = () => () => {};

const deployed = () => {
  const m = createMatch({ ...FULL, seed: 3, side: 0 }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  const send = (msg: object) => m.room.receive(c, JSON.stringify(msg));
  send({ t: 'ready' });
  m.room.tick();
  const sq = m.tactics.squads().find(s => s.team === 0 && s.n === 0)!;
  return { room: m.room, t: m.tactics, send, sq };
};

describe('the orders of the menu', () => {
  it('fall back to the landing zone, or to a held point nearer, chasing nobody', () => {
    const { room, t, send, sq } = deployed();
    const p = t.points()[1];
    for (const id of sq.ids) {
      Object.assign(t.alive(id)!, { x: p.at[0], y: p.at[1], z: p.at[2] });
    }
    // The point it stands on is no place to fall back to, held or not.
    p.owner = 0;
    send({ t: 'order', squads: [0], kind: 'retreat' });
    expect(sq.command).toEqual({ kind: 'move', at: landingOf(room.world, 0), why: 'retreat' });
    expect(sq.aggressive).toBe(true);
    for (const o of ordersOf(room.world, sq, t.alive).values()) {
      expect(o.chase).toBeUndefined();
    }
    t.points()[0].owner = 0;
    send({ t: 'order', squads: [0], kind: 'retreat' });
    expect(sq.command).toMatchObject({ at: t.points()[0].at, why: 'retreat' });
  });

  it('take a named formation where the squad holds, and a stance by name', () => {
    const { room, t, send, sq } = deployed();
    send({ t: 'order', squads: [0], kind: 'formation', arg: 'circle' });
    expect(sq.formation).toBe('circle');
    expect(sq.command).toMatchObject({ kind: 'move', why: 'form' });
    // It stays laid: the squad takes no cover on its own there.
    for (let k = 0; k < 5 * TICK_HZ; k++) {
      room.tick();
    }
    expect(sq.command).toMatchObject({ why: 'form' });
    send({ t: 'order', squads: [0], kind: 'stance', arg: 0 });
    send({ t: 'order', squads: [0], kind: 'stance', arg: 0 });
    expect(sq.aggressive).toBe(false);
    // Over the wire, every formation and the retreat.
    send({ t: 'order', squads: [0], kind: 'formation', arg: 'block' });
    send({ t: 'order', squads: [0], kind: 'retreat' });
    const q = decodeTactics(encodeTactics(frameOf(room, t, 0)))!.squads[0];
    expect(q).toMatchObject({ order: 'retreat', formation: 5, aggressive: false });
    expect(q.at).toBeDefined();
  });
});
