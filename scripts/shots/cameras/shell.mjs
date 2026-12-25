// The Dictator's shell of stones and his balls of energy in his palace (src/client/boss/shell/,
// docs/BOSS.md "SHELL"), from a player's eye (1.7 m), 8 to 12 m off, looking up the hall; `spawn` from red's
// terrace, `gallery` from a side gallery. The arena's middle is (0, 0, -3). A still is `settle` sixtieths
// after the reset, where the acts of `shell` start (demo/shots-shell.ts). Never move a camera: add one.
const [BROKEN, RISE, ORBS, GATHER] = [6, 7, 12, 13];
const [SPIRAL, RING, FAN, WAVE, PUSH] = [0, 1, 2, 3, 4];

const front = { eye: [3, 1.7, 6], at: [0, 1.4, -3], fov: 75 };
const side = { eye: [-10, 1.7, -0.5], at: [0, 1.4, -3], fov: 75 };
const spawn = { eye: [0, 2, 24], at: [0, 1.6, -3], fov: 75 };
const close = { eye: [1.2, 1.7, 2], at: [0, 1.6, -3], fov: 60 };

const still = (cam, t, shell) => ({ ...cam, settle: Math.round(t * 60), shell });
const rise = {
  acts: [
    [0, RISE, 2],
    [2, ORBS, 20],
  ],
};
const orbs = (...bursts) => ({ acts: [[0, ORBS, 20]], bursts });
const gather = {
  acts: [
    [0, GATHER, 5],
    [5, ORBS, 9],
  ],
};
/** The spiral; four rings with doors a step on; three fans; three waves, as attack.ts tells them. */
const SPIRALS = [[0.5, SPIRAL, 0.35, 0, 1]];
const RINGS = [0, 0.38, 0, 0.38].map((off, k) => [0.5 + k * 0.85, RING, 0.4 + off, 0, 2 * k]);
const FANS = [0, 1, 2].map(k => [0.5 + k * 0.5, FAN, -1.9 + 0.2 * k, 0.12, 2 * k]);
const WAVES = [0, 1, 2].map(k => [0.5 + k * 1.2, WAVE, 0, 0, 2 * k + 1]);
/** Half the shell gone, and all but four stones. */
const HALF = [1, 3, 5, 8, 9, 11, 14, 16, 18, 19, 21, 22];
const BARE = [0, 1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21, 22, 23];

/** The film: the assembly, two rings and a wave, the light gathered while three stones break, the end. */
const FILM = {
  acts: [
    [0, RISE, 2],
    [2, ORBS, 4.4],
    [6.4, GATHER, 5],
    [11.4, BROKEN, 9],
  ],
  bursts: [
    [2.2, RING, 0.45, 0, 1],
    [3.05, RING, 0.83, 0, 3],
    [3.9, WAVE, 0, 0, 0],
  ],
  breaks: [
    [7.6, -2],
    [8.5, -2],
    [9.4, -2],
    [11.4, -1],
  ],
};

/** His own motion (dictator/acts/shell.ts, raise.ts): the assembly, two rings, two fans, a wave, the light gathered, the end. */
const PLAY = {
  acts: [
    [0, RISE, 2],
    [2, ORBS, 4.4],
    [6.4, GATHER, 5],
    [11.4, BROKEN, 9],
  ],
  bursts: [
    [2, RING, 0.45, 0, 0],
    [2.85, RING, 0.83, 0, 2],
    [3.7, FAN, -2.3, 0.05, 0],
    [4.2, FAN, 2.5, 0.05, 1],
    [4.9, WAVE, 0, 0, 0],
  ],
  breaks: [[11.4, -1]],
};
/** The spiral stirred, then the shove. */
const STIR = {
  acts: [[0, ORBS, 20]],
  bursts: [
    [0.3, SPIRAL, 0.35, 0, 1],
    [4.6, PUSH, 0, 0, 0],
  ],
};
/** Every stone gone, for his whole body alone: no match has it so. */
const NONE = Array.from({ length: 24 }, (_, k) => k);
// Over the balls, which would hide him.
const over = { eye: [1.3, 3.1, 0.6], at: [0, 1.35, -3], fov: 50 };
const near = { eye: [1.6, 1.7, 1.6], at: [0, 1.45, -3], fov: 48 };

export default {
  kind: 'map',
  // The first fighter is the Dictator, put where each camera has him (demo/shots-shell.ts).
  page: { map: 'palace', mode: 'boss', squad: [[0, 0, -3, 1, 180]] },
  cams: {
    // The assembly: torn out, turning round him, closing, locked with the wave.
    rise1: still(front, 0.45, rise),
    rise2: still(front, 0.95, rise),
    rise3: still(front, 1.35, rise),
    rise4: still(front, 1.55, rise),
    // The shell, whole, seen near, from 9 m, from the side and from red's spawn.
    close: still(close, 1, orbs()),
    whole: still(front, 1, orbs()),
    flank: still(side, 1, orbs()),
    spawn: still(spawn, 1, orbs()),
    // The balls: told on the shell, then in the hall.
    tell: still(front, 0.95, orbs([0.5, RING, 0.4, 0, 0])),
    spiral: still(front, 3.2, orbs(...SPIRALS)),
    spiralfar: still(spawn, 3.4, orbs(...SPIRALS)),
    rings: still(front, 3.1, orbs(...RINGS)),
    ringsfar: still(spawn, 4, orbs(...RINGS)),
    wave: still(front, 2.6, orbs(...WAVES)),
    waveside: still(side, 2.6, orbs(...WAVES)),
    fan: still({ eye: [19.7, 3.9, 2], at: [0, 1.4, -3], fov: 75 }, 2.6, orbs(...FANS)),
    fanfloor: still(front, 1.9, orbs(...FANS)),
    // The light gathered: its start, its height, its warning.
    gather1: still(front, 1.2, gather),
    gather2: still(front, 3.7, gather),
    gather3: still(front, 4.7, gather),
    gatherfar: still(spawn, 3.5, gather),
    // The shove told, and come.
    push1: still(front, 0.9, orbs([0.5, PUSH, 0, 0, 0])),
    push2: still(front, 1.2, orbs([0.5, PUSH, 0, 0, 0])),
    // A stone breaks: cracked, burst, its splinters.
    break1: still(front, 1.05, { ...gather, breaks: [[1, -2]] }),
    break2: still(front, 1.17, { ...gather, breaks: [[1, -2]] }),
    break3: still(front, 1.5, { ...gather, breaks: [[1, -2]] }),
    half: still(front, 3, { ...orbs(), gone: HALF }),
    bare: still(front, 3, { ...orbs(), gone: BARE }),
    baregather: still(front, 3.5, { ...gather, gone: BARE }),
    // The bar empty: what is left bursts outward.
    end1: still(front, 1.18, {
      acts: [
        [0, ORBS, 1],
        [1, BROKEN, 9],
      ],
      gone: HALF,
      breaks: [[1, -1]],
    }),
    end2: still(front, 1.5, {
      acts: [
        [0, ORBS, 1],
        [1, BROKEN, 9],
      ],
      gone: HALF,
      breaks: [[1, -1]],
    }),
    // His motion, to be shot in parts as `film`: through half the shell, through what is left of it, whole, and alone.
    posehalf: { ...near, shell: { ...PLAY, gone: HALF } },
    posebare: { ...near, shell: { ...PLAY, gone: BARE } },
    posewhole: { ...near, shell: PLAY },
    posealone: { ...over, shell: { ...PLAY, gone: NONE } },
    // From his knee to the arena's middle, seen from the side of his way.
    poseraise: { eye: [-3.4, 1.7, 3], at: [1, 1, -1.4], fov: 52, shell: { ...PLAY, gone: NONE } },
    // For the user: the shell broken stone by stone before him, 13.4 s, in parts of 40 frames at --fps 12.5.
    poseshow: {
      ...{ eye: [-2.2, 1.9, 4], at: [0.4, 1.35, -2.6], fov: 44 },
      shell: {
        ...PLAY,
        breaks: [...Array.from({ length: 17 }, (_, k) => [2.4 + 0.27 * k, -2]), [11.4, -1]],
      },
    },
    stirbare: { ...near, shell: { ...STIR, gone: BARE } },
    stiralone: { ...over, shell: { ...STIR, gone: NONE } },
    // 13 s: shot in parts (--fps 15 --frames 40, --warmup 1, 41, 81...), Chrome lives some 30 s.
    film: { ...front, shell: FILM },
  },
};
