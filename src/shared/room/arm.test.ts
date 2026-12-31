import { describe, expect, it } from 'vitest';
import { BOLT, DISK, DISK_RETURN, HARPOON, NADE } from '../constants/guns';
import { FLAK_SHARD } from '../flak/constants';
import { ARROW, ARROW_FULL, HOOK, SHURIKEN } from '../ninja/constants';
import type { Flying } from '../plasma';
import { ARM, ARMS, armOf } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { ROCKET } from '../rocket/constants';
import { armOfBall } from './arm';

const ball = (over: Partial<Flying>): Flying => ({ power: 1, ...over }) as Flying;
const [MARINE, HUNTER, NINJA] = [{ sabre: true }, { hunter: true }, { ninja: true }];

describe('the weapon credited on a frag (the user, 2026-12-16)', () => {
  it('names each projectile by its kind and its owner’s class, never by what he holds now', () => {
    const cases: [Partial<Flying>, object, number][] = [
      [{ power: 1 }, MARINE, ARM.PISTOL],
      [{ power: 2 }, HUNTER, ARM.HUNTER_PISTOL],
      [{ power: 0 }, MARINE, ARM.RIFLE],
      [{ power: 0 }, HUNTER, ARM.WRIST],
      [{ power: NADE }, MARINE, ARM.GRENADE],
      [{ power: NADE }, NINJA, ARM.BOMB],
      [{ power: NADE, missile: true }, MARINE, ARM.MISSILE],
      [{ power: ROCKET }, MARINE, ARM.ROCKET],
      [{ power: ROCKET }, HUNTER, ARM.WRIST],
      [{ power: FLAK_SHARD }, MARINE, ARM.FLAK],
      [{ power: BOLT }, MARINE, ARM.TURRET],
      [{ power: HARPOON }, HUNTER, ARM.HARPOON],
      [{ power: DISK }, HUNTER, ARM.DISC],
      [{ power: DISK_RETURN }, HUNTER, ARM.DISC],
      [{ power: SHURIKEN }, NINJA, ARM.SHURIKEN],
      [{ power: ARROW }, NINJA, ARM.BOW],
      [{ power: ARROW_FULL }, NINJA, ARM.BOW],
      [{ power: HOOK }, NINJA, ARM.KUSARIGAMA],
      [{ arc: 1 }, MARINE, ARM.SABRE],
      [{ power: 1, back: true }, MARINE, ARM.SABRE],
      [{ arc: 1 }, NINJA, ARM.KATANA],
      [{ power: 1, back: true }, NINJA, ARM.KATANA],
      [{ power: 1, back: true }, HUNTER, ARM.BLADES],
    ];
    for (const [b, kit, arm] of cases) {
      expect(armOfBall(ball(b), kit), JSON.stringify([b, kit])).toBe(arm);
    }
  });

  it('gives each FRAG its weapon when the hit names none', () => {
    expect(armOf(FRAG.GUN)).toBe(ARM.PISTOL);
    expect(armOf(FRAG.BLADE, HUNTER)).toBe(ARM.BLADES);
    expect(armOf(FRAG.RAIL)).toBe(ARM.RAIL);
    expect(armOf(FRAG.NADE, NINJA)).toBe(ARM.BOMB);
    expect(armOf(FRAG.VEHICLE)).toBe(ARM.ROVER);
    expect(armOf(FRAG.GLORY)).toBe(ARM.GLORY);
    expect(armOf(FRAG.ROCKET, HUNTER)).toBe(ARM.WRIST);
  });

  it('numbers the weapons 0 to ARMS - 1, each once', () => {
    const values = Object.values(ARM).sort((a, b) => a - b);
    expect(values).toEqual([...Array(ARMS).keys()]);
  });
});
