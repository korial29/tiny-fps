// The own player predicted in the Dictator's fight (boss/): the mode changes nothing of a red
// player's own steps (his class's kit, no pool of health of his own), so the client's prediction
// must agree with the host's exactly while the Dictator sits his throne and his first wave comes
// of halberd guards comes in. HIGHLINE, his lair's map, and his PALACE passed explicitly.
import { describe, expect, it } from 'vitest';
import { ATTACKERS, CAPTAIN, PHASE, WAVES } from '../../shared/boss/data';
import { HIGHLINE } from '../../shared/map';
import { norm } from '../../shared/physics';
import { PALACE_KEY } from '../../shared/palace/data';
import { PALACE } from '../../shared/palace/level';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KIND } from '../../shared/survival/crawler/data';
import { KEY } from '../../shared/types';
import type { PlayerState, Snapshot } from '../../shared/types';
import type { WorldDef } from '../../shared/world';
import { peer, roster } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw'] as const;
/** In float32, as the simulation has them: the view's angle alone comes in a double, whose last bits are the input's. */
const pick = (p: PlayerState) => Object.fromEntries(FIELDS.map(f => [f, Math.fround(p[f] ?? 0)]));

/** The own player walks and jumps where red comes in, his inputs `lag` ticks late, for `n` ticks. */
const run = (
  map: string,
  def: WorldDef,
  lag = 4,
  n = 150,
  before?: (room: Room) => void,
  turns = 0,
) => {
  const room = new Room({ mode: 'boss', map, bots: 4 }, def);
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  room.tick();
  before?.(room);
  const told = roster(conn);
  const teams = new Map(told.players.map(p => [p.id, p.team]));
  pred.you(me.info.id, me.info.team, undefined, teams);
  const sent: ArrayBuffer[] = [];
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let last: Snapshot | undefined;
  let seen = 0;
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      const keys = (k % 50 < 30 ? KEY.FORWARD : KEY.LEFT) | (k % 37 === 0 ? KEY.JUMP : 0);
      sent.push(encodeInput(pred.step({ keys, yaw: norm(0.3 + k * turns), pitch: 0 }, k * STEP)));
      const own = pred.me(1);
      predicted.push(own ? pick(own) : undefined);
    }
    const j = k - lag;
    if (j >= 0 && j < n) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0 && j < n) {
      host.push(pick(me.state));
    }
    for (; seen < conn.bins.length; seen++) {
      last = decodeSnapshot(conn.bins[seen])!;
      pred.snapshot(last, k * STEP);
    }
  }
  const differ = host.flatMap((h, j) =>
    !predicted[j] || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  return { differ, team: me.info.team, last, told };
};

describe('the own player predicted against the Dictator', () => {
  it.each([
    ['highline', HIGHLINE],
    [PALACE_KEY, PALACE],
  ])('agrees with the host exactly on %s, the fight on the wire', (map, def) => {
    const { differ, team, last, told } = run(map, def);
    expect(team).toBe(ATTACKERS);
    expect(told.boss).toBeGreaterThanOrEqual(0);
    expect(told.players.filter(p => p.kind === KIND.GUARD)).toHaveLength(WAVES[0]);
    expect(differ).toEqual([]);
    expect(last?.boss).toMatchObject({ phase: PHASE.THRONE, wave: 1, left: WAVES[0] });
  });

  it('agrees with it still as the guards’ chief fights him alone, but for the ticks a blow of his takes to come', () => {
    let hits = 0;
    const { differ, last } = run(
      PALACE_KEY,
      PALACE,
      4,
      900,
      room => {
        const throne = room.ctf.boss!;
        const guards = () => room.players().filter(p => throne.guards.includes(p.info.id));
        while (throne.wave < WAVES.length) {
          guards().forEach(g => room.harm(g, Infinity));
          room.tick();
        }
        guards().forEach(g => !g.info.chief && room.harm(g, Infinity));
        const [he] = guards().filter(g => g.info.chief);
        const [man] = room.humans();
        Object.assign(he.state, { x: 0, y: 0, z: 4, vx: 0, vy: 0, vz: 0 });
        Object.assign(man.state, { x: 0, y: 0, z: 14, vx: 0, vy: 0, vz: 0 });
        const { harm } = room;
        room.harm = function (this: Room, foe, hp, ...rest) {
          if (foe === man) {
            hits++;
            return harm.call(this, foe, 0, ...rest);
          }
          return harm.call(this, foe, hp, ...rest);
        };
        // Round and round, within his reach.
      },
      0.03,
    );
    expect(last?.boss?.chief).toMatchObject({ of: CAPTAIN.hp.marine });
    expect(hits).toBeGreaterThan(0);
    // A throw is told, never guessed: what he had sent meanwhile, and no more.
    expect(differ.length).toBeLessThanOrEqual(hits * 6);
  });
});
