// The map's sprites as grids of letters, one a pixel: '.' is clear, any other letter the colour
// its sprite's legend gives. The heroes are 16 x 16, facing the viewer, after the class tiles of
// the character screen (src/client/hud/cast-art.ts): the marine's red armour, the ninja's hood and
// blue blade, the hunter's silver mask, and the astronaut's suit that the marine and the ninja
// wear on the moon.
import { ROLE } from '../../../src/shared/kit';

export interface Sprite {
  legend: Readonly<Record<string, string>>;
  rows: readonly string[];
}

/** The hero's legs: standing, then the two steps of his walk. Their letters are the hero's. */
export const LEGS: readonly (readonly string[])[] = [
  ['....kppkkppk....', '....kppkkppk....', '....kbbkkbbk....'],
  ['....kppkkppk....', '....kbbkkppk....', '....kkk.kbbk....'],
  ['....kppkkppk....', '....kppkkbbk....', '....kbbk.kkk....'],
];

const OUTLINE = '#140e14';

/** The heroes' upper bodies, 13 rows; LEGS adds the last 3. */
const MARINE: Sprite = {
  legend: {
    k: OUTLINE,
    s: '#6e4129',
    S: '#a46a44',
    r: '#a8322a',
    R: '#e2604a',
    g: '#9aa4b0',
    G: '#4c5462',
    o: '#ffa040',
    c: '#ffcf70',
    p: '#4d4a58',
    b: '#1c1a1e',
  },
  rows: [
    '................',
    '......kkkk......',
    '.....kSSSsk.....',
    '....kSSSSssk....',
    '....kSkSSksk....',
    '....ksSSSssk....',
    '.....ksssskc....',
    '..kkRRksskRRkk..',
    '..kRRRrrrrRRRk..',
    '..krRrrrrrrRrk..',
    '.kGggggggggggGok',
    '..kSkrrrrrrkSk..',
    '....kppppppk....',
  ],
};

const NINJA: Sprite = {
  legend: {
    k: OUTLINE,
    n: '#1c1e28',
    N: '#3a3f54',
    s: '#b98260',
    w: '#f4f0e8',
    o: '#e0782a',
    c: '#7fd0ff',
    C: '#e0f6ff',
    p: '#2e3244',
    b: '#121218',
  },
  rows: [
    '............kk..',
    '......kkkk.kCk..',
    '.....kNNnnkCk...',
    '....kNNnnnkck...',
    '....kswssswk....',
    '....knnnnnnk....',
    '.....knnnnk.....',
    '..kkNNknnkNNkk..',
    '..kNnnooonnnNk..',
    '..knnnnnooonnk..',
    '..knNnnnnnoonk..',
    '..kskkNnnNkksk..',
    '....knnnnnnk....',
  ],
};

const HUNTER: Sprite = {
  legend: {
    k: OUTLINE,
    d: '#2a2018',
    D: '#6a5034',
    S: '#a4a8ae',
    W: '#e8ecf0',
    r: '#ff3a24',
    m: '#545860',
    a: '#8a7a58',
    g: '#4a5a32',
    G: '#6c7c44',
    n: '#26261e',
    p: '#4a4a34',
    b: '#1c1a14',
  },
  rows: [
    '................',
    '.....kkkkkk.....',
    '....kDSWWSDk....',
    '...kdSWSSWSdk...',
    '...kdSrSSrSdk...',
    '...kDdSSSSdDk...',
    '...kdDkmmkDdk...',
    '..kkdkaaaakdkk..',
    '..kaagggggggaak.',
    '..kgGgngngngGgk.',
    '..kggggggggggk..',
    '.WWkgGggggGgkSk.',
    '....kggggggk....',
  ],
};

const ASTRONAUT: Sprite = {
  legend: {
    k: OUTLINE,
    W: '#eef2f6',
    w: '#a9b3c2',
    v: '#1a2848',
    V: '#7ab0ea',
    g: '#f2b632',
    o: '#f7782a',
    p: '#c9d1dc',
    b: '#6c7686',
  },
  rows: [
    '................',
    '.....kkkkkk.....',
    '....kWWWWWWk....',
    '...kWggggggwk...',
    '...kgvVVvvvgk...',
    '...kgvvVvvvgk...',
    '...kwgggggggk...',
    '..kkkwWWWWwkkk..',
    '..kWWwWooWwWWk..',
    '..kWWWwwwwWWwk..',
    '..kwkWWWWWWkwk..',
    '..kWkWWWWWWkWk..',
    '....kWWWWWWk....',
  ],
};

/** Each campaign class's hero, by ROLE. */
export const HEROES: Readonly<Record<number, Sprite>> = {
  [ROLE.MARINE]: MARINE,
  [ROLE.NINJA]: NINJA,
  [ROLE.HUNTER]: HUNTER,
};

/** On the moon the marine and the ninja wear the astronaut's suit; the hunter keeps his own gear. */
export const heroOf = (role: number, moon: boolean): Sprite =>
  moon && role != ROLE.HUNTER ? ASTRONAUT : HEROES[role];

/** A whole frame of a hero: his upper body and the legs of `step` (0 standing, 1 and 2 walking). */
export const heroRows = (s: Sprite, step: number): string[] => [...s.rows, ...LEGS[step]];

/** A node's plate, 9 x 6: H its light rim, M its face, D its shaded edge. */
export const PLATE: readonly string[] = [
  '..kkkkk..',
  '.kHHHHHk.',
  'kHMMMMMDk',
  'kMMMMMMDk',
  '.kDDDDDk.',
  '..kkkkk..',
];

/** A palm of Landfall's beach, 9 x 11. */
export const PALM: Sprite = {
  legend: { k: OUTLINE, l: '#3f8a3a', L: '#6cb84e', t: '#8a5a32', T: '#b07a44' },
  rows: [
    '..lll.ll.',
    '.lLLLlLLl',
    'lLl.lLLl.',
    'l..llTll.',
    '...l.tl.l',
    '.....t...',
    '....tT...',
    '....tT...',
    '...tT....',
    '...tT....',
    '..kkkk...',
  ],
};

/** The rocket on the launch pad, 7 x 18. */
export const ROCKET: Sprite = {
  legend: { k: OUTLINE, w: '#eef1f4', W: '#b4bcc8', r: '#d0392a', R: '#ff6a4a', v: '#3a6ea8' },
  rows: [
    '...k...',
    '..krk..',
    '..kRk..',
    '.krrrk.',
    '.kwwWk.',
    '.kwvWk.',
    '.kwwWk.',
    '.kwwWk.',
    '.kwwWk.',
    '.kwrWk.',
    '.kwwWk.',
    '.kwwWk.',
    'krwwWrk',
    'krwwWrk',
    'krkkkrk',
    'kk...kk',
    '.......',
    '.......',
  ],
};

/** The padlock on the palace's gate, 5 x 6. */
export const PADLOCK: Sprite = {
  legend: { k: OUTLINE, g: '#f2b632', G: '#a87a1a' },
  rows: ['.kkk.', 'k...k', 'kgggk', 'kgkgk', 'kGGGk', '.kkk.'],
};

/** Checks that every row of every sprite has the same width; a typo shows at once. */
export const widthOf = (rows: readonly string[]): number => {
  const w = rows[0].length;
  if (rows.some(r => r.length != w)) {
    throw new Error(`a sprite's rows differ in width: ${rows.join('|')}`);
  }
  return w;
};
