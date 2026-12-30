// The guards' helmet (helmet.ts; data/look.ts for the axes). The user's pick of three shapes, "A, its beak amplified and the
// crest on top reduced"; then "the beak a little smaller, less round on top, it looks like a big bubble", "sharper
// cheekbones, breathing grilles on the sides", "a little lower, its top slightly flattened", "its foot a little shorter" (2026-12-30). A sallet's nape, a
// barbute's cheeks either side of an open strip, a beak between them; from the brow up its sides lean in as a roof's.

export const HELM = {
  /**
   * Its ribs, from the front round to the nape: the turn (degrees), then its rows from the foot to the crown, [out from
   * the middle line (mm), height (m)]: foot, jaw, the cheek's hollow, the cheekbone, the slit's foot and top, brow, temple, three of the
   * crown. The beak's point is the first rib's third place. Under it his skull: 0.101 ahead at the chin, 0.114 at the nose, 0.095 at an ear.
   */
  ribs: [
    [
      0,
      [
        [170, 1.53],
        [186, 1.564],
        [202, 1.6],
        [190, 1.633],
        [166, 1.662],
        [153, 1.682],
        [143, 1.7],
        [124, 1.742],
        [94, 1.782],
        [64, 1.813],
        [1, 1.822],
      ],
    ],
    [
      10,
      [
        [149, 1.533],
        [161, 1.565],
        [172, 1.601],
        [170, 1.636],
        [154, 1.664],
        [146, 1.684],
        [139, 1.702],
        [121, 1.743],
        [91, 1.782],
        [62, 1.812],
        [1, 1.822],
      ],
    ],
    [
      22,
      [
        [118, 1.54],
        [123, 1.569],
        [129, 1.601],
        [145, 1.642],
        [138, 1.667],
        [135, 1.687],
        [131, 1.705],
        [114, 1.746],
        [85, 1.782],
        [59, 1.811],
        [1, 1.822],
      ],
    ],
    [
      42,
      [
        [87, 1.551],
        [84, 1.573],
        [86, 1.6],
        [132, 1.65],
        [121, 1.674],
        [119, 1.694],
        [116, 1.711],
        [104, 1.75],
        [77, 1.783],
        [54, 1.81],
        [1, 1.822],
      ],
    ],
    [
      64,
      [
        [80, 1.558],
        [78, 1.577],
        [81, 1.602],
        [127, 1.657],
        [114, 1.679],
        [112, 1.699],
        [110, 1.715],
        [99, 1.752],
        [73, 1.785],
        [51, 1.81],
        [1, 1.822],
      ],
    ],
    [
      88,
      [
        [82, 1.559],
        [82, 1.578],
        [86, 1.604],
        [111, 1.659],
        [111, 1.681],
        [111, 1.701],
        [108, 1.716],
        [98, 1.753],
        [73, 1.787],
        [52, 1.811],
        [1, 1.822],
      ],
    ],
    [
      112,
      [
        [102, 1.558],
        [98, 1.578],
        [98, 1.603],
        [107, 1.652],
        [112, 1.681],
        [112, 1.7],
        [110, 1.716],
        [101, 1.754],
        [77, 1.789],
        [55, 1.812],
        [1, 1.822],
      ],
    ],
    [
      145,
      [
        [130, 1.564],
        [123, 1.582],
        [114, 1.604],
        [113, 1.65],
        [118, 1.68],
        [119, 1.7],
        [118, 1.717],
        [109, 1.757],
        [85, 1.791],
        [60, 1.813],
        [1, 1.822],
      ],
    ],
    [
      180,
      [
        [150, 1.566],
        [138, 1.586],
        [122, 1.605],
        [117, 1.65],
        [124, 1.68],
        [127, 1.7],
        [127, 1.718],
        [119, 1.759],
        [94, 1.793],
        [64, 1.814],
        [1, 1.822],
      ],
    ],
  ] as readonly (readonly [deg: number, rows: readonly (readonly number[])[]])[],
  /** How far back each row's middle lies (mm). */
  back: [0, 0, 0, 0, 0, 0, 0, 4, 12, 18, 22],
  /** Half the open strip under the slit, how wide the gold beside it is, the slit's end and its frame's (degrees). */
  strip: 3.4,
  edge: 4,
  end: [50, 55],
  sunk: 0.012,
  /** The gold, in rows: at the foot (a guard's), round the slit. */
  rim: 0.35,
  frame: [3.7, 5.55],
  /** The lines it is cut along, far, near and close: turns each side besides those of its gold, and rows. */
  turns: [
    [22, 110],
    [11, 32, 48, 64, 100, 128, 155],
    [11, 22, 32, 42, 53, 64, 88, 115, 148],
  ],
  rows: [
    [2, 3, 7.4],
    [1.3, 2, 2.65, 3, 7, 8, 9.2],
    [1.3, 2, 2.65, 2.93, 3.07, 6.3, 7, 8, 9],
  ],
  /**
   * The breathing grille in each cheek, but far: its turns and rows (lines of the two tables above), its slots' turns, and
   * how much lighter than the plates its bars are, rubbed bright: black on black, it did not show.
   */
  grille: {
    turns: [11, 32],
    rows: [1.3, 2.65],
    slots: [
      [12.6, 15.4],
      [17.4, 20.9],
      [23.6, 28.6],
    ],
    bright: 4.5,
  },
  /** The crest, a thin, low ridge (the user, 2026-12-30): from which row ahead, over the crown, to which behind; in how many steps; how high, half how wide. */
  crest: { high: 0.009, w: 0.007, from: 5.5, to: 2.6, steps: [4, 10, 16] },
};
