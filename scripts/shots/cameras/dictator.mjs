// The Dictator, the conquest's final boss (boss/, dictator/): the page's runner made the boss in a
// phase of his fight (cfg.boss, demo/shots-boss.ts), in his team's blue. `dictator` stands (phase 2,
// the saber's, his hands empty unless a camera puts the katana or the launcher in them);
// `dictatorThrone` sits on his throne, laughing (phase 1). Fixed cameras: never move one, add one.
import { modelCams } from './model.mjs';

/** A weapon put in his hands just after the reset, and time for it to come up. */
const KATANA = { then: [0.05, { blade: true, wield: true }], settle: 90 };
const LAUNCHER = { then: [0.05, { rocketed: true, rockets: 24, tubes: 6 }], settle: 90 };

export const dictator = {
  kind: 'scene',
  page: { role: 'marine', body: 0, boss: 2, color: '#3b6be2' },
  cams: {
    ...modelCams(),
    // As a player sees him across a hall: 10 m, a 60 degree view, from ahead on his left.
    player: { orbit: { away: 10, fov: 60, deg: 30, eye: 1.6, at: 1.0 } },
    // The head and collar close, from ahead on his left, a little over his eyes.
    head: { orbit: { away: 1.3, fov: 30, deg: 30, eye: 1.75, at: 1.6 } },
    // The katana in his hands: the whole body in three quarters, and the grip close.
    katana: { orbit: { away: 4.5, fov: 32, deg: 35, eye: 1.4, at: 1.0 }, ...KATANA },
    katanagrip: { orbit: { away: 1.4, fov: 36, deg: 40, eye: 1.4, at: 1.1 }, ...KATANA },
    // The rocket launcher on his shoulder: the same two.
    launcher: { orbit: { away: 4.5, fov: 32, deg: 35, eye: 1.4, at: 1.0 }, ...LAUNCHER },
    // Beaten down (--move bosskneel, bossbroken, bossrise, bosskatana, bossfists), his katana in
    // hand: at a player's eyes 4.5 m off on his left, off his right, and as seen across a hall (10 m).
    down: { orbit: { away: 4.5, fov: 40, deg: 38, eye: 1.6, at: 0.8 }, ...KATANA },
    downright: { orbit: { away: 4.5, fov: 40, deg: -70, eye: 1.6, at: 0.8 }, ...KATANA },
    downfar: { orbit: { away: 10, fov: 60, deg: 30, eye: 1.6, at: 0.8 }, ...KATANA },
    // The same with nothing in his hands.
    downbare: { orbit: { away: 4.5, fov: 40, deg: 38, eye: 1.6, at: 0.8 } },
    // In the storm (--move bossstorm, bossdrop), his hands empty, 2 m up: from a player's eyes 6 m off
    // on his left, and across the hall (10 m); the camera stays on the floor as he goes up and down.
    storm: { orbit: { away: 6, fov: 42, deg: 32, eye: 1.6, at: 1.95, level: true } },
    stormfar: { orbit: { away: 10, fov: 60, deg: -25, eye: 1.6, at: 2.2, level: true } },
    // His heavy blow and his charge (--move bossheavy, bosscharge), the katana in hand: as his mark
    // sees them, 5 m ahead and a little aside, then from his right.
    mark: { orbit: { away: 5, fov: 45, deg: 14, eye: 1.6, at: 0.95 }, ...KATANA },
    markright: { orbit: { away: 5, fov: 45, deg: -65, eye: 1.4, at: 0.9 }, ...KATANA },
    // On his knee, square ahead of him at 4 m.
    kneefront: { orbit: { away: 4, fov: 40, deg: 4, eye: 1.6, at: 0.8 }, ...KATANA },
    launchergrip: { orbit: { away: 1.4, fov: 36, deg: 40, eye: 1.5, at: 1.25 }, ...LAUNCHER },
  },
  scenes: {
    down: { cams: 'down' },
    idle: { cams: 'front,side,back' },
    look: { cams: 'front,threeq,side,player,head' },
    arms: { cams: 'katana,katanagrip,launcher,launchergrip' },
  },
  defaults: ['front', 'threeq', 'side', 'player'],
};

export const dictatorThrone = {
  kind: 'scene',
  page: { role: 'marine', body: 0, boss: 1, color: '#3b6be2' },
  cams: {
    // Seated on his throne: from ahead, in three quarters on his left, from his left, and his
    // right hand on the armrest close; then as a player sees him, 12 m off.
    laugh: { orbit: { away: 4, fov: 34, deg: 0, eye: 1.3, at: 0.95 } },
    laughq: { orbit: { away: 4, fov: 34, deg: 35, eye: 1.3, at: 0.95 } },
    laughside: { orbit: { away: 4, fov: 34, deg: 90, eye: 1.2, at: 0.95 } },
    laughhand: { orbit: { away: 1.3, fov: 34, deg: -40, eye: 1.1, at: 0.75 } },
    // His laughing face and the collar round it, from ahead on his left.
    laughhead: { orbit: { away: 1.4, fov: 30, deg: 25, eye: 1.35, at: 1.2 } },
    laughplayer: { orbit: { away: 12, fov: 60, deg: 20, eye: 1.6, at: 1.0 } },
  },
  scenes: { laugh: { cams: 'laugh,laughq,laughside,laughhand' } },
  defaults: ['laugh', 'laughq', 'laughside'],
};
