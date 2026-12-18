import { afterEach, describe, expect, it } from 'vitest';
import { TEAM_COLOR } from '../../shared/constants/core';
import { ROLE, rolesOf } from '../../shared/kit';
import { HIGHLINE, TEAM_TINT } from '../../shared/map';
import { MOON } from '../../shared/moon';
import { NEUTRAL_COLOR, XENO_COLOR } from '../../shared/survival';
import { TEX } from '../../shared/types';
import type { WorldDef } from '../../shared/world';
import { FFA, playerColor } from '../../shared/deathmatch';
import {
  hasFlags,
  isZoneLook,
  NEUTRAL_TINT,
  isFfa,
  isNeutral,
  isSurvival,
  looked,
  offered,
  setLook,
  teamColor,
  teamTint,
} from './look';

const GREEN: [number, number, number] = [0.1, 0.8, 0.2];
const box = { min: [0, 0, 0], max: [1, 1, 1], top: TEX.TILE, side: TEX.BRICK } as const;
const DEF = {
  brushes: [
    { ...box, tint: [...TEAM_TINT[0]] },
    { ...box, tint: GREEN },
    { ...box },
    { ...box, tint: [...TEAM_TINT[1]] },
  ],
  tints: [[...TEAM_TINT[1]], GREEN],
  teams: [],
  floor: -20,
} as unknown as WorldDef;

afterEach(() => setLook('ctf'));

describe('survival look', () => {
  it('gives the map back untouched outside survival', () => {
    expect(looked(DEF)).toBe(DEF);
    expect([teamColor(0), teamColor(1)]).toEqual([TEAM_COLOR[0], TEAM_COLOR[1]]);
    expect(teamTint(1)).toBe(TEAM_TINT[1]);
  });

  it('swaps only the team tints for the neutral one, on a copy kept for the next mount', () => {
    setLook('survival');
    const out = looked(DEF);
    expect(out).not.toBe(DEF);
    expect(out.brushes.map(b => b.tint)).toEqual([NEUTRAL_TINT, GREEN, undefined, NEUTRAL_TINT]);
    expect(out.tints).toEqual([NEUTRAL_TINT, GREEN]);
    // The brush that wore no team tint is the same object, and the room's map is untouched.
    expect(out.brushes[1]).toBe(DEF.brushes[1]);
    expect(DEF.brushes[0].tint).toEqual(TEAM_TINT[0]);
    expect(looked(DEF)).toBe(out);
    expect([teamColor(0), teamColor(1)]).toEqual([NEUTRAL_COLOR, XENO_COLOR]);
    expect(teamTint(0)).toBe(NEUTRAL_TINT);
  });

  it('offers the people every class of the map but the xenomorph in survival', () => {
    expect(rolesOf(HIGHLINE)).toContain(ROLE.XENO);
    expect(offered(HIGHLINE)).toEqual(rolesOf(HIGHLINE));
    setLook('survival');
    expect(offered(HIGHLINE)).toEqual(rolesOf(HIGHLINE).filter(r => r != ROLE.XENO));
  });

  it('offers a locked class alone, as the map plays it, the map default where the mode keeps it out', () => {
    expect(offered(HIGHLINE, ROLE.NINJA)).toEqual([ROLE.NINJA]);
    expect(offered(MOON, ROLE.NINJA)).toEqual([ROLE.ASTRONAUT]);
    setLook('survival');
    expect(offered(HIGHLINE, ROLE.XENO)).toEqual([offered(HIGHLINE)[0]]);
  });

  it('gives deathmatch the neutral look of the bases but none of survival, and every class', () => {
    setLook('deathmatch');
    expect([isNeutral(), isFfa(), isSurvival()]).toEqual([true, true, false]);
    expect(looked(DEF).brushes[0].tint).toBe(NEUTRAL_TINT);
    expect(teamTint(FFA)).toBe(NEUTRAL_TINT);
    expect(offered(HIGHLINE)).toEqual(rolesOf(HIGHLINE));
    expect(teamColor(FFA + 3)).toBe(playerColor(FFA + 3));
    expect(teamColor(0)).toBe(NEUTRAL_COLOR);
  });
});

describe('the look of king of the hill', () => {
  afterEach(() => setLook('ctf'));

  it('keeps the team colours and tints, but no flag', () => {
    expect([hasFlags(), isZoneLook()]).toEqual([true, false]);
    setLook('zone');
    expect([isNeutral(), hasFlags(), isZoneLook(), isFfa(), isSurvival()]).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(teamColor(1)).toBe(TEAM_COLOR[1]);
    expect(teamTint(0)).toBe(TEAM_TINT[0]);
    expect(looked(DEF)).toBe(DEF);
  });
});
