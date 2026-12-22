// The weapons of the landing's spawns (assault/arms.ts, the user, 2026-12-22): each class's own at
// the barge, the next one's once a bunker fell and the rear, none in the other modes, the rank's in a
// ranked room, and those of a new class taken in play.
import { describe, expect, it } from 'vitest';
import { AMMO_MAX, GUN_MAG, NADE_MAX, RIFLE_CLIP, RIFLE_MAX } from '../constants/guns';
import { ROLE } from '../kit';
import { SHURIKEN_HAND, SHURIKEN_MAX } from '../ninja/constants';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { build } from '../world';
import type { PlayerState, Rules } from '../types';
import { ARENA, input, peer, ticks } from '../../../test/room';
import { BEACHHEAD } from '../../../test/assault';
import { createPredictor } from '../../client/play/predict';
import { decodeSnapshot } from '../protocol/decode';
import { RUN_TICKS, WAVE_TICKS } from '.';
import { DEFEND_DOWN } from './data';

const NOTHING = {
  ammo: -1,
  blade: false,
  side: -1,
  rail: -1,
  rifle: -1,
  nades: 0,
  flak: -1,
  rockets: -1,
};
const KIT: [name: string, role: number, has: Partial<PlayerState>][] = [
  [
    'marine',
    ROLE.MARINE,
    {
      ...NOTHING,
      ammo: AMMO_MAX,
      mag: GUN_MAG,
      rifle: RIFLE_MAX,
      clip: RIFLE_CLIP,
      nades: NADE_MAX,
      rifled: true,
    },
  ],
  [
    'ninja',
    ROLE.NINJA,
    { ...NOTHING, blade: true, wield: true, side: SHURIKEN_MAX, sideMag: SHURIKEN_HAND },
  ],
  [
    'Hunter',
    ROLE.HUNTER,
    { ...NOTHING, blade: true, wield: true, side: AMMO_MAX, sideMag: GUN_MAG },
  ],
  ['xeno', ROLE.XENO, NOTHING],
];

/** A red and a blue of `role` after the room's first tick. */
const setup = (role: number, rules: Partial<Rules> = { mode: 'assault' }, def = BEACHHEAD) => {
  const room = new Room({ bots: 0, ...rules }, def);
  const conns = ['red', 'blue'].map(name => {
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name, role }));
    return c;
  });
  room.tick();
  const [red, blue] = conns.map(c => room['peers'].get(c)!);
  return { room, conns, red, blue };
};
/** `p` with nothing left and down. */
const kill = (room: Room, p: Player) => {
  room.harm(p, 100);
  expect(p.state).toMatchObject({ ...NOTHING, down: expect.any(Number) });
};

describe('the weapons of the landing’s spawns', () => {
  it.each(KIT)(
    'gives the %s his own at the barge, the next one once a bunker fell and the rear',
    (_, role, has) => {
      const { room, conns, red, blue } = setup(role);
      const a = room.ctf.assault!;
      expect(a.aboard.has(red.info.id)).toBe(true);
      expect(red.state).toMatchObject(has);
      expect(blue.state).toMatchObject(has);
      // Back at the rear, his own inputs running his count down.
      ticks(room, RUN_TICKS + 1);
      kill(room, blue);
      let seq = 0;
      for (let k = 0; k < (DEFEND_DOWN + 1) * 60 && blue.state.down; k++) {
        room.receive(conns[1], input(seq++));
        room.tick();
      }
      expect(blue.state.down).toBe(0);
      expect(blue.state).toMatchObject(has);
      // Back in a barge, and in one again once a bunker fell.
      kill(room, red);
      const next = () => ticks(room, WAVE_TICKS - (a.t % WAVE_TICKS));
      next();
      expect(a.aboard.has(red.info.id)).toBe(true);
      expect(red.state).toMatchObject(has);
      ticks(room, RUN_TICKS + 1);
      a.fallen[0] = true;
      kill(room, red);
      next();
      expect([red.state.down, a.aboard.has(red.info.id)]).toEqual([0, true]);
      expect(red.state).toMatchObject(has);
    },
  );

  it.each(KIT)('gives the %s none of them in capture the flag', (_, role) => {
    const { red, blue } = setup(role, { mode: 'ctf' }, ARENA);
    const own = role === ROLE.NINJA || role === ROLE.HUNTER;
    for (const p of [red, blue]) {
      expect(p.state).toMatchObject({ ...NOTHING, blade: own, wield: own });
    }
  });

  it('leaves a ranked room its rank’s weapons', () => {
    const { red } = setup(ROLE.MARINE, { mode: 'assault', ranked: true });
    // Rank 1: the pistol alone.
    expect(red.state.ammo).toBe(AMMO_MAX);
    expect(red.state.rifle).toBe(-1);
  });

  it('gives a new class taken in play its own, not the old one’s in its fields', () => {
    const { room, conns, blue } = setup(ROLE.MARINE);
    for (const [, role, has] of [KIT[2], KIT[3], KIT[0], KIT[1]]) {
      room.receive(conns[1], JSON.stringify({ t: 'body', role }));
      expect(blue.state).toMatchObject(has);
    }
  });

  it('keeps the kit through the client’s own steps', () => {
    const { room, conns, blue } = setup(ROLE.HUNTER);
    const pred = createPredictor(build(BEACHHEAD));
    pred.you(blue.info.id, 1, ROLE.HUNTER);
    ticks(room, 2);
    pred.snapshot(decodeSnapshot(conns[1].bins.at(-1)!)!, 0);
    pred.step({ keys: 0, yaw: 0, pitch: 0 }, 1);
    expect(pred.me(1)).toMatchObject(KIT[2][2]);
  });
});
