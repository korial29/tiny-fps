// A state-variable filter that keeps the lows, a band or the highs of what goes through it.
// bandpass.ts keeps a band only, and works its centre out at every sample; here the caller moves it
// when it needs to (tune), so that the guns' many layers are rendered in a few milliseconds.

export interface Filter {
  tune(hz: number, q: number): void;
  low(x: number): number;
  band(x: number): number;
  high(x: number): number;
}

export const filter = (rate: number): Filter => {
  let [s1, s2, g, k, d] = [0, 0, 0, 1, 1];
  let [v1, v2] = [0, 0];
  const step = (x: number) => {
    v1 = (s1 + g * (x - s2)) * d;
    v2 = s2 + g * v1;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
  };
  return {
    tune(hz, q) {
      g = Math.tan((Math.PI * Math.min(hz, rate * 0.45)) / rate);
      k = 1 / q;
      d = 1 / (1 + g * (g + k));
    },
    low(x) {
      step(x);
      return v2;
    },
    band(x) {
      step(x);
      return v1 * k;
    },
    high(x) {
      step(x);
      return x - k * v1 - v2;
    },
  };
};
