import { afterEach, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import { setKin } from '../survival/crawler/kin';
import { animate } from './animate';
import type { Runner } from './types';

const at = (o: Partial<PlayerState>) =>
  ({
    ...STILL,
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...o,
  }) as PlayerState;
const LATCH = { lock: 100, foe: 9 };

describe('the weapon of a man a crawler kills', () => {
  afterEach(() => setKin([]));

  /** The states as drawn, frame after frame, of a player of `role`. */
  const drawn = (role: number) => {
    const book = new Map<number, Runner>();
    return (p: PlayerState) => {
      animate(book, [p], 1 / 60, undefined, undefined, [], undefined, new Map([[p.id, { role }]]));
      return book.get(p.id)!;
    };
  };
  const GUNS: [string, number, Partial<PlayerState>][] = [
    ['rifle', ROLE.MARINE, { rifled: true, rifle: 60 }],
    ['rail gun', ROLE.MARINE, { railed: true }],
    ['flak', ROLE.MARINE, { flaked: true, flak: 8 }],
    ['rocket launcher', ROLE.MARINE, { rocketed: true, rockets: 4 }],
    ['pistol', ROLE.MARINE, { ammo: 20 }],
    ['katana', ROLE.NINJA, { wield: true }],
    ['bow', ROLE.NINJA, { rifled: true, rifle: 9 }],
    ['kusarigama', ROLE.NINJA, { flaked: true, flak: 1 }],
    ['wrist blades', ROLE.HUNTER, { wield: true }],
  ];

  it.each(GUNS)(
    'is put away from the first tick to the body, and back after: %s',
    (_, role, gun) => {
      setKin([{ id: 9, kind: KIND.CRAWLER } as PlayerInfo]);
      const frame = drawn(role);
      expect(frame(at(gun)).empty).toBe(false);
      for (const now of [LATCH, { ...LATCH, lock: 1 }, { down: 200 }, { down: 1 }]) {
        const r = frame(at({ ...gun, ...now, charge: 9, zapping: true }));
        expect(r.empty).toBe(true);
        expect(r.p).toMatchObject({ fists: true, wield: false, railed: false, rifled: false });
        expect(r.p).toMatchObject({ flaked: false, rocketed: false, zapping: false, charge: 0 });
      }
      const back = frame(at(gun));
      expect(back.empty).toBe(false);
      expect(back.p).toMatchObject(gun);
    },
  );

  it('folds the Hunter’s repeater away too, though it leaves his hands free', () => {
    setKin([{ id: 9, kind: KIND.CRAWLER } as PlayerInfo]);
    const frame = drawn(ROLE.HUNTER);
    const gun = { flaked: true, flak: 8 };
    frame(at(gun));
    expect(frame(at(gun)).repeating).toBe(true);
    expect(frame(at({ ...gun, ...LATCH })).repeating).toBe(false);
    expect(frame(at({ ...gun, down: 9 })).repeating).toBe(false);
    expect(frame(at(gun)).repeating).toBe(true);
  });

  it('is in no zombie’s hand, and stays in the hand of one killed another way', () => {
    setKin([{ id: 1, kind: KIND.ZOMBIE, of: 2 } as PlayerInfo]);
    expect(drawn(ROLE.MARINE)(at({ rifled: true })).p.rifled).toBe(false);
    setKin([]);
    const frame = drawn(ROLE.MARINE);
    frame(at({ rifled: true }));
    expect(frame(at({ rifled: true, down: 100 })).p.rifled).toBe(true);
  });
});
