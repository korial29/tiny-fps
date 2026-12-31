// The guards' chief beaten (docs/CAVES.md "He gets away"; the user, 2026-12-31): he does not die in the caves. The last blow leaves him
// standing, the scene `escape` starts in that tick, and he is gone at its end; only then does the ship come.
import { describe, expect, it } from 'vitest';
import { act, across, ambush, caves, die, lie, walk } from '../../../../test/caves';
import { alone, arena, chiefOf, clearing, guards, men, place } from '../../../../test/caves-chief';
import { input, peer, roster } from '../../../../test/room';
import { crescentAt, ringAt } from '../../caves/chief/state';
import { SLAM, SPECIAL } from '../../caves/chief/data';
import { CHIEF, SCENE_TICKS, SKIP_AFTER } from '../../caves/data';
import { PART } from '../../caves/types';
import type { CavesDef, SceneDef } from '../../caves/types';
import { CUTS } from '../../constants/blade';
import { EXEC } from '../../constants/health';
import { ROLE } from '../../kit';
import { launch } from '../../plasma';
import { decodeSnapshot } from '../../protocol/decode';
import { FRAG } from '../../protocol/text';
import type { Room } from '../../room';
import { CUT, KEY, MODE } from '../../types';
import type { Player } from '../shared';

const ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const escape: SceneDef = {
  kind: 'escape',
  part: PART.PIT,
  // All of it: he stands in its zone all along, and it does not start.
  on: { min: [-50, 0, -50], max: [50, 5, 50] },
  path: [arena.at],
  camera: { at: [0, 3, -4], to: arena.at },
};
const over: Partial<CavesDef> = { scenes: [escape] };
/** He alone, one blow from the end. */
const last = (role?: number) => {
  const all = alone(role, over);
  all.chief.state.hp = 1;
  return all;
};
const wire = (room: Room) => room.ctf.wire().caves!;
const kills = (conn: ReturnType<typeof peer>) => conn.texts.filter(m => m.t === 'frag');
/** He stands, untouchable, in his scene, and nothing of his fight is left. */
const inScene = (room: Room, chief: Player, conn: ReturnType<typeof peer>) => {
  expect(wire(room)).toMatchObject({ scene: 0, done: 0, came: 0 });
  expect(wire(room).chief).toBeUndefined();
  expect(chief.state).toMatchObject({ hp: 1, down: 0, swing: 0, stun: 0, lock: 0, ground: true });
  expect(chief.state).toMatchObject({ mode: MODE.GROUND, vx: 0, vy: 0, vz: 0, y: 1 });
  expect(kills(conn)).toEqual([]);
};

describe('the last blow on the chief', () => {
  it('leaves him up, and starts his scene in the same tick', () => {
    const { room, man, chief, conn } = last();
    place(man, 6, -8);
    act(room, man);
    expect(wire(room).chief).toBeDefined();
    expect(room.harm(chief, 1, man)).toBe(false);
    act(room, man);
    inScene(room, chief, conn);
    expect(wire(room).t).toBe(0);
    // His face to the player.
    const to = Math.atan2(chief.state.x - man.state.x, chief.state.z - man.state.z);
    expect(Math.cos(to - chief.state.yaw)).toBeGreaterThan(0.999);
    // Nothing touches him, whatever is left to land.
    for (const hp of [1, 100, Infinity]) {
      expect(room.harm(chief, hp, man)).toBe(false);
    }
    act(room, man);
    inScene(room, chief, conn);
  });

  it('is no matter of zones: he stands in the scene’s from the first, and it does not start', () => {
    const { room, man } = alone(ROLE.MARINE, over);
    for (let k = 0; k < 60; k++) {
      act(room, man);
      expect(wire(room).scene).toBe(-1);
    }
  });

  it('does not come while one of his men stands: he hangs back, and turns it aside', () => {
    const { room, man } = clearing(ROLE.MARINE, 1, over);
    const chief = chiefOf(room);
    chief.state.hp = 1;
    expect(room.harm(chief, 4, man)).toBe(false);
    act(room, man);
    expect(wire(room).scene).toBe(-1);
    // His man dies as any man does, and is a kill.
    const [g] = men(room);
    expect(room.harm(g, Infinity, man)).toBe(true);
    expect(g.state.down).toBeGreaterThan(0);
  });

  it.each(ROLES)('ends his special, his rings, his crescents and his swing, by class %i', role => {
    const { room, man, chief, conn } = last(role);
    place(man, 0, 6);
    act(room, man);
    const { duel } = room.ctf.caves!;
    // Each about to meet the player as the blow falls.
    duel!.rings = [{ ...ringAt(man.state), t: 1 }];
    duel!.blades = [crescentAt({ x: 0, y: 1, z: 5.6 }, Math.PI)];
    Object.assign(chief.state, { swing: 31, cut: CUT.RIGHT });
    const { hp } = man.state;
    room.harm(chief, 1, man);
    act(room, man);
    inScene(room, chief, conn);
    for (let k = 0; k < SCENE_TICKS.escape + 60; k++) {
      act(room, man);
      expect(man.state.hp).toBe(hp);
    }
  });

  it('finds him on the ground for the scene, struck in the leap of his slam', () => {
    const { room, man, chief, conn } = last();
    place(man, 0, 2);
    act(room, man);
    const { duel, plan } = room.ctf.caves!;
    place(chief, 0, -8);
    Object.assign(chief.state, { swing: 0, stun: 0 });
    Object.assign(duel!, { act: SPECIAL.SLAM, t: 0 });
    plan.last = SPECIAL.SLAM;
    while (duel!.t < (SLAM.warn + SLAM.strike) / 2) {
      act(room, man);
    }
    expect(chief.state.y).toBeGreaterThan(1.5);
    room.harm(chief, 1, man);
    act(room, man);
    inScene(room, chief, conn);
  });
});

describe('his going', () => {
  const through = (skip: boolean) => {
    const { room, man, chief, conn } = last();
    room.world.caves!.called = true;
    room.harm(chief, 1, man);
    act(room, man);
    const { id } = chief.info;
    let n = 0;
    for (; wire(room).scene >= 0 && n < 1000; n++) {
      inScene(room, chief, conn);
      act(room, man, skip && n >= SKIP_AFTER ? KEY.USE : 0);
    }
    expect(n).toBe(skip ? SKIP_AFTER + 1 : SCENE_TICKS.escape);
    // Gone, no body left, his ambush over, and the ship on its way.
    expect(guards(room)).toHaveLength(0);
    expect(room.players().some(p => p.info.id === id)).toBe(false);
    expect(roster(conn).players.map(p => p.id)).not.toContain(id);
    expect(wire(room)).toMatchObject({ scene: -1, done: 1, came: 0 });
    act(room, man);
    expect(wire(room).came).toBe(1);
    // Once a match, and nobody comes back.
    for (let k = 0; k < 200; k++) {
      act(room, man);
      expect(wire(room).scene).toBe(-1);
    }
    expect(guards(room)).toHaveLength(0);
    expect(kills(conn)).toEqual([]);
    die(room, man);
    walk(room, man, 31);
    act(room, man);
    expect(guards(room)).toHaveLength(0);
    expect(wire(room).done).toBe(1);
  };
  it('comes at the scene’s end: the ship waits for it', () => through(false));
  it('comes as a key skips it', () => through(true));

  it('is at once in a level without the scene', () => {
    const { room, man, chief } = alone();
    chief.state.hp = 1;
    room.harm(chief, 1, man);
    act(room, man);
    expect(guards(room)).toHaveLength(0);
    expect(wire(room)).toMatchObject({ scene: -1, done: 1 });
  });

  it('leaves no shot of the player’s in the air', () => {
    const { room, man, chief } = last();
    place(man, 0, 20);
    room.shoot(man, room.ticks, { ...launch(man.state, man.info.team), id: 1, power: 5 });
    expect(room.balls.length).toBeGreaterThan(0);
    room.harm(chief, 1, man);
    act(room, man);
    expect(room.balls).toEqual([]);
  });
});

describe('the edges of it', () => {
  it('both down in the same tick, his fight starts afresh as after any death', () => {
    const { room, man, chief } = last();
    room.harm(chief, 1, man);
    room.harm(man, Infinity, chief);
    act(room, man);
    expect(wire(room)).toMatchObject({ scene: -1, done: 0 });
    lie(room, man);
    expect(man.state.down).toBe(0);
    walk(room, man, 31);
    act(room, man);
    expect(chiefOf(room).state.hp).toBe(CHIEF.hp.marine);
    // And can be won.
    const again = chiefOf(room);
    again.state.hp = 1;
    expect(room.harm(again, 1, man)).toBe(false);
    act(room, man);
    expect(wire(room).scene).toBe(0);
  });

  it('is all in each frame and in the roster, for a page that lost those before', () => {
    const { room, man, chief, conn } = last();
    room.harm(chief, 1, man);
    for (let k = 0; k < 200; k++) {
      act(room, man);
    }
    const s = decodeSnapshot(conn.bins.at(-1)! as never)!;
    expect(s.caves).toMatchObject({ scene: 0, done: 0 });
    expect(Math.abs(s.caves!.t - wire(room).t)).toBeLessThan(4);
    expect(s.players.find(p => p.id === chief.info.id)).toMatchObject({ hp: 1, down: 0 });
    expect(roster(conn).players.find(p => p.chief)?.id).toBe(chief.info.id);
  });

  it('is of a match that ends as his page goes: who comes next starts anew', () => {
    const { room, man, conn, chief } = last();
    room.harm(chief, 1, man);
    act(room, man);
    act(room, man);
    room.disconnect(conn);
    const back = peer();
    room.connect(back);
    room.receive(back, JSON.stringify({ t: 'join', name: 'a' }));
    for (let k = 0; k < 20; k++) {
      room.receive(back, input(k + 1, 0));
      room.tick();
    }
    expect(room.humans()).toHaveLength(1);
    expect(wire(room)).toMatchObject({ scene: -1, done: 0 });
    // Another, whole.
    expect(chiefOf(room).state.hp).toBe(CHIEF.hp.marine);
  });
});

describe('any weapon’s blow', () => {
  type Blow = (f: ReturnType<typeof last>) => void;
  const near = ({ room, man, chief }: ReturnType<typeof last>) => {
    place(chief, 0, -8, Math.PI);
    place(man, 0, -6.4);
    act(room, man);
    place(chief, 0, -8, Math.PI);
    place(man, 0, -6.4);
    act(room, man);
    chief.state.hp = 1;
  };
  const cut: Blow = f => {
    near(f);
    Object.assign(f.man.state, { blade: true, wield: true, cut: CUT.SLASH, guard: 0 });
    f.man.state.swing = CUTS[CUT.SLASH].ticks - CUTS[CUT.SLASH].strike;
    f.room.cut(f.man, f.room.ticks);
    f.man.state.swing = 0;
  };
  const ball: Blow = f => {
    near(f);
    const { room, man } = f;
    room.shoot(man, room.ticks, { ...launch(man.state, man.info.team), id: 9, power: 5 });
    for (let k = 0; k < 20 && wire(room).scene < 0; k++) {
      place(f.chief, 0, -8, Math.PI);
      act(room, man);
    }
  };
  const blast: Blow = f => {
    near(f);
    f.room.boom([0, 2, -8.6], f.man.info.id, f.man.info.team);
  };
  const fist: Blow = f => {
    near(f);
    place(f.man, 0, -6.9);
    act(f.room, f.man);
    Object.assign(f.man.state, { wield: false, blade: false, cut: 0, heavy: false });
    // A jab takes half a point.
    f.room.punch(f.man, f.room.ticks);
    f.room.punch(f.man, f.room.ticks);
  };
  const arc: Blow = f => {
    near(f);
    f.room.fry(f.chief, f.man);
  };
  const returned: Blow = f => {
    near(f);
    act(f.room, f.man);
    f.room.ctf.caves!.duel!.blades = [crescentAt({ x: 0, y: 1, z: -7 }, 0, true)];
    act(f.room, f.man);
  };
  const all: [string, number, Blow][] = [
    ['the marine’s ball', ROLE.MARINE, ball],
    ['the marine’s sabre', ROLE.MARINE, cut],
    ['a grenade', ROLE.MARINE, blast],
    ['a fist', ROLE.MARINE, fist],
    ['the rail gun', ROLE.MARINE, arc],
    ['the ninja’s katana', ROLE.NINJA, cut],
    ['the ninja’s ball', ROLE.NINJA, ball],
    ['a crescent sent back', ROLE.NINJA, returned],
    ['the Hunter’s blades', ROLE.HUNTER, cut],
    ['the Hunter’s ball', ROLE.HUNTER, ball],
    ['the Hunter’s rocket', ROLE.HUNTER, blast],
    ['the xeno’s claws', ROLE.XENO, fist],
  ];
  it.each(all)('%s has him get away', (_, role, blow) => {
    const f = last(role);
    blow(f);
    for (let k = 0; k < 2 && wire(f.room).scene < 0; k++) {
      act(f.room, f.man);
    }
    inScene(f.room, f.chief, f.conn);
    // Past it, the player is free.
    for (let k = 0; k <= SCENE_TICKS.escape; k++) {
      act(f.room, f.man);
    }
    expect(guards(f.room)).toHaveLength(0);
    const { x, z } = f.man.state;
    for (let k = 0; k < 90; k++) {
      act(f.room, f.man, KEY.FORWARD);
    }
    expect(Math.hypot(f.man.state.x - x, f.man.state.z - z)).toBeGreaterThan(1);
  });
});

describe('the glory kill', () => {
  it.each([...ROLES, ROLE.XENO])('does not take him, by class %i, but takes his men', role => {
    const taken = (chief: boolean) => {
      const { room, man } = clearing(role, chief ? 0 : 1, over);
      const foe = chief ? chiefOf(room) : men(room)[0];
      for (let k = 0; k < 2; k++) {
        place(foe, 0, -8, Math.PI);
        place(man, 0, -6.4);
        if (!chief) {
          place(chiefOf(room), 20, -8);
        }
        act(room, man);
      }
      place(foe, 0, -8, Math.PI);
      place(man, 0, -6.4);
      Object.assign(foe.state, { hp: 1, stun: 0, lock: 0 });
      Object.assign(man.state, { hp: 8, stun: 0, down: 0 });
      return [room.feast(man, room.ticks & 0xffff), man.state.lock ?? 0] as const;
    };
    expect(taken(true)).toEqual([false, 0]);
    const [men1, lock] = taken(false);
    expect(men1).toBe(true);
    expect(lock).toBeGreaterThan(role === ROLE.XENO ? 0 : EXEC.TICKS - 2);
  });
});

it('is the caves’ chief’s alone: any other of the room dies there', () => {
  const { room, man } = caves({
    ambushes: [ambush({ on: across(27), kind: 'zombie', count: 1 })],
    scenes: [escape],
  });
  walk(room, man, 31);
  const [z] = room.players().filter(p => p.bot);
  expect(room.harm(z, Infinity, man, FRAG.GLORY)).toBe(true);
});
