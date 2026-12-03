// The game modes' pictures on the title page: pixel art drawn in code at 160 × 90, shown scaled up
// with no smoothing (`image-rendering: pixelated`). No image file: a seeded random keeps each the
// same from one visit to the next.

/** The pictures' size, in their own pixels. */
export const ART_W = 160;
export const ART_H = 90;

type Paint = CanvasRenderingContext2D;

/** A small deterministic random (mulberry32), so a skyline is the same on every visit. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const rect = (g: Paint, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** A checkerboard of two colours: the dithered step between two bands. */
const dither = (g: Paint, x: number, y: number, w: number, h: number, a: string, b: string) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      rect(g, x + i, y + j, 1, 1, (x + i + y + j) & 1 ? a : b);
    }
  }
};

/** Bands of colour from the top, each step dithered over two rows. */
const bands = (g: Paint, top: number, rows: [number, string][]) => {
  let y = top;
  rows.forEach(([h, c], i) => {
    rect(g, 0, y, ART_W, h, c);
    if (i) {
      dither(g, 0, y, ART_W, 2, c, rows[i - 1][1]);
    }
    y += h;
  });
};

/**
 * A sprite: rows of characters, a colour each by `inks` (a space or `.` is empty). `flip` mirrors
 * it, `s` scales each pixel to an s × s block.
 */
const sprite = (
  g: Paint,
  x: number,
  y: number,
  rows: string[],
  inks: Record<string, string>,
  flip = false,
  s = 1,
) => {
  const w = Math.max(...rows.map(r => r.length));
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ink = inks[row[i]];
      if (ink) {
        rect(g, x + (flip ? w - 1 - i : i) * s, y + j * s, s, s, ink);
      }
    }
  });
};

/** A runner in mid-leap, facing left, a flag over his shoulder. */
const RUNNER = [
  '.......ff....',
  '.......fff...',
  '...hh..ff....',
  '...hh..p.....',
  '..bbbbbp.....',
  '.b.bbbbb.....',
  'b..bbb..b....',
  '...bbb.......',
  '..bb.bb......',
  '.bb...bbb....',
  'bb.......b...',
];

/** A rooftop flag, its cloth blowing right. */
const FLAG = ['p.....', 'pffff.', 'pfffff', 'pffff.', 'pff...', 'p.....'];

/** Capture the flag: two crews' towers at dusk, a runner leaping the gap with the enemy flag. */
export const paintCtf = (g: Paint) => {
  const rnd = seeded(7);
  bands(g, 0, [
    [12, '#160d2c'],
    [10, '#2a1340'],
    [9, '#4a1a4c'],
    [8, '#7a2a52'],
    [7, '#b2434e'],
    [6, '#de6c44'],
    [38, '#f5a24a'],
  ]);
  // Stars in the dark top.
  for (let i = 0; i < 26; i++) {
    rect(g, rnd() * ART_W, rnd() * 24, 1, 1, rnd() < 0.3 ? '#fff' : '#8d7fb8');
  }
  // A striped sun on the horizon.
  for (let y = -12; y < 0; y++) {
    const half = Math.sqrt(144 - y * y);
    if ((y + 12) % 4 != 3 || y < -8) {
      rect(g, 104 - half, 40 + y, half * 2, 1, y < -6 ? '#ffe9a0' : '#ffc46a');
    }
  }
  // The far district, its windows lit here and there.
  for (let x = 0; x < ART_W;) {
    const w = 6 + Math.floor(rnd() * 10);
    const top = 38 + Math.floor(rnd() * 14);
    rect(g, x, top, w, 90 - top, '#3a1838');
    for (let wy = top + 3; wy < 58; wy += 3) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        if (rnd() < 0.22) {
          rect(g, wx, wy, 1, 1, '#ffcf6a');
        }
      }
    }
    if (rnd() < 0.3) {
      rect(g, x + (w >> 1), top - 4, 1, 4, '#3a1838');
    }
    x += w + 1;
  }
  // The haze over the street between the two towers.
  dither(g, 0, 56, ART_W, 2, '#5a2440', '#3a1838');
  rect(g, 0, 58, ART_W, 32, '#5a2440');
  // The street far below: cars' lights.
  for (let i = 0; i < 9; i++) {
    const x = 56 + rnd() * 50;
    rect(g, x, 84 + (i & 1) * 2, 2, 1, i & 1 ? '#ff5040' : '#fff4c0');
  }
  // The two towers: red's on the left, blue's on the right, a lit edge on each roof.
  rect(g, 0, 60, 54, 30, '#150a1a');
  rect(g, 0, 60, 54, 1, '#6b3a4c');
  rect(g, 112, 64, 48, 26, '#150a1a');
  rect(g, 112, 64, 48, 1, '#6b3a4c');
  for (let y = 66; y < 90; y += 5) {
    for (let x = 4; x < 50; x += 6) {
      rect(g, x, y, 3, 2, rnd() < 0.35 ? '#ffb35a' : '#2a1626');
    }
    for (let x = 116; x < 158; x += 6) {
      rect(g, x, y + 3, 3, 2, rnd() < 0.35 ? '#ffb35a' : '#2a1626');
    }
  }
  // Roof clutter: an air unit, a water tank on legs, an antenna.
  rect(g, 6, 55, 9, 5, '#24121e');
  rect(g, 7, 56, 7, 1, '#3e2232');
  rect(g, 140, 54, 10, 7, '#24121e');
  rect(g, 141, 61, 1, 3, '#24121e');
  rect(g, 148, 61, 1, 3, '#24121e');
  rect(g, 122, 50, 1, 14, '#24121e');
  rect(g, 121, 49, 3, 1, '#ff4040');
  // Red's base: the glowing pad and its flag at home.
  rect(g, 26, 59, 18, 1, '#ff5a4f');
  dither(g, 24, 58, 22, 1, '#ff5a4f', '#0000');
  sprite(g, 34, 47, FLAG, { p: '#d8d8d8', f: '#ff3b30' });
  rect(g, 34, 53, 1, 6, '#d8d8d8');
  // Blue's base: the pad, its pole bare.
  rect(g, 126, 63, 18, 1, '#3aa0ff');
  dither(g, 124, 62, 22, 1, '#3aa0ff', '#0000');
  rect(g, 134, 51, 1, 12, '#d8d8d8');
  // The runner over the gap, blue's flag with him, the wind of his jump behind.
  for (const [x, y, w] of [
    [96, 41, 10],
    [100, 45, 14],
    [94, 49, 8],
  ]) {
    rect(g, x, y, w, 1, '#ffe2b0');
  }
  sprite(g, 80, 37, RUNNER, { h: '#0b0710', b: '#0b0710', p: '#d8d8d8', f: '#2f8cff' });
};

/** A xenomorph in profile, walking left: the long head swept back, a hooked tail. */
const XENO = [
  '.....hhhhhhh......',
  '...shhhhhhhhhh....',
  '..sssbb...........',
  '.ttbbbbb..........',
  '...bbbbbbbb.......',
  '..b.bbbbbbbbk.....',
  '.b..bb...bb.kk....',
  '.b..b.....b..kk...',
  '...b......b...kkk.',
  '..b......b.....kk.',
];

/** A marine seen from behind, his rifle to the right. */
const MARINE = [
  '...hhhh....',
  '..hhhhhh...',
  '..hhhhhh...',
  '...bbbb....',
  '.bbbbbbbb..',
  'bbbbbbbbbg.',
  'bb.bbbb.ggg',
  'bb.bbbb.b..',
  '...bbbb....',
  '...ll.ll...',
  '...ll.ll...',
  '..lll.lll..',
];

/** Survival: a station corridor under emergency lights, the hive coming through the far door. */
export const paintSurvival = (g: Paint) => {
  const rnd = seeded(13);
  const vx = 80;
  const vy = 40;
  rect(g, 0, 0, ART_W, ART_H, '#081012');
  // Floor and ceiling as wedges toward the far door; the walls are what is left.
  g.fillStyle = '#0e1719';
  g.beginPath();
  g.moveTo(0, 90);
  g.lineTo(62, 54);
  g.lineTo(98, 54);
  g.lineTo(160, 90);
  g.fill();
  g.fillStyle = '#060b0c';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(62, 24);
  g.lineTo(98, 24);
  g.lineTo(160, 0);
  g.fill();
  // The floor's grating, lines to the vanishing point.
  g.fillStyle = '#1b2a2c';
  for (let i = -6; i <= 6; i++) {
    for (let y = 56; y < 90; y++) {
      const x = vx + (i * 14 * (y - vy)) / 50;
      g.fillRect(Math.round(x), y, 1, 1);
    }
  }
  for (const y of [58, 63, 70, 80]) {
    const half = 18 + ((y - 54) * 80) / 36;
    rect(g, vx - half, y, half * 2, 1, '#1b2a2c');
  }
  // Wall ribs, each with a red emergency lamp, closer ones larger.
  for (const [x, top, bot, lamp] of [
    [8, 3, 86, 4],
    [30, 13, 72, 3],
    [46, 19, 63, 2],
    [56, 22, 58, 1],
  ]) {
    for (const side of [x, 160 - x - lamp]) {
      rect(g, side, top, lamp, bot - top, '#16262a');
      rect(g, side, top + (bot - top) * 0.3, lamp, lamp + 1, '#ff3b2f');
    }
  }
  // Red light on the walls by the lamps.
  dither(g, 12, 20, 4, 30, '#3a1414', '#0000');
  dither(g, 144, 20, 4, 30, '#3a1414', '#0000');
  // The far door, green haze through it.
  rect(g, 62, 24, 36, 30, '#1f3a26');
  dither(g, 62, 24, 36, 30, '#2f5a32', '#1f3a26');
  rect(g, 66, 28, 28, 26, '#5fae4a');
  dither(g, 66, 28, 28, 4, '#5fae4a', '#2f5a32');
  // Resin over the door frame.
  for (let i = 0; i < 30; i++) {
    rect(g, 62 + rnd() * 36, 24 + rnd() * 4, 1, 1 + rnd() * 3, '#0b1410');
  }
  // The hive coming through: one in the door, one on the ceiling, one on the floor nearer.
  const inks = { h: '#050708', s: '#3c5a5e', b: '#050708', t: '#7dff4a', k: '#050708' };
  sprite(g, 70, 42, XENO, inks, false, 1);
  sprite(g, 74, 22, XENO.map(r => r).reverse(), inks, true, 1);
  sprite(g, 88, 52, XENO, inks, true, 2);
  // Acid on the floor: puddles and a drip from the ceiling.
  for (const [x, y, w] of [
    [44, 76, 6],
    [96, 82, 8],
    [70, 66, 4],
  ]) {
    rect(g, x, y, w, 1, '#7dff4a');
    rect(g, x + 1, y - 1, w - 2, 1, '#3f8a2a');
  }
  rect(g, 86, 30, 1, 3, '#7dff4a');
  // The squad: two marines from behind, one firing, a tracer to the near one.
  const squad = { h: '#1d2a20', b: '#2b3a2c', g: '#111', l: '#1d2a20' };
  sprite(g, 38, 66, MARINE, squad, false, 2);
  sprite(g, 124, 68, MARINE, squad, true, 2);
  rect(g, 40, 67, 14, 1, '#4a6a4c');
  for (let i = 0; i < 30; i++) {
    rect(g, 60 + i, 76 - i * 0.5, 1, 1, i & 2 ? '#ffe680' : '#fff');
  }
  rect(g, 57, 74, 4, 4, '#ffe680');
  rect(g, 56, 75, 6, 2, '#fff');
  rect(g, 58, 73, 2, 6, '#fff');
};

/** Deathmatch: four runners in their own colours on one roof at night, tracers between them, a ranking in the corner. */
export const paintDeathmatch = (g: Paint) => {
  const rnd = seeded(21);
  bands(g, 0, [
    [14, '#070b1c'],
    [12, '#0f1634'],
    [12, '#1a2150'],
    [12, '#2a2f66'],
    [40, '#3b3a78'],
  ]);
  for (let i = 0; i < 30; i++) {
    rect(g, rnd() * ART_W, rnd() * 34, 1, 1, rnd() < 0.3 ? '#fff' : '#8d9bd8');
  }
  // Far towers with lit windows.
  for (let x = 0; x < ART_W;) {
    const w = 9 + rnd() * 12;
    const h = 14 + rnd() * 26;
    rect(g, x, 56 - h, w, h, '#14173a');
    for (let y = 56 - h + 3; y < 54; y += 4) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        if (rnd() < 0.35) {
          rect(g, wx, y, 1, 2, '#ffd37a');
        }
      }
    }
    x += w + 1;
  }
  // The roof: a slab with a lit edge and tar seams.
  rect(g, 0, 56, ART_W, 34, '#1d1f2e');
  rect(g, 0, 56, ART_W, 2, '#5b5f86');
  dither(g, 0, 58, ART_W, 2, '#2a2d44', '#1d1f2e');
  for (const y of [66, 76, 86]) {
    rect(g, 0, y, ART_W, 1, '#2a2d44');
  }
  // Four runners, each in the colour the game gives a player (the first four of PLAYER_COLORS).
  const runner = (x: number, y: number, c: string, flip: boolean) =>
    sprite(g, x, y, MARINE, { h: '#e8d4bc', b: c, g: '#111', l: '#23253a' }, flip, 2);
  // Tracers first, so that the runners stand over them.
  for (let i = 0; i < 40; i++) {
    rect(g, 34 + i, 60 + i * 0.25, 1, 1, i & 2 ? '#ffe680' : '#fff');
    rect(g, 124 - i, 52 + i * 0.35, 1, 1, i & 2 ? '#ffe680' : '#fff');
  }
  runner(20, 44, '#ff3d4f', false);
  runner(122, 36, '#2f80ff', true);
  runner(60, 62, '#2ecc40', false);
  runner(96, 64, '#ffd60a', true);
  rect(g, 50, 70, 4, 4, '#ffe680');
  rect(g, 49, 71, 6, 2, '#fff');
  // The ranking in the corner: a bar per colour, the longest first.
  [
    ['#ff3d4f', 20],
    ['#2f80ff', 16],
    ['#2ecc40', 11],
    ['#ffd60a', 7],
  ].forEach(([c, n], i) => {
    rect(g, 4, 4 + i * 4, +n, 2, `${c}`);
  });
};
