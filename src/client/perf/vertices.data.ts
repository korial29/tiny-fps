// The vertex counts the CPU-side builders produce, pinned by scenery.test.ts, runners.test.ts and creatures.test.ts. A
// change that grows one fails CI; one that shrinks one fails too, so a gain is recorded. To change a
// number on purpose: run `npx vitest run src/client/perf`, read the new value in the failure message
// (`<name>: old -> new`), check it is intended (say it in the PR), and edit it here by hand.
// Never edit a number to get CI green without knowing why the count moved. No snapshots: `-u` would
// update them silently.

/**
 * Vertices of a map's opaque scenery (sceneryOf().v, by key of MAPS): `all` of them, `detail` the part
 * of them layDetail() laid (0 on a map with no small detail drawn apart). Measured 2026-12-11 at 48b84290.
 * Landfall 2,019,210 -> 2,031,288 (+12,078, the islets' walls going straight down to a swimmer's feet, the user, 2026-12-11).
 * Highline 647,424 -> 648,258 (+834, the towers' crown 0.38 m higher under a 0.12 m top chamfer fits a storey band more, #799, 2026-12-15).
 * Seraphfall 403,806 -> 445,794 (+41,988, the sanctuary's ruined wall sections round both camps, the user, 2026-12-15).
 */
export const SCENERY: Record<string, { all: number; detail: number }> = {
  highline: { all: 648258, detail: 418212 },
  tranquility: { all: 741765, detail: 0 },
  landfall: { all: 2031261, detail: 0 },
  seraphfall: { all: 445794, detail: 0 },
};

/** Levels of detail of a runner: 0 far, 1 near, 3 close (the Hunter has no level 3 of his own: it draws as 1). */
export const LODS = [0, 1, 3];

/**
 * The marine of a ranked room (conquest) standing on a map with no space helmet, by rank and level
 * of detail: his rank's pieces alone (armor/rank/, the user 2026-12-17). Rank 1 has no plate (the
 * map's armour, 7686, 27990 and 118479, is off); rank 9 is the whole suit and the combat helmet.
 */
export const RANKED: Record<number, Record<number, number>> = {
  1: { 0: 2040, 1: 11850, 3: 55194 },
  2: { 0: 2436, 1: 13110, 3: 58170 },
  5: { 0: 5154, 1: 18870, 3: 85773 },
  9: { 0: 8082, 1: 29250, 3: 121455 },
};

/** One runner standing, in armour, as soldier() draws it, by role name (ROLE) and level of detail. */
export const RUNNERS: Record<string, Record<number, number>> = {
  MARINE: { 0: 8598, 1: 36831, 3: 136839 },
  NINJA: { 0: 9912, 1: 47658, 3: 148818 },
  ASTRONAUT: { 0: 8598, 1: 36831, 3: 136839 },
  // XENO: faceted, knuckled toes apart with longer nails (2026-12-11), out of the foot's one faceted
  // skin (2026-12-12; 10710, 88572 and 246288 before both).
  // The rectus as two smooth columns out of the skin instead of six tubes (2026-12-12; 88944 and
  // 244056 before).
  // The pelvis' front one skin (2026-12-12): its tubes and plate gone, rings added round it and
  // in the thighs' tops (91140 and 249276 before).
  // The plate over the lower belly back and the spikes at the thighs' sides gone (2026-12-12;
  // 90420 and 248820 before).
  // The arm's top closed under its deltoid, one ring more (2026-12-13; 10374, 90588 and 249396
  // before).
  // Finer tubes and more of them under its dome, up its neck and on its cheeks (2026-12-13; 90756
  // and 249708 before; far unchanged).
  // The forearms' windows and blades gone (2026-12-13; 95844 and 265920 before).
  // The floating ribs gone, the rectus and the obliques one sheet in the skin (2026-12-13; 10422,
  // 93540 and 260700 before).
  // The striated tube down the forearms' back gone (2026-12-14; 92364 and 259728 before).
  XENO: { 0: 9846, 1: 91980, 3: 259152 },
  HUNTER: { 0: 10512, 1: 84162, 3: 84162 },
};

/**
 * Survival's creatures by level of detail, measured 2026-12-13: a crawler standing (its own finest
 * level is 2, src/client/survival/horde.ts), and a zombie of each class with the crawler on its head, at the
 * level drawn with the body's.
 */
export const CRAWLER: Record<number, number> = { 0: 2280, 1: 4842, 2: 10932 };
export const ZOMBIES: Record<string, Record<number, number>> = {
  MARINE: { 0: 12042, 1: 43707, 3: 151443 },
  NINJA: { 0: 13356, 1: 54534, 3: 163422 },
  ASTRONAUT: { 0: 12042, 1: 43707, 3: 151443 },
  HUNTER: { 0: 13956, 1: 89478, 3: 95826 },
};
