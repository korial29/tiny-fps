// The fists' glory kill in its killer's own eyes (src/client/glory/, demo/shots/glory.ts): the foe
// before him, the lock from 0.25 s after the reset, 88 ticks, the kill, his fall and the gun back up.
// Fixed cameras, never moved to flatter a result. The scene `kick` plays the whole move at 60 fps.
const target = (role, foe, move = 'kick', blades = false, katana = false, body = 0) => ({
  kind: 'standin',
  page: {
    role,
    body,
    floor: true,
    pixel: true,
    set: { ammo: 30, mag: 12 },
    glory: { move, role: foe, ...(blades && { blades }), ...(katana && { katana }) },
  },
  cams: {
    // The killer's screen as a match draws it.
    eyes: { glory: { fov: 70 } },
    // The same kill from the side, the killer not drawn: the foe's pose alone.
    side: { glory: { fov: 70, side: [2.6, 1.1] } },
    // Both of them, as any other player sees it: square from the side, and from the killer's right
    // and left before him, [across, ahead, up] from the foe's feet.
    both: { glory: { fov: 55, eye: [3.1, -0.42, 1.15], at: [0, -0.42, 0.85] } },
    front: { glory: { fov: 55, eye: [-2.2, 1.75, 1.45], at: [0, -0.4, 0.8] } },
    back: { glory: { fov: 55, eye: [-2.5, -2, 1.5], at: [0, -0.35, 0.8] } },
    // The victim's own screen: his kill camera.
    victim: { glory: { fov: 70, victim: true } },
  },
  defaults: ['eyes'],
  scenes: {
    kick: { cams: 'eyes', frames: '150', warmup: '1', speed: '0' },
    strip: { cams: 'eyes', frames: '25', fps: '10', warmup: '1', speed: '0' },
    side: { cams: 'side', frames: '25', fps: '10', warmup: '1', speed: '0' },
  },
});

export const glory = target('marine', 'marine');
export const gloryNinja = target('ninja', 'marine');
export const gloryHunter = target('hunter', 'marine');
export const gloryXeno = target('marine', 'xeno');
/** The Hunter's blades through the temples of each foe (src/client/glory/temple/). */
export const gloryTemple = target('hunter', 'marine', 'temple', true);
export const gloryTempleNinja = target('hunter', 'ninja', 'temple', true);
export const gloryTempleHunter = target('hunter', 'hunter', 'temple', true);
export const gloryTempleXeno = target('hunter', 'xeno', 'temple', true);
/** The katana's run through each foe and the boot off it (src/client/glory/skewer/), by a ninja, and by a marine who took one. */
const skewer = (role, foe) => target(role, foe, 'skewer', false, true);
export const glorySkewer = skewer('ninja', 'marine');
export const glorySkewerMarine = skewer('marine', 'marine');
export const glorySkewerNinja = skewer('ninja', 'ninja');
export const glorySkewerHunter = skewer('ninja', 'hunter');
export const glorySkewerXeno = skewer('ninja', 'xeno');
/** The head cut off and held up for a trophy (src/client/glory/trophy/): by the katana, a ninja's or a marine's, and by the Hunter's blades. */
const trophy = (role, foe, blades) => target(role, foe, 'trophy', blades, !blades);
export const gloryTrophy = trophy('ninja', 'marine', false);
export const gloryTrophyMarine = trophy('marine', 'marine', false);
export const gloryTrophyNinja = trophy('ninja', 'ninja', false);
export const gloryTrophyHunter = trophy('ninja', 'hunter', false);
export const gloryTrophyXeno = trophy('ninja', 'xeno', false);
export const gloryTrophyBlades = trophy('hunter', 'marine', true);
export const gloryTrophyBladesNinja = trophy('hunter', 'ninja', true);
export const gloryTrophyBladesHunter = trophy('hunter', 'hunter', true);
export const gloryTrophyBladesXeno = trophy('hunter', 'xeno', true);

// The neck twist (glory/twist/), on the same cameras; `kick` in a scene's name is the whole move.
export const gloryTwist = target('marine', 'marine', 'twist');
export const gloryTwistNinja = target('marine', 'ninja', 'twist');
export const gloryTwistHunter = target('marine', 'hunter', 'twist');
export const gloryTwistXeno = target('marine', 'xeno', 'twist');
export const gloryTwistByHunter = target('hunter', 'marine', 'twist');

// The stomp (glory/stomp/), on the same cameras.
export const gloryStomp = target('marine', 'marine', 'stomp');
export const gloryStompNinja = target('marine', 'ninja', 'stomp');
export const gloryStompHunter = target('marine', 'hunter', 'stomp');
export const gloryStompXeno = target('marine', 'xeno', 'stomp');
export const gloryStompByHunter = target('hunter', 'marine', 'stomp');

// The crush (glory/crush/), on the same cameras.
export const gloryCrush = target('marine', 'marine', 'crush');
export const gloryCrushNinja = target('marine', 'ninja', 'crush');
export const gloryCrushHunter = target('marine', 'hunter', 'crush');
export const gloryCrushXeno = target('marine', 'xeno', 'crush');
export const gloryCrushByHunter = target('hunter', 'marine', 'crush');

/** The same kills on a foe caught at a run: he is still drawn on his way to where the host stopped him, 1 m across and 0.5 m ahead. */
const running = (role, foe, move, katana = false) => {
  const t = target(role, foe, move, false, katana);
  return { ...t, page: { ...t.page, glory: { ...t.page.glory, run: [1, 0.5] } } };
};
export const gloryRun = running('marine', 'marine', 'kick');
export const gloryRunTwist = running('marine', 'marine', 'twist');
export const gloryRunCrush = running('marine', 'marine', 'crush');
export const gloryRunSkewer = running('ninja', 'marine', 'skewer', true);
/** The marine's sabre and his free hand (src/client/glory/sabre/), man and woman, on each foe. */
const sabres = (move, foe, body = 0) => target('marine', foe, move, false, true, body);
export const glorySabres = Object.fromEntries(
  ['skewer', 'trophy'].flatMap(move =>
    ['ninja', 'hunter', 'xeno']
      .map(foe => [`glory-${move}-marine-${foe}`, sabres(move, foe)])
      .concat([[`glory-${move}-woman`, sabres(move, 'marine', 1)]]),
  ),
);

/** A boss's execution (glory/boss/), on the glory cameras: the lock from 1.8 s after the reset, he already on his knees. `exec` is the whole move. */
const slain = (role, boss, arm) => {
  const t = target(role, 'marine', undefined, arm === 'claws', arm === 'blade');
  return {
    ...t,
    page: {
      ...t.page,
      // A xeno has no gun in its claws.
      ...(arm === 'bite' && { set: undefined }),
      ...{ jarl: boss === 'jarl', dread: boss === 'dread', kaze: boss === 'kaze' },
      glory: { ...t.page.glory, move: undefined, boss },
    },
    cams: {
      ...t.cams,
      ...(arm === 'bite' && { eyes: { glory: { fov: 70 }, see: 'xeno' }, plain: t.cams.eyes }),
      // He is larger than a man, and the machine wider.
      both: { glory: { fov: 60, eye: [3.9, -0.5, 1.5], at: [0, -0.5, 1.1] } },
      front: { glory: { fov: 60, eye: [-2.8, 2.1, 1.9], at: [0, -0.4, 1] } },
    },
    scenes: {
      exec: { cams: 'eyes', frames: '150', warmup: '100', speed: '0' },
      strip: { cams: 'eyes', frames: '25', fps: '10', warmup: '18', speed: '0' },
      outside: { cams: 'both', frames: '25', fps: '10', warmup: '18', speed: '0' },
    },
  };
};
const ARMS = [
  ['fists', 'marine', 'fists'],
  ['katana', 'ninja', 'blade'],
  ['sabre', 'marine', 'blade'],
  ['claws', 'hunter', 'claws'],
];
export const gloryBosses = Object.fromEntries(
  ['jarl', 'dictator', 'dread', 'kaze'].flatMap(boss => [
    ...ARMS.map(([arm, role, kind]) => [`glory-${boss}-${arm}`, slain(role, boss, kind)]),
    // The xeno's teeth (xeno/feast/eyes/): its lock is GLORY_TICKS, from 0.5 s after the reset.
    [`glory-${boss}-bite`, slain('xeno', boss, 'bite')],
  ]),
);
