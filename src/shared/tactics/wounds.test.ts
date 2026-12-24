// No weapon kills a fresh fighter in one hit in a tactics match (the user, 2026-12-24), and the bow
// fully drawn and the harpoon still do everywhere else.
import { describe, expect, it } from 'vitest';
import { match } from '../../../test/weapon';
import { FULL_FORCES } from '../../../test/tactics';
import { join } from '../../../test/bot';
import { HARPOON, NADE_HP } from '../constants/guns';
import { ARROW } from '../ninja/constants';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import { FRAG } from '../protocol/text';
import { Room } from '../room';
import { LIMB } from '../types';
import type { PlayerState } from '../types';
import { WOUNDS } from './data';
import { createTactics } from './tactics';

/** Feet at y 1: his chest and his head. */
const [BODY, HEAD] = [1.9, 2.6];
type Hurt = Partial<Pick<PlayerState, 'hp' | 'armor'>>;

/** Bob, `hurt`, 10 m east of Cy, met by Cy's ball `power` at height `y`, in a tactics room or not. */
const hit = (power: number, hurt: Hurt = {}, y = BODY, tactics = true, fury = 0, share = 1) => {
  const m = match();
  const kit = m.room.kit.bind(m.room);
  m.room.kit = p => ({ ...kit(p), damage: share });
  if (tactics) {
    m.room.wounds = WOUNDS;
  }
  m.put(m.cy, 0, 0, { clip: 1, fury });
  m.put(m.bob, 10, 0, { armor: 0, ...hurt });
  const b: Flying = { ...launch(m.state(m.cy), 0), power, y, left: 30 };
  for (let k = 0; k < 40 && !b.burst; k++) {
    m.room['fly'](b, 30);
  }
  const { hp, armor = 0, down, lost } = m.state(m.bob);
  return { hp, armor, down: down > 0, lost };
};

const KINDS: [string, number, number, number][] = [
  // Its hp, and how much higher it leaves to strike the same place: an arrow falls on its way.
  ['a tapped arrow', ARROW, 2, 0.3],
  ['a half-drawn arrow', ARROW + 1, 4, 0.1],
  ['a full arrow', ARROW + 2, 5, 0.05],
  ['a harpoon', HARPOON, 5, 0],
];

describe.each(KINDS)('%s in a tactics match', (_, power, hp, up) => {
  it('wounds a fresh fighter, his armour first', () => {
    expect(hit(power, {}, BODY + up)).toMatchObject({ hp: 8 - hp, down: false });
    expect(hit(power, { armor: 2 }, BODY + up)).toMatchObject({ hp: 10 - hp, armor: 0 });
    expect(hit(power, { armor: 8 }, BODY + up)).toMatchObject({ hp: 8, armor: 8 - hp });
  });

  it('kills a wounded one, and takes a piece off then alone', () => {
    expect(hit(power, { hp: hp + 1 }, HEAD + up).down).toBe(true);
    expect(hit(power, { hp }, BODY + up).down).toBe(true);
    expect(hit(power, { hp: 3 }, HEAD + up)).toMatchObject({ down: true, lost: LIMB.HEAD });
    expect(hit(power, {}, HEAD + up).lost ?? LIMB.NONE).toBe(LIMB.NONE);
  });

  it('takes 6 at most, on the head and with a double damage', () => {
    expect(hit(power, { hp: 7 }, HEAD + up)).toMatchObject({
      hp: 7 - Math.min(6, 2 * hp),
      down: false,
    });
    expect(hit(power, { hp: 7 }, HEAD + up, true, 600)).toMatchObject({ hp: 1, down: false });
  });

  it('takes its points whatever the share of his class (Kit.damage)', () => {
    expect(hit(power, {}, BODY + up, true, 0, 0.5)).toMatchObject({ hp: 8 - hp });
  });

  it('keeps its own number in capture the flag', () => {
    const fresh = hit(power, { armor: 8 }, BODY + up, false);
    if (power === ARROW || power === ARROW + 1) {
      expect(fresh).toMatchObject({ hp: 8, armor: 8 - hp, down: false });
      expect(hit(power, {}, BODY + up, false, 0, 0.5)).toMatchObject({ hp: 8 - hp });
    } else {
      expect(fresh.down).toBe(true);
    }
  });
});

describe('the other hits of a tactics match', () => {
  it('are held to 6 from an enemy’s weapon, and not from the world, a vehicle nor a finishing move', () => {
    const left = (how: number | undefined, byEnemy = true) => {
      const m = match();
      m.room.wounds = WOUNDS;
      m.put(m.bob, 10, 0, { armor: 0 });
      const [cy, bob] = [m.room['peers'].get(m.cy)!, m.room['peers'].get(m.bob)!];
      m.room.harm(bob, Infinity, byEnemy ? cy : undefined, how);
      return bob.state.down ? 0 : bob.state.hp;
    };
    expect([FRAG.GUN, FRAG.BLADE, FRAG.NADE, FRAG.ROCKET].map(h => left(h))).toEqual([2, 2, 2, 2]);
    expect([left(FRAG.VEHICLE), left(FRAG.GLORY), left(undefined, false)]).toEqual([0, 0, 0]);
  });

  it('leave a weapon under the limit its own number', () => {
    const m = match();
    m.room.wounds = WOUNDS;
    m.put(m.bob, 10, 0, { armor: 0 });
    const [cy, bob] = [m.room['peers'].get(m.cy)!, m.room['peers'].get(m.bob)!];
    m.room.harm(bob, NADE_HP, cy, FRAG.NADE);
    expect(bob.state.hp).toBe(8 - NADE_HP);
  });

  it('hold for the hero, possessed or not, and for no other mode’s room', () => {
    const room = new Room({ map: 'highline', bots: 32, maxPlayers: 32, botSkill: 4 });
    join(room, 'hero');
    expect(room.wounds).toBeUndefined();
    const t = createTactics(room, 'highline', 3, FULL_FORCES);
    const me = room.players().find(p => !p.bot)!;
    t.setup(me.info.id);
    const foe = room.players().find(p => p.info.team !== me.info.team)!;
    for (const on of [true, false]) {
      t.possess(on);
      Object.assign(me.state, { hp: 8, armor: 0 });
      room.shot(me, 99, foe, 1, 0);
      expect([me.state.hp, me.state.down]).toEqual([2, 0]);
    }
  });
});
