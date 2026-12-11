import type { World, WorldDef } from '../src/shared/world';

/** The world `w` whose runners are dressed as `def`'s map dresses them: only the flags that fill.ts reads (armour, space helmets) set. */
export const withKit = (w: World, def: Pick<WorldDef, 'armor' | 'helmets'>): World => ({
  ...w,
  def: { ...w.def, armor: def.armor, helmets: def.helmets },
});
