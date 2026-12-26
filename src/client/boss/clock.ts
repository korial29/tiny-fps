// The clock of a boss's act, run on between two snapshots (jarl/acts/, dread/acts/): the seconds since it
// started, and until the end the host tells, which moves his blows onto their ticks.

export interface Clock {
  /** Seconds since it started, and until it ends (Infinity: nobody said). */
  t: number;
  left: number;
  /** Seconds the act before still had as this one was told: its clock and the host's do not agree to the frame. */
  early: number;
  /** The seconds it was told to have, first told. */
  began: number;
}

/** The same act `dt` seconds on, `ends` seconds before its end as last told (Infinity: not told). */
export const ticks = (m: Clock, ends: number, dt: number): void => {
  m.t += dt;
  const on = m.left - dt;
  m.left =
    ends === Infinity
      ? on
      : Math.abs(on - ends) > 0.25
        ? ends
        : Math.min(Math.max(on, ends - 0.07), ends + 0.02);
  if (!Number.isFinite(m.left) || m.left < -0.5) {
    m.left = Infinity;
  }
};

/** Another act, `ends` seconds long. */
export const starts = (m: Clock, ends: number, dt: number): void => {
  m.early = Number.isFinite(m.left) ? Math.max(-0.07, Math.min(0.07, m.left - dt)) : 0;
  [m.t, m.left, m.began] = [0, ends, ends];
};

/** Seconds in an act of `long` seconds, by its end when that is told: its blow is at a tick of it. */
export const into = (m: Clock, long: number): number =>
  Number.isFinite(m.left) ? Math.max(0, long - m.left) : m.t;

/** What is left of `m.early`: a blow that goes on from one act into the next takes it back over its first moments. */
export const carried = (m: Clock): number => m.early * Math.exp(-m.t / 0.05);

/** into() an act of `long` seconds that goes on from the one before, from the very moment that one was left at. */
export const onward = (m: Clock, long: number): number =>
  Number.isFinite(m.left)
    ? long - m.left - (m.early + long - m.began) * Math.exp(-m.t / 0.05)
    : m.t - carried(m);
