// Command line of `npm run perf`.
export const USAGE = `usage: npm run perf -- [options]       (a real match, headed Chrome, on AC power)
  --maps all|a,b        the maps (highline, tranquility, landfall, seraphfall; default all), or the
                        arenas palace, fort and caves, named alone, played in --game boss, assassination and
                        survival; the caves with --monkey alone: the conquest's first level, --minutes shared
                        between its six parts, the ship's clearing and its leave at the end
  --spots all|a,b       the spots: base, busy, heavy, close, hot (the user's lag spot; not on Highline;
                        default all)
  --target <name>       a targeted run instead of the map sweep: a map (with --at or --cams) or a character
                        (ninja, marine, hunter, xeno, astronaut), held close, near, far and as a crowd on --map;
                        crawler and zombie: the same in a survival room, on the branch only (--ref is not
                        measured), against a xeno and a marine at the same spots of the same build
  --map <name>          the map a character is measured on (default highline)
  --at x,y,z            a point of a map: spots close (3 m), near (15 m), far (60 m or past the scenery's
                        switch distance) and over (the high view); --look x,y,z or --yaw <rad> sets the
                        way the cameras face (default: yaw 0, toward -z)
  --cams a,b            the named cameras of scripts/shots/cameras/ of the target map, as spots
  --ref <git ref>       alternate with this ref's build; its numbers are kept (--no-cache: measure it again)
  --secs 10             seconds a spot is recorded
  --rounds 2            alternated rounds after the warm-up (a third only when two disagree by > 0.5 ms)
  --warmup 1            discarded rounds first
  --quick               the map the change touches (from the diff against --ref), its two worst spots
  --no-events           skip the one-off events (weapon switch, kill, death; a glory kill when one happens;
                        crawler and zombie: a crawler's burst, its latch, the zombie's rise and its talons)
  --shots               also save a picture of each spot to <out>/<stamp>/shots/ (to judge a camera by eye)
  --hot                 the quick profile (about 10 min): a tour of each map that has one (its \`tour\`
                        cameras, scenes that move or fight, the hot spot among them; else the hot spot alone),
                        --secs 5, no warm-up round, the one-off events only where a saber fight is staged
                        (Seraphfall); flags given beside it win (--hot --secs 10, --hot --spots base,hot)
  --monkey              monkey testing (the user, 2026-12-18): a real match per map, the own player played by
                        seeded random inputs through the game's keys and mouse (walk, sprint, jump, slide,
                        look round, shoot, switch, a ship on Tranquility), drifting to the fights and the high
                        ground; every frame drop kept (time, place, events, screenshot, CPU and GPU), the run
                        replayed --tries times to mark each of the 10 worst "repeats" or "once"; pixel art in
                        Fine by default (--no-pixel, --art); --ref is not taken
  --seed <n>            the monkey's seed (default: a random one, printed); the same seed presses the same keys
  --minutes 3           the monkey's minutes a map
  --from <s> --to <s>   replay the seed's game seconds from..to alone, --tries times (default 3), to isolate a drop
  --tries <n>           the monkey's replays (default 2 after a run, 3 for a window)
  --defend              the monkey defends the landing's first round (--game assault): behind the bunkers, in
                        the trenches; without it he comes by barge
  --orbit               the monkey boards a ship and goes up to orbit and back all along (Tranquility): the
                        figures by height (ground, fade, orbit), pictures of the moon on the first way down
  --role <class>        the class the monkey's own player plays (marine, ninja, hunter, xeno; default: the map's
                        first): the xeno's and the Hunter's visions are drawn for them alone
  --holder <faction>    who holds the fort (terran, hyoko, krigare; default terran): its dress and its garrison's class;
                        the monkey on --maps fort alone, the night infiltration as conquest plays it
  --no-pixel            the monkey in the classic render
  --uncapped            the monkey uncapped, as the other modes run (default: vsync and the game's pacing,
                        as players play; a drop is then a frame of two refresh intervals or more)
  --list                print the spots and exit
  --out <dir>           reports go to <dir>/<stamp>/ (default .perf/)
  --port <n>            port of the server (default 5198)
  --pixel               play in the pixel-art mode (?pixel=1) on both builds; its base numbers are cached apart;
                        without it the classic render (?pixel=0), the game's default being pixel art since V3
  --art <n>             the pixel grain on the branch (?art=): 0 Ultra (the screen's own pixels), 1 Fine, 1.5 Medium, 2 Coarse (default 2)
  --base-art <n>        the pixel grain on the base (default: --art's), to set one grain against another
  --aa <mode>           the anti-aliasing on the branch (?aa=): fxaa, msaa2, msaa4, smaa; default base, the
                        renderer's own from before the option (MSAA 4x classic, none in pixel art), which
                        the base always plays, so the numbers hold without the flag
  --shadows <level>     the sun's shadows on the branch (?shadows=): fine (default, the game's own) or standard, the
                        monkey's too; the base plays the same (a build from before the option its own)
  --detail <level>      the monkey's Details (?detail=): low, medium or high; without it the page's own, High
  --game <mode>         the game mode the match plays (ctf, survival, deathmatch, zone, assassination, escort;
                        default ctf); its base numbers are cached apart
  --champion            Rules.champion = 3 as in conquest: the first foe bot is gold with his health bar
                        (assassination's officer is gold already); its base numbers are cached apart
  --rank <n>            a ranked room (Rules.ranked) where the player and every bot are rank n (1 to 10) and wear
                        its armour (a helmet from rank 2); the rank kits replace the racks; base cached apart
  --generated <seed>    play the map each --maps draws from this seed (the conquest's generated variant, gen/), not
                        the hand-made one; its spots are derived from the generated world (over: a high view of
                        the middle, busy: the middle where the bots fight, both moving); base cached apart per seed
  --headless            check the flow only, in headless Chrome: no GPU numbers; allowed on battery
  --counters            the GPU work of each spot (draws, vertices, programs, buffer bytes, texture
                        uploads) on the page frozen, in headless Chrome on SwiftShader, compared with
                        src/client/perf/counters.data.ts (no GPU; Linux or macOS; --maps, --spots)`;

const FLAGS = new Set([
  'help',
  'quick',
  'list',
  'no-cache',
  'headless',
  'no-events',
  'shots',
  'pixel',
  'hot',
  'monkey',
  'defend',
  'orbit',
  'no-pixel',
  'uncapped',
  'counters',
  'champion',
]);
/** The room's GameModes (src/shared/mode.ts MODES; perf.test.mjs checks they agree: a script cannot import the .ts). */
export const GAME_NAMES = [
  'ctf',
  'survival',
  'deathmatch',
  'zone',
  'assassination',
  'escort',
  'boss',
  'assault',
  'tactics',
];
export const MAP_NAMES = ['highline', 'tranquility', 'landfall', 'seraphfall'];
/**
 * The arenas (src/shared/maps.ts ARENAS): named alone (--maps palace, --target palace), never in
 * `all`, each played in its own game mode whatever --game says (spots.mjs plan()), but for
 * revolt, whose monkey plays the --game asked (deathmatch, survival).
 */
export const ARENA_MODES = {
  palace: 'boss',
  fort: 'assassination',
  caves: 'survival',
  revolt: 'assassination',
};
/** `hot` is the user's own lag spot (2026-12-18), on the maps that have one (not Highline: smooth). */
/** The spots of a generated map, derived from its world by the page (demo/perf.ts derive()). */
export const GENERATED_SPOTS = ['over', 'busy'];
export const SPOT_NAMES = ['base', 'busy', 'heavy', 'close', 'hot'];

/** The anti-aliasing modes (src/client/render/aa/data.ts AA_MODES) and `base`, the renderer's own. */
export const AA_NAMES = ['base', 'fxaa', 'msaa2', 'msaa4', 'smaa'];
/** The Shadows option's levels (src/client/render/cascade/levels.ts SHADOW_LEVELS). */
export const SHADOW_NAMES = ['standard', 'fine'];
/** The game's own (levels.ts SHADOW_DEFAULT), what players see. */
export const SHADOW_LEVEL = 'fine';
/** The Details option's levels (src/client/details/data.ts DETAILS). */
export const DETAIL_NAMES = ['low', 'medium', 'high'];

/** A grain the Options tab offers (options/pixel.ts PIXEL_SIZES), else `fallback` when none is given. */
const grain = (v, fallback) => {
  if (v === undefined) {
    return fallback;
  }
  if (!['0', '1', '1.5', '2'].includes(v)) {
    throw new Error(`a grain is 0, 1, 1.5 or 2, not ${v}`);
  }
  return +v;
};

export const parseArgs = argv => {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      throw new Error(`unexpected argument ${a}`);
    }
    const key = a.slice(2);
    o[key] = FLAGS.has(key) ? true : argv[++i];
    if (o[key] === undefined) {
      throw new Error(`--${key} needs a value`);
    }
  }
  return o;
};

const list = (text, all, what, more = []) => {
  const names = !text || text === 'all' ? all : text.split(',');
  const bad = names.find(n => !all.includes(n) && !more.includes(n));
  if (bad) {
    throw new Error(`unknown ${what} ${bad}: ${[...all, ...more].join(', ')}`);
  }
  return names;
};

export const vec = (text, what) => {
  const v = text.split(',').map(Number);
  if (v.length !== 3 || v.some(Number.isNaN)) {
    throw new Error(`--${what} wants x,y,z`);
  }
  return v;
};

/** The classes --role takes (src/client/catalog/index.ts ClassKey). */
export const ROLE_NAMES = ['marine', 'ninja', 'hunter', 'xeno'];
/** The factions --holder takes (demo/perf-fort.ts HOLDERS; monkey.test.mjs checks they agree). */
export const HOLDER_NAMES = ['terran', 'hyoko', 'krigare'];

/** The monkey's own options (--monkey): seed, minutes, the window to replay and the replays. */
const monkeyOf = (o, num) => {
  if (o.ref) {
    throw new Error('--monkey plays the branch alone: no --ref');
  }
  if ((o.from === undefined) !== (o.to === undefined)) {
    throw new Error('--from and --to go together');
  }
  const window = o.from !== undefined;
  const from = window ? num('from', 0, 0) : undefined;
  const to = window ? num('to', 0, 0) : undefined;
  if (window && to <= from) {
    throw new Error('--to must come after --from');
  }
  return {
    monkey: true,
    defend: !!o.defend,
    orbit: !!o.orbit,
    role: o.role === undefined ? undefined : list(o.role, ROLE_NAMES, 'role')[0],
    holder: o.holder === undefined ? undefined : list(o.holder, HOLDER_NAMES, 'holder')[0],
    seed: o.seed === undefined ? Math.floor(Math.random() * 1e6) : num('seed', 0, 0),
    minutes: num('minutes', 3, 0.1),
    from,
    to,
    tries: num('tries', window ? 3 : 2, 0),
    uncapped: !!o.uncapped,
  };
};

/** --generated: a seed, a whole number from 0 (the registry's `generated(key, seed)`). */
const seedOf = v => {
  if (v === undefined) {
    return undefined;
  }
  if (!/^\d+$/.test(v)) {
    throw new Error(`--generated wants a seed (a whole number), not ${v}`);
  }
  return +v;
};

/** --rank: a whole rank, 1 to 10 (shared/rank/data.ts RANK_MAX; perf.test.mjs checks it), 0 when none. */
const rankOf = v => {
  if (v === undefined) {
    return 0;
  }
  if (!/^([1-9]|10)$/.test(v)) {
    throw new Error(`--rank wants a rank from 1 to 10, not ${v}`);
  }
  return +v;
};

/** The options with their defaults and checks; `o` is parseArgs()'s. */
export const settle = o => {
  const num = (k, d, min) => {
    const v = o[k] === undefined ? d : +o[k];
    if (!Number.isFinite(v) || v < min) {
      throw new Error(`--${k} wants a number of at least ${min}`);
    }
    return v;
  };
  if (o.role !== undefined && !o.monkey) {
    throw new Error("--role is the monkey's own player: it wants --monkey");
  }
  if (o.holder !== undefined && !(o.monkey && o.maps === 'fort')) {
    throw new Error('--holder says who holds the fort: it wants --monkey --maps fort');
  }
  if (o.maps?.split(',').includes('caves')) {
    if (!o.monkey) {
      throw new Error('the caves have no spots: they want --monkey');
    }
    if (o.role === 'xeno') {
      throw new Error('no xeno plays the caves: --role marine, ninja or hunter');
    }
    if (o.to !== undefined && +o.to > num('minutes', 3, 0.1) * 60) {
      throw new Error('--to is past the end of the play: give the --minutes of the run it replays');
    }
  }
  if (o.generated !== undefined && (o.target || o.monkey || o.counters)) {
    throw new Error('--generated plays the map sweep alone: no --target, --monkey or --counters');
  }
  return {
    maps: list(o.maps, MAP_NAMES, 'map', Object.keys(ARENA_MODES)),
    mapsGiven: o.maps !== undefined && o.maps !== 'all',
    // --hot (2026-12-18, the user: a quick profile of about 10 min): its defaults, under the flags given.
    // A generated map has no hand-made `hot`: its spots are over and busy (spots.mjs).
    spots:
      o.generated !== undefined
        ? list(o.spots, GENERATED_SPOTS, 'spot')
        : o.hot && o.spots === undefined
          ? ['hot']
          : list(o.spots, SPOT_NAMES, 'spot'),
    spotsGiven: o.spots !== undefined,
    target: o.target,
    map: o.map ?? 'highline',
    at: o.at && vec(o.at, 'at'),
    look: o.look && vec(o.look, 'look'),
    yaw: o.yaw === undefined ? undefined : +o.yaw,
    cams: o.cams?.split(','),
    ref: o.ref,
    secs: num('secs', o.hot ? 5 : 10, 1),
    rounds: num('rounds', 2, 1),
    warmup: num('warmup', o.hot ? 0 : 1, 0),
    quick: !!o.quick,
    list: !!o.list,
    // 'attack': only in a visit whose spots stage an attack (eventsIn(), spots.mjs).
    events: o['no-events'] ? false : o.hot ? 'attack' : true,
    hot: !!o.hot,
    shots: !!o.shots,
    cache: !o['no-cache'],
    headless: !!o.headless,
    // The monkey plays pixel art in Fine unless told otherwise (the user's default).
    pixel: o.monkey ? !o['no-pixel'] : !!o.pixel,
    art: grain(o.art, o.monkey ? 1 : 2),
    counters: !!o.counters,
    game: o.game === undefined ? undefined : list(o.game, GAME_NAMES, 'game')[0],
    champion: !!o.champion,
    generated: seedOf(o.generated),
    rank: o.rank === undefined ? 0 : rankOf(o.rank),
    baseArt: grain(o['base-art'], grain(o.art, 2)),
    aa: o.aa === undefined ? 'base' : list(o.aa, AA_NAMES, 'anti-aliasing')[0],
    shadows: o.shadows === undefined ? SHADOW_LEVEL : list(o.shadows, SHADOW_NAMES, 'shadows')[0],
    detail: o.detail === undefined ? undefined : list(o.detail, DETAIL_NAMES, 'detail')[0],
    ...(o.monkey && monkeyOf(o, num)),
    out: o.out ?? '.perf',
    port: num('port', 5198, 1),
  };
};
