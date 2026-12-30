// Direction B (2026-12-30): the firearm's weight with a discharge in it. No tone slides: the
// current is random sparks and a short buzz at fixed pitches, under the blast.
import type { GunSet, Reload } from '../types';
import { FIREARM } from './firearm';
import { BUZZ, CATCH, RELAY, longer } from './foley';

const { pistol, rifle, pistolReload, rifleReload } = FIREARM;

/** A cell's contacts breaking as it goes out, and taking the current once it is home, humming at `hum` Hz. */
const live = (r: Reload, hum: number): Reload => ({
  ...r,
  out: {
    ...r.out,
    noise: [...r.out.noise!, { late: 0.006, hz: 4600, q: 1.2, tau: 0.02, vol: 0.21, sparks: 500 }],
  },
  home: {
    ...r.home,
    secs: 0.46,
    noise: [
      ...r.home.noise!,
      { late: 0.012, hz: 4200, q: 1.2, hold: 0.01, tau: 0.03, vol: 0.25, sparks: 450 },
      { late: 0.05, hz: hum, q: 5, rise: 0.05, hold: 0.04, tau: 0.06, vol: 0.03 },
    ],
    struck: [
      ...r.home.struck!,
      { late: 0.045, vol: 0.2, modes: RELAY },
      { late: 0.05, vol: 0.09, modes: longer(BUZZ, 3) },
    ],
  },
});

export const ENERGY: GunSet = {
  db: { pistol: -6, rifle: -7.5, pistolReload: -2, rifleReload: -5.5 },
  pistol: {
    ...pistol,
    blasts: [
      [0, 0.0004, 1.4],
      [0.0002, 0.004, 1.5],
    ],
    noise: [
      { hz: 2600, keep: 'high', tau: 0.002, vol: 1 },
      { hz: [6500, 800], keep: 'low', tau: 0.008, vol: 0.8 },
      { hz: 460, q: 0.7, tau: 0.02, vol: 0.5 },
      { hz: 160, q: 0.7, tau: 0.032, vol: 0.55 },
      { hz: [2200, 380], keep: 'low', rise: 0.012, tau: 0.13, vol: 0.045 },
      // The discharge: it tears for some 50 ms after the blast, in the upper mids.
      { late: 0.003, hz: [4800, 2300], q: 1.1, hold: 0.012, tau: 0.026, vol: 0.38, sparks: 1500 },
      { late: 0.03, hz: 3300, q: 1.4, hold: 0.03, tau: 0.05, vol: 0.07, sparks: 260 },
    ],
    struck: [
      {
        vol: 0.45,
        modes: [
          [82, 0.03, 1],
          [147, 0.02, 0.6],
        ],
      },
      { late: 0.002, vol: 0.24, modes: BUZZ },
      { late: 0.052, vol: 0.13, modes: RELAY },
    ],
  },
  rifle: {
    ...rifle,
    blasts: [
      [0, 0.0003, 1.8],
      [0.0002, 0.003, 1.6],
    ],
    noise: [
      { hz: 3000, keep: 'high', tau: 0.0024, vol: 1.1 },
      { hz: [8000, 1000], keep: 'low', tau: 0.0055, vol: 0.9 },
      { hz: 580, q: 0.7, tau: 0.01, vol: 0.55 },
      { hz: 180, q: 0.7, tau: 0.014, vol: 0.6 },
      { hz: [2100, 360], keep: 'low', rise: 0.02, tau: 0.13, vol: 0.02 },
      { late: 0.002, hz: [5200, 2600], q: 1.1, hold: 0.004, tau: 0.008, vol: 0.4, sparks: 2200 },
      { late: 0.03, hz: 3300, q: 1.4, hold: 0.02, tau: 0.05, vol: 0.03, sparks: 260 },
    ],
    struck: [
      {
        vol: 0.65,
        modes: [
          [80, 0.015, 1],
          [158, 0.009, 0.7],
        ],
      },
      { late: 0.001, vol: 0.2, modes: longer(BUZZ, 1 / 3) },
      { late: 0.03, vol: 0.08, modes: RELAY },
      { late: 0.03, vol: 0.03, modes: CATCH },
    ],
  },
  pistolReload: live(pistolReload, 660),
  rifleReload: live(rifleReload, 495),
};
