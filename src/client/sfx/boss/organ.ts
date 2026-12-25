// What the bosses' scores share (songs.ts, jarl/songs.ts), for the conquest's tracker to play.

/** An organ, or a choir as a chip can: chord notes held a whole bar, pulses a little out of tune. */
export const organ = (notes: string, vol: number) =>
  [...notes].map((n, i) => ({
    pattern: n.padEnd(16, '.'),
    wave: 0,
    duty: 0.25,
    vol,
    cents: (i - 1) * 9,
    gate: 0.5,
    fall: 16,
    rest: 0.7,
  }));
