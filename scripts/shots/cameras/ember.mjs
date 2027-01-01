// A dead body burning away in red (src/client/soldier/ember/): the runner dies 0.3 s after the reset,
// falls limp, lies until he is still, burns and is gone (ember/data.ts). Fixed cameras, never moved to flatter a result.
// Shot from the front (FALL.SHOT, thrown back).
const dies = [0.3, { down: 120, hp: 0, fell: 48 }];
const target = role => ({
  kind: 'standin',
  page: { role, body: 0, color: '#2b7fff', floor: true, pixel: true, set: { ammo: 30, mag: 12 } },
  cams: {
    // From 5 m at a player's eye height; and from 12 m, as in a match.
    near: { orbit: { away: 5, fov: 55, deg: 40, eye: 1.6, at: 0.6 }, then: dies },
    far: { orbit: { away: 12, fov: 60, deg: 40, eye: 1.6, at: 0.8 }, then: dies },
    // In full armour, the rifle in hand: nothing of his kit may stay behind.
    kit: { orbit: { away: 5, fov: 55, deg: 40, eye: 1.6, at: 0.6 }, then: dies, rank: 9 },
  },
  defaults: ['near'],
  scenes: {
    // The whole of it at real speed; and the sheet's frames, a tenth of a second apart.
    death: { cams: 'near', frames: '264', fps: '60', warmup: '1', speed: '0' },
    strip: { cams: 'near', frames: '48', fps: '10', warmup: '1', speed: '0' },
    kit: {
      cams: 'kit',
      frames: '264',
      fps: '60',
      warmup: '1',
      speed: '0',
      set: 'ammo:-1,rifle:60,clip:30,rifled:true',
    },
  },
});

/** The rail gun's bolt, half way through its violet burn and held there: to compare with a ref (`--ref`), pixel by pixel. */
const bolt = [0.3, { down: 92, hp: 0, fried: true }];
export const emberBolt = {
  ...target('marine'),
  cams: { bolt: { orbit: { away: 5, fov: 55, deg: 40, eye: 1.6, at: 0.6 }, then: bolt } },
  defaults: ['bolt'],
  scenes: { strip: { cams: 'bolt', frames: '8', fps: '10', warmup: '1', speed: '0' } },
};

export const emberMarine = target('marine');
export const emberXeno = target('xeno');
export const emberNinja = target('ninja');
export const emberHunter = target('hunter');

/** His back 0.7 m from a wall of Highline, the shot throwing him at it. */
const walled = target('marine');
export const emberWall = {
  ...walled,
  page: { ...walled.page, set: { ...walled.page.set, x: 42, y: 19, z: 208.3 } },
};
