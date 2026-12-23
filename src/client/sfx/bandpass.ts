// A resonant band-pass whose centre can sweep (a trapezoidal state-variable filter), 0 dB at its
// peak: the leap cry's (cry/render.ts) and the conquest's faction pick's (demo/conquest/origins/sound).

/** One filter at `rate` samples a second: feed it a sample, with its centre in Hz and its sharpness. */
export const bandpass = (rate: number) => {
  let [s1, s2] = [0, 0];
  return (x: number, hz: number, q: number): number => {
    const g = Math.tan((Math.PI * hz) / rate);
    const k = 1 / q;
    const v1 = (s1 + g * (x - s2)) / (1 + g * (g + k));
    const v2 = s2 + g * v1;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    return v1 * k;
  };
};
