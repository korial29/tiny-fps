import { describe, expect, it, vi } from 'vitest';
import { Bot } from './index';
import { ROLE } from '../kit';
import { navBuilt } from '../nav';
import { Room } from '../room';
import { FLAG } from '../types';
import type { World } from '../world';
import { join, roster, sides, snap, ticks } from '../../../test/bot';

describe('Room: bots', () => {
  it('fills the room up to rules.bots once a person joins, the teams even', () => {
    const room = new Room({ bots: 4 });
    const a = join(room, 'me');
    const { players, host, you } = roster(a);
    expect(players).toHaveLength(4);
    expect(players.filter(p => p.bot).map(p => p.name)).toEqual([
      'Ada (bot)',
      'Bix (bot)',
      'Cog (bot)',
    ]);
    expect(players.find(p => p.id === you)).not.toHaveProperty('bot');
    expect(sides(a)).toEqual([2, 2]);
    // A bot never hosts, and a room of bots alone is empty.
    expect(host).toBe(you);
    expect(room.size).toBe(1);
  });

  it('gives a joiner a bot’s place, and the bot’s back when he leaves', () => {
    const room = new Room({ bots: 4 });
    const a = join(room, 'a');
    const b = join(room, 'b');
    expect(roster(b).players).toHaveLength(4);
    expect(roster(b).players.filter(p => p.bot)).toHaveLength(2);
    expect(sides(b)).toEqual([2, 2]);
    room.disconnect(b);
    expect(roster(a).players).toHaveLength(4);
    expect(roster(a).players.filter(p => p.bot)).toHaveLength(3);
    expect(sides(a)).toEqual([2, 2]);
  });

  it('lets people beyond rules.bots in with no bot left, and takes the bots away with the last person', () => {
    const room = new Room({ bots: 2 });
    const [a, b, c] = [join(room, 'a'), join(room, 'b'), join(room, 'c')];
    expect(roster(c).players.filter(p => p.bot)).toEqual([]);
    expect(roster(c).players).toHaveLength(3);
    [a, b, c].forEach(p => room.disconnect(p));
    expect(room.size).toBe(0);
    // Nobody is left, no bot either: the next person gets the first id.
    const d = join(room, 'd');
    expect(roster(d).you).toBe(0);
    expect(roster(d).players).toHaveLength(2);
  });

  it('sends one roster for a join and the bots it brings', () => {
    const room = new Room({ bots: 8 });
    const a = join(room);
    expect(a.texts.filter(m => m.t === 'roster')).toHaveLength(1);
    expect(roster(a).players).toHaveLength(8);
  });

  it('gives a joiner no id a bot let go of in the same tick', () => {
    const room = new Room({ bots: 4 });
    join(room, 'a');
    const gone = roster(join(room, 'b'));
    const ids = gone.players.map(p => p.id);
    // The bot that made room had id 3: the joiner is drawn as nobody's old self.
    expect(ids).not.toContain(3);
    expect(gone.you).toBe(4);
  });

  it('names a bot by the first name no bot here bears', () => {
    const room = new Room({ bots: 4 });
    const a = join(room, 'a');
    const b = join(room, 'b');
    room.disconnect(b);
    const bots = roster(a)
      .players.filter(p => p.bot)
      .map(p => p.name);
    expect(bots.sort()).toEqual(['Ada (bot)', 'Bix (bot)', 'Cog (bot)']);
  });

  it('builds the bots’ map when the room loads its world, not in a tick', () => {
    const world = (r: Room) => (r as unknown as { world: World }).world;
    expect(navBuilt(world(new Room({ bots: 2 })))).toBe(true);
    // Capture the flag's camps are walked on that map too (respawn/camp.ts), bots or not.
    expect(navBuilt(world(new Room()))).toBe(true);
    // The landing has no camps: its room without bots builds none.
    expect(navBuilt(world(new Room({ map: 'landfall', mode: 'assault' })))).toBe(false);
  });

  it('tells a player who watches a bot what it is up to, ten times a second, until he stops', () => {
    const room = new Room({ bots: 2 });
    const a = join(room);
    const bot = roster(a).players.find(p => p.bot)!;
    room.receive(a, JSON.stringify({ t: 'watch', id: bot.id }));
    ticks(room, 60);
    const views = a.texts.filter(m => m.t === 'bot');
    expect(views.length).toBe(10);
    const v = views.at(-1)!;
    expect(v).toMatchObject({ id: bot.id, why: expect.any(String), doing: expect.any(String) });
    if (v.t === 'bot') {
      expect(v.path.length).toBeGreaterThan(0);
      expect(v.next).toBeLessThan(v.path.length);
    }
    room.receive(a, JSON.stringify({ t: 'watch' }));
    ticks(room, 60);
    expect(a.texts.filter(m => m.t === 'bot')).toHaveLength(10);
  });

  it('points its view at the first point of no way before it plans one', () => {
    expect(new Bot(0).view()).toMatchObject({ path: [], next: 0, doing: 'no way' });
  });

  it('builds no bot view while nobody watches', () => {
    const view = vi.spyOn(Bot.prototype, 'view');
    const room = new Room({ bots: 8 });
    join(room);
    ticks(room, 60);
    expect(view).not.toHaveBeenCalled();
    view.mockRestore();
  });

  it('takes no bot without the rule', () => {
    const room = new Room();
    const a = join(room);
    expect(roster(a).players).toHaveLength(1);
  });

  it('plays a bot that takes the enemy flag across HIGHLINE and brings it home', () => {
    const room = new Room({ bots: 2 });
    const a = join(room);
    let took = false;
    for (let s = 0; s < 120 && !(a.bins.length && snap(a).score[1]); s++) {
      ticks(room, 60);
      took ||= snap(a).flags[0].state === FLAG.CARRIED;
    }
    expect(took).toBe(true);
    expect(snap(a).score).toEqual([0, 1]);
  });

  it('plays bots that take a flag on the moon', () => {
    const room = new Room({ bots: 2, map: 'tranquility' });
    const a = join(room);
    let took = false;
    for (let s = 0; s < 120 && !took; s++) {
      ticks(room, 60);
      took = snap(a).flags[0].state !== FLAG.HOME;
    }
    expect(took).toBe(true);
  });

  it('gives each team’s bots the marine first, then the classes it lacks (the user, 2026-12-09)', () => {
    const room = new Room({ bots: 4 });
    const a = join(room);
    const bots = roster(a).players.filter(p => p.bot);
    // Blue, red, blue: each team's first bot is a marine, blue's second a ninja.
    expect(bots.map(p => [p.name, p.team, p.role])).toEqual([
      ['Ada (bot)', 1, ROLE.MARINE],
      ['Bix (bot)', 0, ROLE.MARINE],
      ['Cog (bot)', 1, ROLE.NINJA],
    ]);
  });

  for (const [name, role] of [
    ['ninja', ROLE.NINJA],
    ['xenomorph', ROLE.XENO],
  ] as const) {
    it(`plays a ${name} bot that takes the enemy flag across HIGHLINE and brings it home`, () => {
      const room = new Room({ bots: 2 });
      const a = join(room);
      for (const p of room['players']()) {
        if (p.bot) {
          p.info.role = role;
        }
      }
      for (let s = 0; s < 180 && !(a.bins.length && snap(a).score[1]); s++) {
        ticks(room, 60);
      }
      expect(snap(a).score).toEqual([0, 1]);
    });
  }

  it('keeps a match of bots going without a fault', () => {
    const room = new Room({ bots: 8 });
    const a = join(room);
    ticks(room, 60 * 120);
    const { players } = snap(a);
    expect(players).toHaveLength(8);
    expect(players.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  });
});
