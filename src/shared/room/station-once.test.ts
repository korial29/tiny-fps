// The station's button serves once (the user, 2026-12-11): once a team in capture the flag, once
// in all in deathmatch (the strike kills all but who armed it), once by the humans in survival.
import { describe, expect, it } from 'vitest';
import { FFA } from '../deathmatch';
import { STILL } from '../physics';
import { Room } from '../room';
import { PHASE, STATION } from '../station';
import { HUMANS, XENOS } from '../survival';
import { MODE } from '../types';
import type { Conn, Rules } from '../types';
import type { Player } from './shared';

/** A room of `n` people, none sending an input, and a press at the console's foot for any of them. */
const setup = (rules: Partial<Rules>, n: number) => {
  const room = new Room(rules);
  for (let k = 0; k < n; k++) {
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: `p${k}` }));
  }
  const def = room.world.def.station!;
  const [lo] = def.post;
  const people = (): Player[] => room.players().filter(p => !p.bot);
  const press = (p: Player): boolean => {
    Object.assign(p.state, STILL, {
      x: lo[0] - 0.6,
      y: lo[1],
      z: (def.post[0][2] + def.post[1][2]) / 2,
      mode: MODE.GROUND,
      hp: p.state.hp || 100,
      down: 0,
    });
    return room.press(p);
  };
  /** Ticks until the station stands READY again (the strike's or the cancel's recharge over). */
  const recharge = () => {
    for (let k = 0; k < STATION.ARM + STATION.COOL + 2 && room.station.phase !== PHASE.READY; k++) {
      room.tick();
    }
  };
  return { room, people, press, recharge };
};

describe('the station serves once', () => {
  it('lets each team arm once in capture the flag; a cancel uses nothing', () => {
    const { room, people, press, recharge } = setup({ map: 'tranquility' }, 2);
    const [red, blue] = people();
    expect([red.info.team, blue.info.team]).toEqual([0, 1]);
    press(red);
    expect(room.station.phase).toBe(PHASE.ARMED);
    press(blue);
    expect(room.station.phase).toBe(PHASE.COOL);
    recharge();
    press(red);
    expect(room.station.phase).toBe(PHASE.READY);
    press(blue);
    expect([room.station.phase, room.station.team]).toEqual([PHASE.ARMED, 1]);
    recharge();
    press(red);
    press(blue);
    expect([room.station.phase, room.station.wire().used]).toEqual([PHASE.READY, 3]);
  });

  it('is armed once a match in deathmatch, and the strike kills all but who armed it', () => {
    const { room, people, press, recharge } = setup({ map: 'tranquility', mode: 'deathmatch' }, 3);
    const [a, b, c] = people();
    expect(new Set([a, b, c].map(p => p.info.team)).size).toBe(3);
    expect([a, b, c].every(p => p.info.team >= FFA)).toBe(true);
    expect(press(a)).toBe(true);
    expect([room.station.phase, room.station.team]).toEqual([PHASE.ARMED, a.info.team]);
    for (let k = 0; k < STATION.ARM; k++) {
      room.tick();
    }
    expect(room.station.phase).toBe(PHASE.STRUCK);
    expect([a, b, c].map(p => p.state.down > 0)).toEqual([false, true, true]);
    recharge();
    for (const p of [a, b, c]) {
      press(p);
      expect(room.station.phase).toBe(PHASE.READY);
    }
  });

  it('is cancelled in deathmatch by any other player', () => {
    const { room, people, press } = setup({ map: 'tranquility', mode: 'deathmatch' }, 3);
    const [a, , c] = people();
    press(a);
    press(a);
    expect(room.station.phase).toBe(PHASE.ARMED);
    press(c);
    expect(room.station.phase).toBe(PHASE.COOL);
  });

  it('in survival, is armed once by the humans and never pressed by a xenomorph', () => {
    const { room, people, press } = setup({ map: 'landfall', mode: 'survival' }, 2);
    const [human, other] = people();
    expect(human.info.team).toBe(HUMANS);
    other.info.team = XENOS;
    expect(press(other)).toBe(false);
    expect(room.station.phase).toBe(PHASE.READY);
    expect(press(human)).toBe(true);
    expect(room.station.phase).toBe(PHASE.ARMED);
    // Nor does a xenomorph cancel it.
    expect(press(other)).toBe(false);
    expect(room.station.phase).toBe(PHASE.ARMED);
    // The station alone ticked: the horde would end the match, and a new match resets it.
    while (room.station.phase !== PHASE.READY) {
      room.station.tick();
    }
    press(human);
    expect(room.station.phase).toBe(PHASE.READY);
  });

  it('sends no xenomorph bot to the bunker in survival, even to cancel', () => {
    const { room, people, press } = setup({ map: 'landfall', mode: 'survival', bots: 6 }, 1);
    // The horde comes in waves: one of the humans' bots stands in for a xenomorph bot.
    const xeno = room.players().find(p => p.bot)!;
    xeno.info.team = XENOS;
    (room.ctf as unknown as { clock: number }).clock -= 160 * 60;
    press(people()[0]);
    expect(room.station.phase).toBe(PHASE.ARMED);
    expect(room.errands(room.players()).has(xeno.info.id)).toBe(false);
    // Nor, the humans' strike over, to arm it.
    while (room.station.phase !== PHASE.READY) {
      room.station.tick();
    }
    expect(room.errands(room.players()).has(xeno.info.id)).toBe(false);
  });
});
