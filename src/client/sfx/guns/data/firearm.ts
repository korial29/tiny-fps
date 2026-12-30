// Direction A (2026-12-30): a modern service pistol and assault rifle, with no energy in them.
import type { GunSet } from '../types';
import { BOLT, CATCH, HEAVY, LIGHT, SLIDE } from './foley';

export const FIREARM: GunSet = {
  db: { pistol: -4, rifle: -7, pistolReload: -0.5, rifleReload: -4.5 },
  // The crack, the muzzle's blast losing its highs in some 10 ms, the push in the chest, the slide
  // back at 26 ms and shut at 58, then the open air giving it back, darker and darker.
  pistol: {
    drive: 1.4,
    vol: 0.95,
    secs: 0.9,
    blasts: [
      [0, 0.0004, 1.6],
      [0.0002, 0.0032, 1.3],
    ],
    noise: [
      { hz: 2600, keep: 'high', tau: 0.0024, vol: 1.1 },
      { hz: [7500, 900], keep: 'low', tau: 0.007, vol: 0.85 },
      { hz: 560, q: 0.7, tau: 0.017, vol: 0.5 },
      { hz: 190, q: 0.7, tau: 0.028, vol: 0.5 },
      { hz: [2600, 420], keep: 'low', rise: 0.012, tau: 0.13, vol: 0.05 },
      { late: 0.026, hz: 3400, tau: 0.004, vol: 0.12 },
      { late: 0.058, hz: 2700, tau: 0.005, vol: 0.1 },
    ],
    struck: [
      {
        vol: 0.42,
        modes: [
          [96, 0.026, 1],
          [163, 0.016, 0.6],
        ],
      },
      { late: 0.026, vol: 0.09, modes: SLIDE },
      { late: 0.058, vol: 0.1, modes: SLIDE },
    ],
    echoes: [
      [0.0061, 0.3, 2600],
      [0.047, 0.055, 1500],
      [0.083, 0.045, 1100],
      [0.137, 0.028, 800],
    ],
  },
  // 20 a second: the blast is over in 25 ms and the bolt heard in the gap. Sharper and harder than
  // the pistol, a supersonic round's crack over it. The tail is for the last shot: the next cuts it.
  rifle: {
    drive: 1.7,
    vol: 0.95,
    secs: 0.85,
    blasts: [
      [0, 0.0003, 2],
      [0.0002, 0.0024, 1.5],
    ],
    noise: [
      { hz: 3200, keep: 'high', tau: 0.0028, vol: 1.2 },
      { hz: [9000, 1100], keep: 'low', tau: 0.005, vol: 0.95 },
      { hz: 720, q: 0.7, tau: 0.0095, vol: 0.55 },
      { hz: 210, q: 0.7, tau: 0.013, vol: 0.55 },
      { hz: [2400, 380], keep: 'low', rise: 0.02, tau: 0.13, vol: 0.022 },
      { late: 0.029, hz: 3000, tau: 0.003, vol: 0.07 },
    ],
    struck: [
      {
        vol: 0.62,
        modes: [
          [88, 0.014, 1],
          [174, 0.008, 0.7],
        ],
      },
      { late: 0.029, vol: 0.1, modes: BOLT },
    ],
    echoes: [
      [0.0052, 0.22, 3000],
      [0.061, 0.03, 1500],
      [0.104, 0.024, 1000],
      [0.171, 0.015, 750],
    ],
  },
  pistolReload: {
    out: {
      drive: 1.3,
      vol: 0.8,
      secs: 0.34,
      noise: [
        { hz: 4200, tau: 0.003, vol: 0.33 },
        { late: 0.012, hz: [1900, 2900], q: 0.9, rise: 0.09, tau: 0.018, vol: 0.24, grit: 0.8 },
        { late: 0.125, hz: 2200, tau: 0.006, vol: 0.12 },
      ],
      struck: [
        { vol: 0.5, modes: CATCH },
        { late: 0.009, vol: 0.2, modes: LIGHT },
        { late: 0.125, vol: 0.22, modes: LIGHT },
      ],
    },
    into: {
      drive: 1.3,
      vol: 0.8,
      secs: 0.24,
      noise: [
        { hz: 1700, tau: 0.006, vol: 0.17 },
        { late: 0.01, hz: [3000, 1900], q: 0.9, rise: 0.045, tau: 0.02, vol: 0.24, grit: 0.8 },
        { late: 0.086, hz: 1500, tau: 0.006, vol: 0.12 },
      ],
      struck: [
        { vol: 0.42, modes: LIGHT },
        { late: 0.086, vol: 0.32, modes: LIGHT },
      ],
    },
    home: {
      drive: 1.8,
      vol: 0.9,
      secs: 0.3,
      blasts: [[0, 0.0022, 0.6]],
      noise: [
        { hz: [2400, 500], keep: 'low', tau: 0.009, vol: 0.27 },
        { late: 0.003, hz: 3600, tau: 0.004, vol: 0.42 },
        { late: 0.06, hz: 1500, rise: 0.03, tau: 0.03, vol: 0.023, grit: 0.8 },
      ],
      struck: [
        { late: 0.002, vol: 0.6, modes: LIGHT },
        { late: 0.004, vol: 0.65, modes: CATCH },
        { late: 0.027, vol: 0.13, modes: LIGHT },
      ],
    },
  },
  rifleReload: {
    out: {
      drive: 1.5,
      vol: 0.85,
      secs: 0.42,
      noise: [
        { hz: 3300, tau: 0.004, vol: 0.32 },
        { late: 0.012, hz: [1100, 1800], q: 0.8, rise: 0.08, tau: 0.022, vol: 0.27, grit: 0.85 },
        { late: 0.106, hz: 1300, tau: 0.009, vol: 0.13 },
        // The hand takes it down and away: the sleeve.
        { late: 0.13, hz: 900, rise: 0.07, tau: 0.04, vol: 0.027, grit: 0.6 },
      ],
      struck: [
        { vol: 0.5, modes: CATCH },
        { late: 0.01, vol: 0.32, modes: HEAVY },
        { late: 0.106, vol: 0.34, modes: HEAVY },
      ],
    },
    into: {
      drive: 1.5,
      vol: 0.85,
      secs: 0.27,
      noise: [
        { hz: 1100, tau: 0.009, vol: 0.17 },
        { late: 0.012, hz: [2000, 1100], q: 0.8, rise: 0.04, tau: 0.022, vol: 0.25, grit: 0.85 },
        { late: 0.08, hz: 1000, tau: 0.008, vol: 0.13 },
      ],
      struck: [
        { vol: 0.5, modes: HEAVY },
        { late: 0.08, vol: 0.42, modes: HEAVY },
      ],
    },
    home: {
      drive: 2.2,
      vol: 0.95,
      secs: 0.36,
      blasts: [[0, 0.0032, 0.8]],
      noise: [
        { hz: [1900, 380], keep: 'low', tau: 0.013, vol: 0.26 },
        { late: 0.004, hz: 2900, tau: 0.005, vol: 0.38 },
        { late: 0.07, hz: 1000, rise: 0.04, tau: 0.035, vol: 0.019, grit: 0.8 },
      ],
      struck: [
        { late: 0.002, vol: 0.75, modes: HEAVY },
        { late: 0.005, vol: 0.6, modes: CATCH },
        { late: 0.034, vol: 0.17, modes: HEAVY },
      ],
    },
  },
};
