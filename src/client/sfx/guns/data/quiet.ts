// Direction C (2026-12-30): suppressed and tactical. The can takes the crack and the tail away: a
// short dull push, gas let out, and the action nearly as loud as the shot.
import type { GunSet, Recipe, Reload } from '../types';
import { FIREARM } from './firearm';
import { BOLT, SLIDE } from './foley';

/** The same hands, tighter: the rub's volume, the pieces' pitch and ring, as shares of the firearm's. */
const TIGHT = { rub: 0.55, hz: 1.12, tau: 0.6 };
const tight = (r: Recipe): Recipe => ({
  ...r,
  noise: r.noise?.map(n => (n.grit ? { ...n, vol: n.vol * TIGHT.rub } : n)),
  struck: r.struck?.map(s => ({
    ...s,
    modes: s.modes.map(([hz, tau, vol]) => [hz * TIGHT.hz, tau * TIGHT.tau, vol] as const),
  })),
});
const dry = (r: Reload): Reload => ({
  out: tight(r.out),
  into: tight(r.into),
  home: tight(r.home),
});

export const QUIET: GunSet = {
  db: { pistol: -3, rifle: -5.5, pistolReload: 1, rifleReload: -2.5 },
  pistol: {
    drive: 1.4,
    vol: 0.95,
    secs: 0.4,
    blasts: [[0, 0.0022, 1.1]],
    noise: [
      { hz: [2600, 700], keep: 'low', tau: 0.007, vol: 0.8 },
      { hz: 620, q: 0.7, tau: 0.01, vol: 0.6 },
      { hz: 210, q: 0.7, tau: 0.014, vol: 0.55 },
      // The gas through the baffles.
      { late: 0.001, hz: [3200, 1500], q: 0.6, rise: 0.002, tau: 0.017, vol: 0.2 },
      { late: 0.024, hz: 3400, tau: 0.004, vol: 0.18 },
      { late: 0.054, hz: 2700, tau: 0.005, vol: 0.16 },
      { hz: [1200, 350], keep: 'low', rise: 0.012, tau: 0.05, vol: 0.02 },
    ],
    struck: [
      {
        vol: 0.32,
        modes: [
          [118, 0.015, 1],
          [205, 0.011, 0.6],
        ],
      },
      { late: 0.024, vol: 0.22, modes: SLIDE },
      { late: 0.054, vol: 0.26, modes: SLIDE },
    ],
    echoes: [[0.0061, 0.18, 1500]],
  },
  rifle: {
    drive: 1.7,
    vol: 0.95,
    secs: 0.35,
    blasts: [[0, 0.0018, 1.2]],
    noise: [
      { hz: [3600, 900], keep: 'low', tau: 0.0055, vol: 0.9 },
      { hz: 760, q: 0.7, tau: 0.0075, vol: 0.7 },
      { hz: 230, q: 0.7, tau: 0.009, vol: 0.6 },
      { late: 0.001, hz: [3800, 1900], q: 0.6, rise: 0.001, tau: 0.009, vol: 0.22 },
      { late: 0.026, hz: 3000, tau: 0.003, vol: 0.1 },
      { hz: [1200, 350], keep: 'low', rise: 0.015, tau: 0.05, vol: 0.01 },
    ],
    struck: [
      {
        vol: 0.4,
        modes: [
          [104, 0.01, 1],
          [212, 0.007, 0.7],
        ],
      },
      { late: 0.026, vol: 0.13, modes: BOLT },
    ],
    echoes: [[0.0052, 0.14, 1800]],
  },
  pistolReload: dry(FIREARM.pistolReload),
  rifleReload: dry(FIREARM.rifleReload),
};
