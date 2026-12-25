// A duel: two armies of the conquest set down in sight of each other and sent at each other, in the
// tactics' real room, with no commander, purchase, vehicle nor point to hold. The same options give
// the same fight.
import { TICK_HZ } from '../../src/shared/constants/core';
import { hash } from '../../src/shared/maths/hash';
import type { Kinds } from '../../src/shared/tactics/data';
import { createMatch, tacticsDef } from '../../src/shared/tactics/match';
import { centreOf } from '../../src/shared/tactics/squads';
import type { Conn } from '../../src/shared/types';
import { build } from '../../src/shared/world';
import type { World, WorldDef } from '../../src/shared/world';
import { LEVEL, LIMIT, LOOK, NEXT } from './data';
import { placeOf } from './place';
import type { Side } from './place';

export interface DuelOptions {
  map: string;
  /** The open map's seed. */
  open: number;
  /** The fight's: its place and the bots' chances. */
  seed: number;
  /** The two armies' squads kinds, and the squads each fields, by index into them. */
  armies: readonly [Kinds, Kinds];
  force: readonly number[];
  /** The first army takes the second's place and team: the same fight with the sides swapped. */
  swap: boolean;
}

/** A fighter put down by the enemy: the army that did it, its squad's kind, the weapon (ARM). */
export interface Kill {
  army: 0 | 1;
  kind: number;
  arm: number;
}

export interface Duel {
  /** The army that won, 0 or 1, or -1: as many up on both sides at the end. */
  winner: number;
  seconds: number;
  /** Each army's fighters up at the end. */
  up: [number, number];
  /** Each army's fighters down, by its squads' kind. */
  lost: [number[], number[]];
  kills: Kill[];
}

const still = () => () => {};

/** The last open map made, its buildings on it but no motor pool: a duel has no vehicle. */
let made: { key: string; def: WorldDef; world: World } | undefined;
const fieldOf = (map: string, open: number) => {
  const key = `${map} ${open}`;
  if (made?.key !== key) {
    const def: WorldDef = { ...tacticsDef(map, undefined, undefined, open).def };
    delete def.open;
    made = { key, def, world: build(def) };
  }
  return made;
};

/** The fight's map and places: the asked map, or the next one with room for them. */
const groundOf = (o: DuelOptions, sizes: readonly number[][]): { def: WorldDef; sides: Side[] } => {
  for (let open = o.open; ; open += NEXT) {
    const { def, world } = fieldOf(o.map, open);
    let draws = 0;
    const sides = placeOf(world, () => hash(o.seed, draws++, 0xd0e1), [sizes[0], sizes[1]]);
    if (sides) {
      return { def, sides };
    }
  }
};

export const fight = (o: DuelOptions): Duel => {
  const teamOf = (army: number) => (o.swap ? 1 - army : army);
  const [red, blue] = [0, 1].map(t => ({ kinds: o.armies[teamOf(t)], force: o.force }));
  const { def, sides } = groundOf(
    o,
    [red, blue].map(a => a.force.map(k => a.kinds[k].size)),
  );
  const m = createMatch(
    {
      map: o.map,
      def,
      seed: o.seed,
      foeSkill: LEVEL,
      player: red,
      enemy: blue,
    },
    still,
  );
  const { room, tactics: t } = m;
  room.wanted = () => room.rules.maxPlayers;
  room.fill();
  // Commanded by hand below: no commander's order, no purchase.
  const seat = { kind: 'human', force: o.force } as const;
  t.setupSeats([seat, seat]);
  m.start();
  m.go();

  const byId = new Map(room.players().map(p => [p.info.id, p]));
  /** Each fighter's army and squad's kind. */
  const who = new Map<number, { army: 0 | 1; kind: number }>();
  for (const team of [0, 1]) {
    t.squads()
      .filter(s => s.team === team)
      .forEach((sq, n) =>
        sq.ids.forEach((id, k) => {
          const [x, y, z] = sides[team].squads[n][k];
          Object.assign(byId.get(id)!.state, {
            x,
            y,
            z,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: sides[team].yaw,
          });
          who.set(id, { army: teamOf(team) as 0 | 1, kind: sq.type });
        }),
      );
  }

  const out: Duel = { winner: -1, seconds: 0, up: [0, 0], lost: [[], []], kills: [] };
  // The room tells everyone each frag: one player's line is listened to.
  const line: Conn = room.players()[0].conn;
  line.send = d => {
    if (typeof d === 'string' && d.startsWith('{"t":"frag"')) {
      const { by, who: down, arm } = JSON.parse(d) as { by: number; who: number; arm: number };
      const killer = who.get(by);
      if (killer && killer.army !== who.get(down)?.army) {
        out.kills.push({ ...killer, arm });
      }
    }
  };

  /** Each squad at the enemy nearest its middle, again once he is down. */
  const send = () => {
    for (const sq of t.squads()) {
      const c = centreOf(sq, t.alive);
      if (!c || (sq.command.kind === 'attack' && t.alive(sq.command.foe))) {
        continue;
      }
      const [foe] = [...who.keys()]
        .filter(id => byId.get(id)!.info.team !== sq.team)
        .flatMap(id => {
          const p = t.alive(id);
          return p ? [{ id, d: Math.hypot(p.x - c[0], p.z - c[2]) }] : [];
        })
        .sort((a, b) => a.d - b.d);
      if (foe) {
        t.attack(sq, foe.id);
      }
    }
  };

  let ticks = 0;
  const count = (army: number) =>
    [...who].filter(([id, w]) => w.army === army && t.alive(id)).length;
  do {
    if (ticks % (LOOK * TICK_HZ) === 0) {
      send();
    }
    room.tick();
    ticks++;
    out.up = [count(0), count(1)];
  } while (out.up[0] && out.up[1] && ticks < LIMIT * TICK_HZ);
  out.seconds = ticks / TICK_HZ;
  out.winner = out.up[0] === out.up[1] ? -1 : +(out.up[1] > out.up[0]);
  for (const [id, { army, kind }] of who) {
    out.lost[army][kind] = (out.lost[army][kind] ?? 0) + +!t.alive(id);
  }
  m.destroy();
  return out;
};
