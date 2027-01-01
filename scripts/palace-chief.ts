// palace-chief: the last wave of the Dictator's guards, then their chief alone (docs/BOSS.md "The waves"), fought in the conquest's own
// room by a machine in the player's seat and his three mates, each class and seed, to tune his health (src/shared/boss/data.ts CAPTAIN).
//
//   npx tsx scripts/palace-chief.ts [--roles marine,ninja,hunter] [--seeds 8] [--skill 4] [--men]
// --men: his men are fought too; without, they fall at once.
import { parseArgs } from 'node:util';
import { Bot } from '../src/shared/bot';
import type { Sight } from '../src/shared/bot';
import { SPECIAL } from '../src/shared/caves/chief/data';
import { TICK_HZ } from '../src/shared/constants/core';
import { ROLE } from '../src/shared/kit';
import { PALACE_KEY } from '../src/shared/palace/data';
import { PALACE } from '../src/shared/palace/level';
import { encodeInput } from '../src/shared/protocol/input';
import { Room } from '../src/shared/room';
import { hangsBack } from '../src/shared/room/caves/ward';
import { peer } from '../test/room';

const { values: o } = parseArgs({
  options: {
    roles: { type: 'string', default: 'marine,ninja,hunter' },
    seeds: { type: 'string', default: '8' },
    skill: { type: 'string', default: '4' },
    men: { type: 'boolean', default: false },
  },
});

const run = (role: number, seed: number) => {
  const room = new Room(
    {
      ...{ mode: 'boss', map: PALACE_KEY, bots: 8, maxPlayers: 12, ranked: true },
      ...{ botSkill: +o.skill, botRoles: { mates: role }, seed },
    },
    PALACE,
  );
  const conn = peer();
  conn.send = () => {};
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role, rank: 8 }));
  const [man] = room.humans();
  const seat = new Bot(100 + seed, +o.skill);
  let seq = 0;
  const step = () => {
    // He sees what a mate does, and thinks for himself with it.
    const mate = room.players().find(p => p.bot && p.info.team === 0 && !p.state.down);
    let saw: Sight | undefined;
    if (mate) {
      const { bot } = mate;
      const think = bot!.think.bind(bot);
      bot!.think = s => ((saw = s), think(s));
      room.tick();
      bot!.think = think;
    } else {
      room.tick();
    }
    if (saw && !man.state.down) {
      const me = { id: man.info.id, team: 0, state: man.state, byHand: true };
      const others = [saw.me, ...saw.others].filter(s => s.id !== me.id);
      const i = seat.think({ ...saw, me, others, kit: room.kit(man), errand: undefined });
      room.receive(conn, encodeInput({ ...i, seq: seq++ & 0xffff, view: room.ticks & 0xffff }));
    }
  };
  // The seed: how long they wait before the last wave.
  const throne = room.ctf.boss!;
  const men = () => room.players().filter(p => throne.guards.includes(p.info.id));
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 60 + 17 * seed; i++) {
      step();
    }
    men().forEach(g => room.harm(g, Infinity));
  }
  for (let i = 0; i < 300; i++) {
    step();
  }
  const chief = men().find(p => p.info.chief)!;
  const from = room.ticks;
  if (!o.men) {
    men().forEach(g => g !== chief && room.harm(g, Infinity));
  }
  while (hangsBack(room, chief) && room.ticks - from < 240 * TICK_HZ) {
    step();
  }
  const alone = room.ticks;
  const acts = [0, 0, 0, 0];
  const hurt = [0, 0];
  let [act, falls, down] = [0, 0, 0];
  const hp = new Map<number, number>();
  while (!chief.state.down && room.ticks - alone < 180 * TICK_HZ) {
    step();
    const now = throne.captain.duel?.act ?? 0;
    acts[now] += now && now !== act ? 1 : 0;
    act = now;
    falls += man.state.down && !down ? 1 : 0;
    down = man.state.down;
    for (const p of room.players().filter(q => q.info.team === 0)) {
      const lost = (hp.get(p.info.id) ?? 0) - p.state.hp;
      hurt[+!!p.bot] += lost > 0 ? lost : 0;
      hp.set(p.info.id, p.state.hp);
    }
  }
  return {
    ...{ men: (alone - from) / TICK_HZ, alone: (room.ticks - alone) / TICK_HZ },
    ...{ dead: !!chief.state.down, falls, hurt, acts },
  };
};

for (const role of o.roles.split(',')) {
  const all: number[] = [];
  for (let seed = 1; seed <= +o.seeds; seed++) {
    const r = run(ROLE[role.toUpperCase() as 'MARINE'], seed);
    all.push(r.alone);
    console.log(
      `${role} ${seed}: ${r.dead ? 'dead' : 'UP'} after ${r.alone.toFixed(0)} s alone (his men ${r.men.toFixed(0)} s),`,
      `slam ${r.acts[SPECIAL.SLAM]} crescent ${r.acts[SPECIAL.CRESCENT]} whirl ${r.acts[SPECIAL.WHIRL]},`,
      `hp lost: player ${r.hurt[0]}, mates ${r.hurt[1]}; player down ${r.falls}`,
    );
  }
  console.log(`${role}: ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(0)} s`);
}
