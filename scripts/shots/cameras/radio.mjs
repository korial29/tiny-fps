// The radio screen's faces (src/client/play/radio.ts), one camera a class and body: the picture the
// HUD shows while an ally, or the enemy who fragged the player, speaks. Drawn by the game's own
// framing (render/shots.ts), so a camera here is never moved: the framing under test is the game's.
const face = (role, body = 0, more = {}) => ({ radio: true, as: { role, body }, ...more });

export default {
  kind: 'scene',
  page: { role: 'marine', body: 0 },
  cams: {
    marine: face('marine'),
    marinef: face('marine', 1),
    marinetop: face('marine', 0, { rank: 9 }),
    ninja: face('ninja'),
    ninjaf: face('ninja', 1),
    xeno: face('xeno'),
    hunter: face('hunter'),
    // Come once the match ran: his class's tile, no portrait (2026-12-23).
    marinelate: face('marine', 0, { late: true }),
    ninjalate: face('ninja', 0, { late: true }),
    xenolate: face('xeno', 0, { late: true }),
    hunterlate: face('hunter', 0, { late: true }),
    huntertop: face('hunter', 0, { rank: 9 }),
  },
  defaults: ['marine', 'marinef', 'ninja', 'ninjaf', 'xeno', 'hunter'],
};

/** The astronauts', on their map, in their helmets. */
export const radioAstro = {
  kind: 'scene',
  page: { role: 'astro', body: 0, map: 'tranquility' },
  cams: { astro: face('astro'), astrof: face('astro', 1) },
  defaults: ['astro', 'astrof'],
};
