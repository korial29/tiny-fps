// Which line a squad says (2026-12-20): pure, no audio (voices.ts plays it). The factions and kinds
// are the sprite's (src/client/voice/orders.ts, scripts/orders.py); only their numbers are read here.

/** The factions' and the kinds' numbers in the sprite (FACTION and KIND in orders.ts, which stays lazy). */
export const [TERRAN, HYOKO, KRIGARE] = [0, 1, 2] as const;
export const [SELECT, MOVE, ATTACK] = [0, 1, 2] as const;
export type Faction = 0 | 1 | 2;
export type OrderKind = 0 | 1 | 2;

/** A squad's class (ROLE in shared/kit.ts) and its faction: marine Terran, ninja Hyoko, hunter Krigare. */
export const FACTION_OF_ROLE = new Map<number, Faction>([
  [0, TERRAN],
  [1, HYOKO],
  [4, KRIGARE],
]);
/** Seconds within which selecting the same squad again says nothing. */
export const RESELECT = 1.5;

/** The number of lines of a faction's kind in the sprite's table. */
export const lineCount = (
  table: readonly (readonly (readonly unknown[])[])[],
  faction: Faction,
  kind: OrderKind,
) => table[faction][kind].length;

/** A picker of lines: a random one of a faction's kind, never the one it said last of that kind. */
export const createPicker = (random: () => number) => {
  const last = new Map<number, number>();
  return {
    pick(faction: Faction, kind: OrderKind, count: number) {
      const key = faction * 3 + kind;
      const before = last.get(key);
      let i = Math.floor(random() * (before === undefined || count < 2 ? count : count - 1));
      if (before !== undefined && count > 1 && i >= before) {
        i++;
      }
      last.set(key, i);
      return i;
    },
  };
};
