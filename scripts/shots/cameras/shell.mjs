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

/** The film: assembly, a spiral, the light gathered while two stones break, the end. Its parts are shots of 4 s. */
const FILM = {
  acts: [
    [0, RISE, 2],
    [2, ORBS, 4],
    [6, GATHER, 5],
    [11, BROKEN, 3],
  ],
  bursts: [
    [2.1, SPIRAL, 0.35, 0, 1],
    [2.3, WAVE, 0, 0, 1],
  ],
  breaks: [
    [7.2, 9],
    [8.3, 14],
    [9.2, 3],
    [11, -1],
  ],
};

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
    break1: still(front, 1.05, { ...gather, breaks: [[1, 15]] }),
    break2: still(front, 1.17, { ...gather, breaks: [[1, 15]] }),
    break3: still(front, 1.5, { ...gather, breaks: [[1, 15]] }),
    half: still(front, 1, { ...orbs(), gone: HALF }),
    bare: still(front, 1, { ...orbs(), gone: BARE }),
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
    // The film: --frames 60 to 120 a part, --warmup 1 for its first (filmed from 4 s on: --warmup 240...).
    film: { ...front, shell: FILM },
  },
};
