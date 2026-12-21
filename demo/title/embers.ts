// The rain of fire over the opening screen and behind the menus (the user, 2026-12-21): glowing ash
// that falls slantwise across the key art, in its own pixels. Each ember is a function of the time
// alone, so nothing is kept from one frame to the next.

/** The canvas, the key art's size: an ember's pixel is a pixel of the picture. */
const [W, H] = [960, 540];
const COUNT = 80;
/** Pictures a second: enough for ash, and light on a laptop. */
const FPS = 24;
/** From the hottest to the coolest: an ember cools down as it falls. */
const HEAT = ['#ffe9a8', '#ffb347', '#f7782a', '#c23a1e', '#6e1f1c'];

export interface Ember {
  x: number;
  y: number;
  /** Its side in pixels: the near ones are larger and faster. */
  size: number;
  colour: string;
}

/** A number in 0..1 of its own for each ember `i` and use `k`. */
const rand = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The ember `i` at `t` seconds, or none while it flickers out. */
export const emberAt = (i: number, t: number): Ember | undefined => {
  const near = rand(i, 0);
  const speed = 22 + near * 46;
  const run = (t * speed) / H + rand(i, 1);
  const fall = run % 1;
  // Each fall starts from another place, so that the rain never repeats in columns.
  const from = rand(i, 2 + (Math.floor(run) % 50));
  const sway = Math.sin(t * (0.6 + rand(i, 60)) + i) * 9;
  if (Math.sin(t * (5 + 6 * rand(i, 61)) + i * 2) > 0.86) {
    return undefined;
  }
  return {
    x: Math.floor((((from * W - fall * H * 0.35 + sway) % W) + W) % W),
    y: Math.floor(fall * H),
    size: near > 0.75 ? 3 : near > 0.35 ? 2 : 1,
    colour: HEAT[Math.min(HEAT.length - 1, Math.floor(fall * 4 + rand(i, 62) * 1.6))],
  };
};

/** Rains on the canvas while `on(true)`; still and empty for who asks for less motion. */
export const embers = (canvas: HTMLCanvasElement) => {
  const g = canvas.getContext('2d')!;
  canvas.width = W;
  canvas.height = H;
  let timer: ReturnType<typeof setInterval> | undefined;
  const draw = () => {
    if (document.hidden) {
      return;
    }
    g.clearRect(0, 0, W, H);
    const t = performance.now() / 1000;
    for (let i = 0; i < COUNT; i++) {
      const e = emberAt(i, t);
      if (e) {
        g.fillStyle = e.colour;
        g.fillRect(e.x, e.y, e.size, e.size);
        // A short trail, up the way it came from.
        g.globalAlpha = 0.4;
        g.fillRect(e.x + 1, e.y - e.size, Math.max(1, e.size - 1), e.size);
        g.globalAlpha = 1;
      }
    }
  };
  return {
    on(rain: boolean) {
      clearInterval(timer);
      timer = undefined;
      if (rain && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        timer = setInterval(draw, 1000 / FPS);
      }
    },
  };
};
