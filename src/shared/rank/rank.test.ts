import { describe, expect, it } from 'vitest';
import { yard } from '../../../test/yard';
import { HP_MAX, XENO_HP } from '../constants/health';
import { fitting } from '../bot/arsenal';
import { FLAK } from '../bot/constants';
import { KITS, ROLE, kitOf } from '../kit';
import { respawn, spawn } from '../physics';
import type { PlayerState } from '../types';
import { ARMOR_STEPS, RANKS, RANK_MAX, UNLOCKS, XP, XP_RANKS } from './data';
import { addXp, armorOf, classOf, grant, hpMaxOf, piecesOf, weaponsOf } from './index';
import type { ClassKey } from './index';
import { botRank, hpBonus, rankFrom, rankOf } from './ladder';

const CITY = { helmets: false };
const MOON = { helmets: true };

/** A spawn of `role` at `rank` on the yard. */
const at = (role: number, rank: number, def = CITY): PlayerState =>
  spawn(0, yard, 0, 0, kitOf(role, def, rank));

/**
 * Each weapon a class can carry, read off the PlayerState fields, independently of UNLOCKS: what a
 * spawn at the top rank must give. A weapon added to a class without an unlock rank fails here.
 */
const CARRIED: Record<ClassKey, Record<string, (p: PlayerState) => boolean>> = {
  marine: {
    pistol: p => p.ammo > 0 && p.mag! > 0,
    rifle: p => p.rifle! > 0 && p.nades! > 0,
    katana: p => !!p.blade,
    flak: p => p.flak! > 0 && p.shells! > 0,
    rail: p => p.rail! > 0 && p.cap! > 0,
    rocket: p => p.rockets! > 0,
  },
  ninja: {
    katana: p => !!p.blade,
    shuriken: p => p.side! > 0 && p.sideMag! > 0,
    yumi: p => p.ammo > 0 && p.mag! > 0,
    bombs: p => p.rifle! > 0 && p.nades! > 0,
    kusarigama: p => p.rail === 0 && p.cap! > 0,
    crossbow: p => p.rockets! > 0 && p.flak! > p.rockets!,
  },
  hunter: {
    blades: p => !!p.blade,
    pistol: p => p.side! > 0 && p.sideMag! > 0,
    harpoon: p => p.ammo > 0,
    disc: p => p.rifle === 0,
    laser: p => p.flak! > 0,
    cannon: p => p.rail === 0 && p.cap! > 0,
  },
  xeno: {},
};

const ROLES: [number, ClassKey][] = [
  [ROLE.MARINE, 'marine'],
  [ROLE.NINJA, 'ninja'],
  [ROLE.HUNTER, 'hunter'],
  [ROLE.XENO, 'xeno'],
];

describe('the ranks', () => {
  it('gives the Hunter his wrist laser at rank 2 in the harpoon’s place, its squads as before (2026-12-30)', () => {
    const p = at(ROLE.HUNTER, 2);
    expect([p.flak, p.shells, p.ammo]).toEqual([120, 0, -1]);
    const kit = kitOf(ROLE.HUNTER, CITY, 2);
    expect(fitting(kit, p, 20, 0, false).map(a => a.keys)).toEqual([FLAK]);
    expect(weaponsOf('hunter', 5)).not.toContain('harpoon');
    expect(weaponsOf('hunter', 5, true).sort()).toEqual(['blades', 'disc', 'harpoon', 'pistol']);
    const q = spawn(0, yard, 0, 0, KITS[ROLE.HUNTER]);
    grant(q, kitOf(ROLE.HUNTER, CITY, 5), ['harpoon', 'laser'], true);
    expect([q.ammo > 0, q.flak]).toEqual([true, -1]);
  });

  it('climb ten ranks at the XP the user set', () => {
    expect(RANKS).toHaveLength(10);
    expect(RANKS.map(r => r.id)).toEqual([
      'Recruit',
      'Private',
      'Corporal',
      'Sergeant',
      'Warrant officer',
      'Lieutenant',
      'Captain',
      'Major',
      'Colonel',
      'General',
    ]);
    expect(XP_RANKS).toEqual([0, 150, 400, 750, 1200, 1800, 2500, 3400, 4500, 6000]);
    expect([XP.FRAG, XP.RETURN, XP.CAPTURE, XP.WAVE, XP.MATCH, XP.WIN, XP.LOSS]).toEqual([
      10, 20, 50, 20, 25, 50, -20,
    ]);
  });

  it('reads the rank of an XP at the edges of each threshold', () => {
    expect(rankOf(0)).toBe(1);
    expect(rankOf(-5)).toBe(1);
    XP_RANKS.forEach((xp, k) => {
      expect(rankOf(xp)).toBe(k + 1);
      if (xp > 0) {
        expect(rankOf(xp - 1)).toBe(k);
      }
    });
    expect(rankOf(1e9)).toBe(RANK_MAX);
  });

  it('never takes XP below the threshold of the rank reached', () => {
    expect(addXp(0, XP.LOSS)).toBe(0);
    expect(addXp(160, XP.LOSS)).toBe(150);
    expect(addXp(200, XP.LOSS)).toBe(180);
    expect(addXp(140, XP.FRAG)).toBe(150);
    expect(rankOf(addXp(150, XP.LOSS))).toBe(2);
    expect(addXp(6000, XP.LOSS)).toBe(6000);
  });

  it('reads a joined rank as an integer from 1 to 10, else 1', () => {
    expect([1, 5, 10, 0, 11, -3, 2.5, NaN, '4', undefined, null].map(rankFrom)).toEqual([
      1, 5, 10, 1, 10, 1, 1, 1, 1, 1, 1,
    ]);
  });

  it('gives a bot the rank of its skill: 1 + round(skill × 9 / 7)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(botRank)).toEqual([1, 2, 4, 5, 6, 7, 9, 10]);
  });

  it('adds 2 health at rank 4 and 2 more at rank 8, to every class', () => {
    expect([1, 3, 4, 7, 8, 10].map(hpBonus)).toEqual([0, 0, 2, 2, 4, 4]);
    expect([1, 4, 8].map(r => hpMaxOf(ROLE.MARINE, r))).toEqual([HP_MAX, HP_MAX + 2, HP_MAX + 4]);
    expect([1, 4, 8].map(r => hpMaxOf(ROLE.XENO, r))).toEqual([XENO_HP, XENO_HP + 2, XENO_HP + 4]);
    for (const [role] of ROLES) {
      for (let r = 1; r <= RANK_MAX; r++) {
        expect(kitOf(role, CITY, r).hp).toBe(hpMaxOf(role, r));
        expect(at(role, r).hp).toBe(hpMaxOf(role, r));
      }
    }
  });

  it('keeps one kit a class and rank, and the class kit without a rank', () => {
    expect(kitOf(ROLE.NINJA, CITY, 3)).toBe(kitOf(ROLE.NINJA, CITY, 3));
    expect(kitOf(ROLE.NINJA, CITY)).toBe(KITS[ROLE.NINJA]);
    expect(kitOf(ROLE.ASTRONAUT, MOON, 4)).toEqual({
      ...KITS[ROLE.MARINE],
      rank: 4,
      hp: HP_MAX + 2,
    });
  });

  it('gives every weapon of every class at the top rank: each one has an unlock rank', () => {
    for (const [role, cls] of ROLES) {
      expect(classOf(KITS[role])).toBe(cls);
      expect(Object.keys(UNLOCKS[cls]).sort()).toEqual(Object.keys(CARRIED[cls]).sort());
      const p = at(role, RANK_MAX);
      for (const [w, has] of Object.entries(CARRIED[cls])) {
        expect([cls, w, has(p)]).toEqual([cls, w, true]);
      }
    }
  });

  it('gives each weapon from its rank on, and none before', () => {
    for (const [role, cls] of ROLES) {
      for (let r = 1; r <= RANK_MAX; r++) {
        const p = at(role, r);
        const given = weaponsOf(cls, r);
        for (const [w, has] of Object.entries(CARRIED[cls])) {
          // The katana and the Hunter's blades come with the class's kit (Kit.katana) at any rank.
          const own = !!KITS[role].katana && (w === 'katana' || w === 'blades');
          expect([cls, r, w, has(p)]).toEqual([cls, r, w, given.includes(w) || own]);
        }
      }
    }
  });

  it('arms a rank-1 marine with the pistol alone and a rank-10 one with all five guns and the katana', () => {
    expect(weaponsOf('marine', 1)).toEqual(['pistol']);
    expect(weaponsOf('marine', RANK_MAX)).toEqual([
      'pistol',
      'rifle',
      'katana',
      'flak',
      'rail',
      'rocket',
    ]);
    const low = at(ROLE.MARINE, 1);
    expect([low.ammo > 0, low.rifle, low.flak, low.rail, low.rockets, low.blade]).toEqual([
      true,
      -1,
      -1,
      -1,
      -1,
      false,
    ]);
  });

  it('gives the astronaut the marine weapons on the moon', () => {
    const p = at(ROLE.ASTRONAUT, RANK_MAX, MOON);
    expect(Object.values(CARRIED.marine).every(has => has(p))).toBe(true);
  });

  it('gives the armour of the rank at a spawn, a point a piece, to the classes that wear it (the user, 2026-12-17)', () => {
    const points = [0, 1, 1, 1, 2, 2, 2, 2, 3, 3];
    expect(Array.from({ length: RANK_MAX }, (_, k) => armorOf(k + 1))).toEqual(points);
    expect(piecesOf(1)).toEqual([]);
    expect(piecesOf(5)).toEqual(['helmet', 'chest']);
    expect(piecesOf(RANK_MAX)).toEqual(ARMOR_STEPS.map(([, piece]) => piece));
    for (const [role] of ROLES) {
      for (let r = 1; r <= RANK_MAX; r++) {
        const wears = KITS[role].gear ? points[r - 1] : 0;
        expect([role, r, at(role, r).armor]).toEqual([role, r, wears]);
      }
    }
  });

  it('refills the armour at a ranked respawn', () => {
    const p = at(ROLE.MARINE, 5);
    p.armor = 0;
    respawn(p, yard, 0, kitOf(ROLE.MARINE, CITY, 5));
    expect(p.armor).toBe(2);
  });

  it('gives nothing past the katana to a kit without a rank', () => {
    const p = spawn(0, yard, 0, 0, KITS[ROLE.MARINE]);
    expect([p.ammo, p.rifle, p.rail, p.blade]).toEqual([-1, -1, -1, false]);
    const q = { ...p };
    grant(q, KITS[ROLE.MARINE]);
    expect(q).toEqual(p);
  });

  it('drops a charge held at the death on a ranked respawn, and keeps it unranked as before', () => {
    const ranked = Object.assign(at(ROLE.MARINE, RANK_MAX), { charge: 40 });
    respawn(ranked, yard, 0, kitOf(ROLE.MARINE, CITY, RANK_MAX));
    const plain = Object.assign(spawn(0, yard, 0, 0, KITS[ROLE.MARINE]), { charge: 40 });
    respawn(plain, yard, 0, KITS[ROLE.MARINE]);
    expect([ranked.charge, plain.charge]).toEqual([0, 40]);
  });
});
