// The weapons' glyphs (the user, 2026-12-16: a unique icon for each weapon, and the killing one's in
// the kill feed): one silhouette a weapon, on a 38 by 22 grid, by ARM (shared/protocol/arm.ts). The
// weapon counter draws the same paths: the pistol's, the katana's, the Hunter's five, the flak
// shotgun's and the rocket launcher's were its own before. Every new shape keeps its parts 1.5
// units thick or more, so it reads at the kill feed's 30 by 15 px.
import { ARM, ARMS } from '../../../shared/protocol/arm';

/** A glyph: the weapon's name (the feed's title), its path, and whether it cuts holes (evenodd). */
export type Glyph = readonly [name: string, d: string, holes?: true];

/** A glyph's grid, the width and height of its viewBox. */
export const GRID = [38, 22] as const;

const byArm: Record<number, Glyph> = {
  [ARM.PISTOL]: [
    'plasma pistol',
    'M1 7c3-5 13-7 22-4l7 3 3 1v4l-6 1-4 2-1 1-3 6h-5l2-7-5-1c-6-1-12-3-10-6z',
  ],
  // A long gun: stock, receiver, barrel, scope and magazine.
  [ARM.RIFLE]: [
    'laser rifle',
    'M1 8l6-2v8l-6 2zM7 6h19v7H7zM26 7.5h11V10H26zM11 2.5h10V5H11zM14 4h4v3h-4zM18 13h4l-1 6h-4zM9 13h3.5l-1 5H8z',
  ],
  // A 40 mm shell, its brass rim, and the burst ahead of it.
  [ARM.GRENADE]: [
    'rifle grenade',
    'M7 6h11a5 5 0 0 1 0 10H7zM3 5h3.2v12H3zM27 10h9v2h-9zM26 4.6l6-3.4 1 1.7-6 3.4zM26 17.4l6 3.4 1-1.7-6-3.4z',
  ],
  // A coil gun throwing a lightning bolt.
  [ARM.RAIL]: [
    'rail gun',
    'M1 8h4v6H1zM5 7h13v8H5zM6 15h4l-1 5H5zM7 4.5h2.2v13H7zM11 4.5h2.2v13H11zM15 4.5h2.2v13H15zM29 1l-8 10h5.5l-5 10 15-13h-7l5.5-7z',
  ],
  // One even curve from the end of the two-hand grip to the point, the small guard square across it (the user, 2026-12-31: the grip
  // left the guard at another angle than the blade).
  [ARM.KATANA]: [
    'katana',
    'M1 19.1Q7 17.4 12.7 15.1L13.7 17.5Q7.9 19.9 1.7 21.6zM11 14L12.5 13.4L14.8 18.7L13.1 19.4zM12.7 15.2Q25.9 9.7 37 .4Q36.9 3 33.5 6.1Q24.3 12.9 13.7 17.4z',
  ],
  // The marine's sabre of light (the user, 2026-12-31: the katana is the ninja's alone; then without his round shield, the sabre
  // larger), after client/gladius/data.ts, the hilt larger than life: slanted pommel, grip, the guard and its bow open at the foot,
  // a gap, the straight blade cut on a slant to its back. No evenodd: the counter swaps this path into the katana's (vitals.ts).
  [ARM.SABRE]: [
    'laser sabre',
    'M.7 14.6L4.2 13.9L5.4 17.1L4.4 18.6L1.2 17.3zM3.2 14.7L12.1 11.4L13 13.9L4.1 17.1zM10.5 9.1L13.3 9.1L14.6 10.1L16 13.9L15.6 16.1L13.5 20.1L7 21.5L5 20.3L12.1 18.2L12.9 15.8zM15.7 9.9Q25.2 6.3 37.3 .5L34 6.1Q25.5 9.5 16.7 12.7z',
  ],
  // A fist, knuckles first, its thumb across, swung (the strokes behind it).
  [ARM.FISTS]: [
    'fists',
    'M11 6a2.5 2.5 0 0 1 5 0v4h-5zM17 4.5a2.5 2.5 0 0 1 5 0V10h-5zM23 4.5a2.5 2.5 0 0 1 5 0V10h-5zM29 6a2.5 2.5 0 0 1 5 0v4h-5zM11 11h14a2.5 2.5 0 0 1 0 5H11zM28.6 11H34v5.4h-5.4zM11 17.2h23v.8a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3zM1 6h7v1.8H1zM2 11h7v1.8H2zM1 16h7v1.8H1z',
  ],
  [ARM.FLAK]: [
    'flak shotgun',
    'M12 4.5h25v2H12zM12 7h25v2H12zM8 4.5h5v8H8zM8.5 6 1 16.5l4 3.5 7-8.5zM15 9h11v2.4H15zM10 12.5c0 3 4 3 4 0h-1c0 1.7-2 1.7-2 0z',
  ],
  [ARM.ROCKET]: [
    'rocket launcher',
    'M15 4h15v3H15zM15 8h15v3H15zM15 12h15v3H15zM31 3h4v13h-4zM5 5h9v9H5zM1 7h3v5H1zM7 15h4l-1 6H6zM20 16h4v4h-4zM9 1h5v3H9z',
  ],
  // An alien pistol: angular, a spike under the muzzle, a lit chamber.
  [ARM.HUNTER_PISTOL]: [
    'Hunter pistol',
    'M2 8l7-3h18l10 4-10 4H15l-2 2-1.5 6H6l1.5-6.5L2 12zM20 7h4.5v3H20zM27 13l5 6-1.5 1-6-6z',
    true,
  ],
  // The housing on the bracer and its two blades, alike and parallel, a point each (the user, 2026-12-31: they splayed, their tips
  // forked), after wristBlade() (client/katana/wrist.ts).
  [ARM.BLADES]: [
    'wrist blades',
    'M.1 11.1L2.7 9.2L5 18.5L1.8 18zM3.9 8.5L11.3 6.6L12.5 7.3L14.6 15.5L13.8 16.7L6.4 18.5zM11.5 7.5Q26 3.5 36.6 4.5Q25.7 6.4 12.2 10.3zM12.9 12.9Q27.4 8.9 37.9 10Q27.1 11.8 13.6 15.7z',
  ],
  [ARM.HARPOON]: [
    'harpoon',
    'M1 8l7-1v7l-5 2-2-2zM8 7h19v6H8zM12 13h4l-1 6h-4zM27 9h6v2h-6zM33 6.5l5 3.5-5 3.5 1-3.5z',
    true,
  ],
  [ARM.CANNON]: [
    'shoulder cannon',
    'M2 21v-4h9l3-5h5v-2h12l3 1.2v3.6L31 16H20l-2 3-4 2zM29 2.6a1.4 1.4 0 1 0 .01 0zM25.2 7.8a1.4 1.4 0 1 0 .01 0zM32.8 7.8a1.4 1.4 0 1 0 .01 0z',
    true,
  ],
  [ARM.DISC]: [
    'disc',
    'M19 .5l3.5 4.2 3.9-1.1-.5 5.5 3.6 1.9-4.2 3.5 1.1 3.9-5.5-.5L19 21.5l-3.5-4.2-3.9 1.1.5-5.5L8.5 11l4.2-3.5-1.1-3.9 5.5.5zM19 8a3 3 0 1 0 .01 0z',
    true,
  ],
  [ARM.WRIST]: ['wrist laser', 'M1 12h17v7H1zM4 5h16v5H4zM20 6.5h5v2h-5zM27 7h10v1H27z', true],
  // A four-pointed star, its hole, thrown.
  [ARM.SHURIKEN]: [
    'shuriken',
    'M23 0l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM21 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0zM1 8h8v1.8H1zM3 13h7v1.8H3z',
    true,
  ],
  // The yumi, its string and an arrow nocked.
  [ARM.BOW]: [
    'yumi bow',
    'M11 .5c7 5 7 16 0 21l-1.4-1.3c5.6-4.6 5.6-13.8 0-18.4zM9.6 1.7l1 .1v18.4l-1 .1zM4 10.2h27v1.6H4zM30 7.5l7 3.5-7 3.5zM1 7.8l5 2.4H3zM1 14.2l5-2.4H3z',
  ],
  // The sickle on its handle, and its chain out to the weight.
  [ARM.KUSARIGAMA]: [
    'kusarigama',
    'M2.5 21 1 19.5l9-10.5 1.6 1.4zM9 9.5C9 3.5 15 .5 22 1.5 16 2.6 12.5 5.8 11.6 10.6zM13 15.5h3.2v2.2H13zM17.6 15.5h3.2v2.2h-3.2zM22.2 15.5h3.2v2.2h-3.2zM26.8 15.5H30v2.2h-3.2zM34 13.6a3 3 0 1 0 .01 0z',
  ],
  // The crossbow side on: the bow's limb swept back, its bolt, the scope, the magazine, the stock.
  [ARM.CROSSBOW]: [
    'crossbow',
    'M1 8.5h9l2-1h16v4H16l-1.5 5.5h-3l1.2-5.5H9L5 14H1zM17 12.2h4.5v6.3H17zM15 2.5h10v3H15zM17 5.5h1.5v2H17zM21.5 5.5H23v2h-1.5zM27.5 1c4 2 6 5 6 8.5s-2 6.5-6 8.5l-.8-1.5c3-1.8 4.3-4 4.3-7s-1.3-5.2-4.3-7zM33.5 8.5l4.5 1-4.5 1z',
  ],
  // A round bomb, its fuse and the spark on it.
  [ARM.BOMB]: [
    'bomb',
    'M15 5.5a8 8 0 1 0 .01 0zM13 3h5v3.5h-5zM17.5 2.6c3-2.4 6.3-2 8.4.6l-1.3 1.1c-1.6-1.9-4-2.2-6.2-.5zM29 0l1.1 2.4 2.6.6-2.6.8L29 6.2l-1.1-2.4-2.6-.8 2.6-.6z',
  ],
  // Three claw marks, raked.
  [ARM.CLAWS]: [
    'claws',
    'M5 21C11 14 17 7 26 1c-5 8-11 14-18 20zM12 21C18 14 24 7 33 1c-5 8-11 14-18 20zM19 21c6-7 11-12 18-17-4 7-9 12-15 17z',
  ],
  // A drop of acid and its splashes.
  [ARM.ACID]: [
    'acid',
    'M14 1c4.5 6.5 8 10 8 14a8 8 0 0 1-16 0c0-4 3.5-7.5 8-14zM28 5c2 3 3.2 4.6 3.2 6.2a3.2 3.2 0 0 1-6.4 0c0-1.6 1.2-3.2 3.2-6.2zM33 14c1.4 2 2.2 3.2 2.2 4.3a2.2 2.2 0 0 1-4.4 0c0-1.1.8-2.3 2.2-4.3z',
  ],
  // A skull.
  [ARM.GLORY]: [
    'glory kill',
    'M19 1C12 1 8 5 8 10c0 3 1.5 5 4 6v5h14v-5c2.5-1 4-3 4-6 0-5-4-9-11-9zM12 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM20 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM19 13.2l-1.6 2.8h3.2zM15.5 18h1.4v3h-1.4zM18.3 18h1.4v3h-1.4zM21.1 18h1.4v3h-1.4z',
    true,
  ],
  // A buggy side on: its body, the cab, two big wheels.
  [ARM.ROVER]: [
    'rover',
    'M2 12.5V9.5l6-1.5 3-4h10l3 4h9l3 2v2.5zM10 12.6a4.6 4.6 0 1 0 .01 0zM10 15.5a1.6 1.6 0 1 0 .01 0zM29 12.6a4.6 4.6 0 1 0 .01 0zM29 15.5a1.6 1.6 0 1 0 .01 0z',
    true,
  ],
  // A dome turret, its twin barrels and their bolt.
  [ARM.TURRET]: [
    'vehicle laser',
    'M3 16a8 8 0 0 1 16 0zM1 16h20v4H1zM14 9.4l13-3.6.6 2-13 3.6zM15 12.6l13-3.6.6 2-13 3.6zM30 5.6l7-2 .5 1.8-7 2z',
  ],
  // A halberd laid flat: the shaft, the point, the axe's blade under it and the beak over it.
  [ARM.HALBERD]: [
    'halberd',
    'M1 9.4h27v2.2H1zM28 8.6l9.5 1.9-9.5 1.9zM22 11.6h4.5c0 3 1.5 5.4 4 7.4-5 1.8-10.5.8-13.5-2.6 2.8-.4 4.6-2 5-4.8zM23 9.4h4l-.6-2.6L20.5 3z',
  ],
  // A missile, its fins and its flame.
  [ARM.MISSILE]: [
    'ship missile',
    'M8 8.5h20l8 2.5-8 2.5H8zM8 8.5 5 3h4l5 5.5zM8 13.5 5 19h4l5-5.5zM1 9.5l6 1.5-6 1.5z',
  ],
};

/** Every glyph, by ARM. */
export const GLYPHS: readonly Glyph[] = Array.from({ length: ARMS }, (_, i) => byArm[i]);
