import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../src/shared/kit';
import { decode } from '../../art';
import { PAINTED_OURS, PAINTED_THEIRS, RAMPS, recolour } from '../recolour';
import { STORY_KEYS } from '../story/keys';
import { loadStory } from '../story/load';
import { createActors, firesAt, poseAt } from './actors';
import type { Cel } from './actors';
import { ACTING, ASH, LAYOUT_W, MOTION_FPS } from './data';
import { FIGHTERS, actingOf, framingOf, motionOf } from './fighters';
import { createMotion } from './motion';

const NAME = 'briefing-assault';
/** The briefings with soldiers running and firing. */
const BATTLES = ['briefing-assault', 'briefing-defence'] as const;
/** The assault with a faction's own fighters (the user, 2026-12-25), and the other scenes with them. */
const FACTIONS = ['briefing-assault-krigare', 'briefing-assault-hyoko'] as const;
const OTHERS = [
  'briefing-defence-krigare',
  'briefing-defence-hyoko',
  'briefing-frontier-krigare',
  'briefing-frontier-hyoko',
  'briefing-raid-krigare',
  'briefing-raid-hyoko',
] as const;
const acts = ACTING[NAME];
const FLAGS = ['colours', 'banner'];
const MINUTE = 60 * MOTION_FPS;

/** Every briefing with figures. */
const SCENES = [
  ...BATTLES,
  ...FACTIONS,
  ...OTHERS,
  'briefing-uprising',
  'briefing-raid',
  'briefing-frontier',
  'victory-terran',
  'victory-hyoko',
] as const;
/** A briefing with its figures, in `faction`'s colours against `rival`'s. */
const load = async (
  faction: number = ROLE.MARINE,
  rival?: number,
  name: (typeof SCENES)[number] = NAME,
) => {
  const art = await loadStory(name);
  const pick = recolour(art.pick, faction, rival);
  const [w] = art.size;
  const cels = await art.actors!();
  const still = decode(pick, STORY_KEYS);
  return {
    name,
    w,
    cels,
    still,
    palette: pick[0],
    actors: createActors(still, w, [pick[0], STORY_KEYS], cels, actingOf(name)!),
  };
};

/** The picture's frame `n` as picture.ts makes it: the figures cleared, the lights, the figures. */
const player = ({ name, w, still, actors }: Awaited<ReturnType<typeof load>>) => {
  const k = w / LAYOUT_W;
  const m = createMotion(
    actors.quiet,
    w,
    motionOf(name).map(r => ({ ...r, x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k })),
  );
  const out = still.slice();
  return (n: number) => {
    actors.clear(out);
    m.step(n / MOTION_FPS, out);
    actors.step(n, out);
    return out;
  };
};

describe('the assault with a faction’s own fighters', () => {
  it.each(FACTIONS)('keeps the scene’s lights, framing, flags and rivals: %s', name => {
    expect(motionOf(name)).toBe(motionOf(NAME));
    expect(framingOf(name)).toEqual({ keep: 330, corner: false });
    const rivals = ['colours', 'banner', 'port', 'gunner', 'sentry'];
    const all = actingOf(name)!;
    expect(all.slice(0, 5)).toEqual(acts.filter(a => rivals.includes(a.who)));
    expect(all.slice(5)).toEqual(FIGHTERS[name]);
    expect(actingOf(NAME)).toEqual(acts);
  });

  it.each([
    ['briefing-assault-krigare', 'bolt', 2],
    ['briefing-assault-hyoko', 'arrow', 4],
  ] as const)('has a cel for every pose, all of them shown: %s', async (name, shot, states) => {
    const { cels } = await load(ROLE.MARINE, undefined, name);
    for (const act of actingOf(name)!) {
      const { poses } = cels.figures[act.who];
      const seen = new Set(Array.from({ length: MINUTE }, (_, n) => poseAt(act, n, poses.length)));
      expect([...seen].sort((a, b) => a - b)).toEqual([...poses.keys()]);
    }
    expect(cels.figures.point.poses).toHaveLength(4 * states);
    expect(cels.figures[shot].poses[1][4]).toBe(''); // between two shots, the sky is empty
  });

  it.each(FACTIONS)('runs all three at their own pace, and shoots as the arm lets go: %s', name => {
    const at = (who: string) => FIGHTERS[name].find(a => a.who == who)!;
    const steps = ['rear', 'lead', 'point'].map(who =>
      Array.from({ length: MINUTE }, (_, n) => {
        const [a, b] = [n, n + 1].map(k => poseAt(at(who), k, 4) % 4);
        return (b - a + 4) % 4;
      }),
    );
    for (const [i, s] of steps.entries()) {
      expect(Math.max(...s)).toBe(1);
      expect(s.filter(Boolean).length / 60).toBeGreaterThan(4.5);
      expect(s.filter(Boolean).length / 60).toBeLessThan(6);
      for (const other of steps.slice(i + 1)) {
        expect(s.filter((v, n) => v && other[n]).length).toBeLessThan(
          s.filter(Boolean).length * 0.6,
        );
      }
    }
    const shot = FIGHTERS[name].at(-1)!;
    const left = [...Array(MINUTE).keys()].filter(n => poseAt(shot, n, 5) == 2);
    expect(left.length).toBeGreaterThan(10);
    for (const n of left) {
      expect(Math.floor(poseAt(at('point'), n + 1, 4) / 4)).toBe(1);
      expect([1, 2, 3].map(k => poseAt(shot, n + k, 5))).toEqual([0, 3, 4]);
    }
  });
});

describe('the other scenes with a faction’s own fighters', () => {
  it.each(OTHERS)(
    'keep the lights, the framing and the others; every pose shows: %s',
    async name => {
      const scene = name.slice(0, name.lastIndexOf('-'));
      expect(motionOf(name)).toBe(motionOf(scene));
      expect(framingOf(name)).toEqual(framingOf(scene));
      const own = FIGHTERS[name];
      const others = ACTING[scene].filter(a => !own.some(o => o.who == a.who));
      expect(actingOf(name)).toEqual([...others, ...own]);
      const { cels } = await load(ROLE.MARINE, undefined, name);
      expect(Object.keys(cels.figures).sort()).toEqual(
        actingOf(name)!
          .map(a => a.who)
          .sort(),
      );
      for (const act of own) {
        const { poses } = cels.figures[act.who];
        const seen = new Set(
          Array.from({ length: MINUTE }, (_, n) => poseAt(act, n, poses.length)),
        );
        expect([...seen].sort((a, b) => a - b)).toEqual([...poses.keys()]);
      }
    },
  );

  it.each([
    ['briefing-defence-krigare', 'bolt', 'laser'],
    ['briefing-defence-hyoko', 'arrow', 'shaft'],
    ['briefing-raid-krigare', 'bolt', 'ball'],
    ['briefing-raid-hyoko', 'arrow', 'shaft'],
  ] as const)('never shoot two together: %s', (name, ...shots) => {
    const [one, other] = shots.map(who => {
      const act = FIGHTERS[name].find(a => a.who == who)!;
      return [...Array(10 * MINUTE).keys()].filter(n => poseAt(act, n, 5) == 2);
    });
    const late = new Set(other);
    expect(one.length).toBeGreaterThan(50);
    expect(one.filter(n => [-2, -1, 0, 1, 2].some(d => late.has(n + d)))).toEqual([]);
  });

  it.each(OTHERS)('never move two of ours in step: %s', name => {
    const ours = FIGHTERS[name].filter(a =>
      ACTING[name.slice(0, name.lastIndexOf('-'))].some(o => o.who == a.who),
    );
    expect(ours.length).toBeGreaterThan(1);
    const moves = ours.map(a =>
      Array.from({ length: MINUTE }, (_, n) => poseAt(a, n, 9) != poseAt(a, n + 1, 9)),
    );
    for (const [i, one] of moves.entries()) {
      for (const other of moves.slice(i + 1)) {
        const both = one.filter((v, n) => v && other[n]).length;
        expect(both).toBeLessThan(one.filter(Boolean).length * 0.5);
      }
    }
  });
});

describe('the figures of a story picture', () => {
  it.each(SCENES)('leave every pixel outside their rectangles as painted: %s', async scene => {
    const it = await load(ROLE.MARINE, undefined, scene);
    const { name, w, cels, still } = it;
    const k = w / LAYOUT_W;
    const free = new Uint8Array(still.length / 4).fill(1);
    const open = (x: number, y: number, cw: number, ch: number) => {
      for (let j = y; j < y + ch; j++) {
        free.fill(0, j * w + x, j * w + x + cw);
      }
    };
    const all: Cel[] = [cels.quiet];
    for (const f of Object.values(cels.figures)) {
      all.push(...f.poses, f.tracer, ...f.shots);
    }
    all.forEach(([x, y, cw, ch]) => open(x, y, cw, ch));
    // Falling ash crosses the whole picture: a fleck a path may change, no more.
    const falls = motionOf(name).filter(r => r.kind == 'fall');
    const flecks = falls.reduce((s, r) => s + Math.round((r.w * k) / ASH.apart), 0);
    motionOf(name)
      .filter(r => r.kind != 'fall')
      .forEach(r => open(r.x * k, r.y * k, r.w * k, r.h * k));
    // A third where our own stand apart: the picture without them is one patch, trench to fort.
    const least = FIGHTERS[name] ? 1 / 3 : 0.4;
    expect(free.reduce((s, v) => s + v, 0)).toBeGreaterThan(free.length * least);
    const frame = player(it);
    let strayed = 0;
    for (let n = 0; n < 10 * MOTION_FPS; n++) {
      const out = frame(n);
      strayed = 0;
      for (let i = 0; i < free.length; i++) {
        if (
          free[i] &&
          (out[i * 4] != still[i * 4] ||
            out[i * 4 + 1] != still[i * 4 + 1] ||
            out[i * 4 + 2] != still[i * 4 + 2])
        ) {
          strayed++;
        }
      }
      expect(strayed).toBeLessThanOrEqual(flecks);
    }
  });

  it.each(SCENES)('leave nothing behind from frame to frame: %s', async scene => {
    const it = await load(ROLE.MARINE, undefined, scene);
    const run = player(it);
    for (let n = 0; n < 60; n++) {
      run(n);
    }
    expect(run(60)).toEqual(player(it)(60));
  });

  it('wear the factions’ colours of the picture', async () => {
    const painted = await load();
    const hyoko = await load(ROLE.NINJA, ROLE.HUNTER);
    const [a, b] = [player(painted), player(hyoko)];
    const ours = PAINTED_OURS.map(c => parseInt(c, 16));
    const theirs = RAMPS[ROLE.NINJA].map(c => parseInt(c, 16));
    const { figures } = painted.cels;
    const lead = cel(figures.lead.poses[1]);
    // A frame with no light over the figure: his recoloured pixels are the ramp's same steps.
    const n = [...Array(MINUTE).keys()].find(
      i =>
        poseAt(
          acts.find(x => x.who == 'lead')!,
          i,
          4,
        ) == 1,
    )!;
    const [p, q] = [a(n), b(n)];
    const at = (d: Uint8ClampedArray, i: number) =>
      (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
    let swapped = 0;
    for (let y = lead.y; y < lead.y + lead.h; y++) {
      for (let x = lead.x; x < lead.x + lead.w; x++) {
        const i = y * painted.w + x;
        const s = ours.indexOf(at(p, i));
        if (s >= 0) {
          swapped++;
          expect(at(q, i)).toBe(theirs[s]);
        } else {
          expect(at(q, i)).toBe(at(p, i));
        }
      }
    }
    expect(swapped).toBeGreaterThan(500);
    // Every colour of the flags' folds is one the recolouring swaps, but for their outlines.
    const inks = (who: string, ramp: readonly string[]) => {
      const pixels = figures[who].poses.flatMap(c => [...c[4]].filter(ch => ch != ' '));
      const own = pixels.filter(ch => {
        const at = STORY_KEYS.indexOf(ch) * 6;
        return ramp.includes(painted.palette.slice(at, at + 6));
      });
      return own.length / pixels.length;
    };
    expect(inks('banner', PAINTED_OURS)).toBeGreaterThan(0.8);
    expect(inks('colours', PAINTED_THEIRS)).toBeGreaterThan(0.8);
  });

  it.each([...BATTLES, 'briefing-raid'] as const)(
    'have cels for every one named, inside the picture: %s',
    async scene => {
      const { cels, w, still } = await load(ROLE.MARINE, undefined, scene);
      const h = still.length / 4 / w;
      for (const act of ACTING[scene]) {
        const f = cels.figures[act.who];
        // The assault's watch (2026-12-24) plays its poses: as many cels as it names, no more.
        const still = act.play ? Math.max(...act.play.poses) + 1 : 1;
        expect(f.poses).toHaveLength(FLAGS.includes(act.who) ? 6 : act.run ? 4 : still);
        expect(f.shots).toHaveLength(act.fire ? f.poses.length : 0);
        for (const [x, y, cw, ch, pixels] of [...f.poses, f.tracer, ...f.shots]) {
          expect(pixels).toHaveLength(cw * ch);
          expect(x + cw).toBeLessThanOrEqual(w);
          expect(y + ch).toBeLessThanOrEqual(h);
        }
      }
    },
  );

  it.each(BATTLES)('run at about five poses a second, each at its own pace: %s', scene => {
    const runners = ACTING[scene].filter(a => a.run && !FLAGS.includes(a.who));
    const steps = runners.map(a =>
      Array.from({ length: MINUTE }, (_, n) => (poseAt(a, n + 1, 4) - poseAt(a, n, 4) + 4) % 4),
    );
    for (const s of steps) {
      expect(Math.max(...s)).toBe(1); // never a pose skipped, nor one back
      const rate = s.reduce((x, v) => x + v, 0) / 60;
      expect(rate).toBeGreaterThan(4.5);
      expect(rate).toBeLessThan(6);
    }
    for (const [i, a] of steps.entries()) {
      for (const b of steps.slice(i + 1)) {
        const both = a.filter((v, n) => v && b[n]).length;
        expect(both).toBeLessThan(a.filter(Boolean).length * 0.6);
      }
    }
  });

  it.each(BATTLES)('wave the two flags, never a pose skipped: %s', scene => {
    const [a, b] = FLAGS.map(who => {
      const act = ACTING[scene].find(x => x.who == who)!;
      return Array.from({ length: MINUTE + 1 }, (_, n) => poseAt(act, n, 6));
    });
    for (const f of [a, b]) {
      const steps = f.slice(1).map((p, n) => (p - f[n] + 6) % 6);
      expect(Math.max(...steps)).toBe(1);
      expect(steps.filter(Boolean).length / 60).toBeGreaterThan(4.5);
      expect(steps.filter(Boolean).length / 60).toBeLessThan(6.5);
    }
    // Their gap drifts through the whole wave.
    expect(new Set(a.map((p, n) => (p - b[n] + 6) % 6)).size).toBe(6);
  });

  it.each([...BATTLES, 'briefing-raid'] as const)(
    'fire single frames in uneven bursts, no two together: %s',
    scene => {
      const shooters = ACTING[scene].filter(a => a.fire);
      const logs = shooters.map(a => Array.from({ length: MINUTE }, (_, n) => firesAt(a, n)));
      for (const [i, log] of logs.entries()) {
        const at = log.flatMap((v, n) => (v ? [n] : []));
        expect(at.length).toBeGreaterThan(15);
        expect(at.length).toBeLessThan(MINUTE / 5);
        const gaps = at.slice(1).map((n, k) => n - at[k]);
        expect(Math.min(...gaps)).toBeGreaterThan(1); // dark between two shots
        expect(new Set(gaps).size).toBeGreaterThan(5);
        for (const other of logs.slice(i + 1)) {
          expect(at.filter(n => other[n]).length).toBeLessThan(at.length * 0.4);
        }
      }
    },
  );
});

/** A cel's rectangle. */
function cel([x, y, w, h]: Cel) {
  return { x, y, w, h };
}

describe('the watch behind the assault', () => {
  const WATCH = ['west', 'mid', 'east'];
  const act = (who: string) => acts.find(a => a.who == who)!;

  it('fires no shot, starts and ends on the picture’s own pose', () => {
    for (const who of WATCH) {
      const { fire, play } = act(who);
      expect(fire).toBeUndefined();
      expect(play!.frames).toHaveLength(play!.poses.length);
      expect([play!.poses[0], play!.poses.at(-1)]).toEqual([0, 0]);
      expect(new Set(play!.frames).size).toBe(play!.frames.length); // long holds, all uneven
    }
  });

  it('never moves two together for long', () => {
    const moves = WATCH.map(who =>
      Array.from(
        { length: MINUTE },
        (_, n) => poseAt(act(who), n + 1, 4) != poseAt(act(who), n, 4),
      ),
    );
    for (const [i, a] of moves.entries()) {
      expect(a.filter(Boolean).length).toBeGreaterThan(20);
      for (const b of moves.slice(i + 1)) {
        expect(a.filter((v, n) => v && b[n]).length).toBeLessThan(a.filter(Boolean).length * 0.2);
      }
    }
  });

  it('keeps its hips and its legs still', async () => {
    const { figures } = (await load()).cels;
    for (const who of WATCH) {
      for (const [, y, , h] of figures[who].poses) {
        expect(y + h).toBeLessThanOrEqual(who == 'east' ? 275 : 273);
      }
    }
  });
});

describe('the defenders behind the sandbags', () => {
  it('keep their legs and the sandbags still when they fire', async () => {
    const { cels } = await load(ROLE.MARINE, undefined, 'briefing-defence');
    for (const who of ['left', 'middle', 'right']) {
      const [, y, cw, , pixels] = cels.figures[who].shots[0];
      // The parapet starts at row 282: no shot flickers on it.
      const low = [...pixels].filter((ch, i) => ch != ' ' && y + Math.floor(i / cw) >= 282);
      expect(low.length).toBe(0);
    }
  });
});

describe('the watch on the frontier', () => {
  const NAME = 'briefing-frontier';
  const act = (who: string) => ACTING[NAME].find(a => a.who == who)!;

  it('fires no shot', () => {
    expect(ACTING[NAME].some(a => a.fire)).toBe(false);
  });

  it.each([
    ['scout', 'second'],
    ['west', 'east'],
  ])('never moves %s and %s together, and holds each pose', (a, b) => {
    const moves = [a, b].map(who => {
      const p = Array.from({ length: MINUTE }, (_, n) => poseAt(act(who), n, 4));
      return p.flatMap((v, n) => (n && v != p[n - 1] ? [n] : []));
    });
    for (const m of moves) {
      expect(m.length).toBeGreaterThan(20);
      expect(Math.min(...m.slice(1).map((n, i) => n - m[i]))).toBeGreaterThanOrEqual(4);
    }
    const gaps = moves[0].flatMap(n => moves[1].map(k => Math.abs(n - k)));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
  });

  it('keeps everybody’s legs still', async () => {
    const { figures } = (await load(ROLE.MARINE, undefined, NAME)).cels;
    for (const [who, hips] of [
      // The belts of the user's own picture, 1920 x 720 (2026-12-24).
      ['scout', 369],
      ['second', 402],
      ['west', 405],
      ['east', 411],
    ] as const) {
      for (const [, y, , h] of figures[who].poses) {
        expect(y + h).toBeLessThanOrEqual(Math.ceil(hips));
      }
    }
  });
});

describe('the xenos of the raid', () => {
  const NAME = 'briefing-raid';
  const swarm = ACTING[NAME].filter(a => a.run && a.who != 'banner');

  it('run at about six poses a second, never two in step', () => {
    // Every xeno of the user's own picture runs, the crawler too (2026-12-24; the drawn one had 13).
    expect(swarm).toHaveLength(15);
    const logs = swarm.map(a => Array.from({ length: MINUTE + 1 }, (_, n) => poseAt(a, n, 4)));
    for (const [i, a] of logs.entries()) {
      const steps = a.slice(1).map((p, n) => (p - a[n] + 4) % 4);
      expect(Math.max(...steps)).toBe(1);
      const rate = steps.reduce((x, v) => x + v, 0) / 60;
      expect(rate).toBeGreaterThan(5);
      expect(rate).toBeLessThan(7);
      for (const b of logs.slice(i + 1)) {
        expect(new Set(a.map((p, n) => (p - b[n] + 4) % 4)).size).toBeGreaterThan(1);
      }
    }
  });

  it('keep the near one’s tail inside the picture', async () => {
    const { cels } = await load(ROLE.MARINE, undefined, NAME);
    for (const [x, , w] of cels.figures.near.poses) {
      expect(w ? x : 1).toBeGreaterThan(0);
    }
  });

  it('leave no tracer hanging in the quiet picture', async () => {
    const { still, actors, w } = await load(ROLE.MARINE, undefined, NAME);
    // Where the still picture shows its four tracers: in the sky, over the hills and the plain.
    const TRACERS = [
      [643, 139, 690, 146],
      [574, 156, 634, 169],
      [494, 193, 545, 210],
      [616, 186, 684, 223],
    ];
    const bright = (d: Uint8ClampedArray) => {
      let n = 0;
      for (const [x0, y0, x1, y1] of TRACERS) {
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            n += d[(y * w + x) * 4] > 230 ? 1 : 0;
          }
        }
      }
      return n;
    };
    expect(bright(still)).toBeGreaterThan(50);
    expect(bright(actors.quiet)).toBe(0);
  });
});

describe('the crowd of the uprising', () => {
  const NAMES = ACTING['briefing-uprising'];
  const arms = NAMES.filter(a => a.play);

  it('starts on the picture’s own pose, each arm in reach of its next one', async () => {
    const { cels } = await load(ROLE.MARINE, undefined, 'briefing-uprising');
    expect(Object.keys(cels.figures).sort()).toEqual(NAMES.map(a => a.who).sort());
    for (const { who, play } of arms) {
      expect(play!.poses).toHaveLength(play!.frames.length);
      expect(play!.poses[0]).toBe(0);
      expect(play!.poses.at(-1)! * 2).toBeLessThan(3);
      expect(Math.max(...play!.poses)).toBeLessThan(cels.figures[who].poses.length);
    }
  });

  it('never shakes its arms in unison, and rests more than it moves', () => {
    const moves = arms.map(a =>
      Array.from({ length: 2 * MINUTE }, (_, n) => poseAt(a, n + 1, 3) != poseAt(a, n, 3)),
    );
    // Three lead: at most five of the fourteen change in one frame, and most frames move two or fewer.
    const busy = moves[0].map((_, n) => moves.filter(m => m[n]).length);
    expect(Math.max(...busy)).toBeLessThanOrEqual(5);
    expect(busy.filter(b => b <= 2).length / busy.length).toBeGreaterThan(0.7);
    for (const [i, a] of moves.entries()) {
      for (const b of moves.slice(i + 1)) {
        expect(a.filter((v, n) => v && b[n]).length).toBeLessThan(a.filter(Boolean).length * 0.5);
      }
    }
  });

  it('keeps the far rows still under the banner', async () => {
    const { cels } = await load(ROLE.MARINE, undefined, 'briefing-uprising');
    // A head or a fist, however high, stays under the far rows' heads (rows 234 to 250).
    const low = [
      'pump',
      'tall',
      'edge',
      'west',
      'middle',
      'east',
      'cap',
      'hood',
      'goggles',
      'mask',
    ];
    for (const who of low) {
      for (const [, y, w] of cels.figures[who].poses) {
        expect(w ? y : 999).toBeGreaterThan(245);
      }
    }
    // On the user's picture (2026-12-24) the torches stand up over them: each moves only its own few columns.
    for (const who of ['back', 'deep', 'near', 'under', 'right', 'sway', 'brand']) {
      for (const [, y, w] of cels.figures[who].poses) {
        expect(w ? y : 999).toBeGreaterThan(180);
        expect(w).toBeLessThan(32);
      }
    }
  });
});

describe('the Krigare chief on the throne', () => {
  const KRIGARE = 'victory-krigare';
  const scene = async () => {
    const art = await loadStory(KRIGARE);
    const [w] = art.size;
    const cels = await art.actors!();
    const still = decode(art.pick, STORY_KEYS);
    const colours = [art.pick[0], STORY_KEYS] as const;
    return { w, cels, still, actors: createActors(still, w, colours, cels, ACTING[KRIGARE]) };
  };
  const act = (who: string) => ACTING[KRIGARE].find(a => a.who == who)!;
  const poses = (who: string, count: number, frames = MINUTE) =>
    Array.from({ length: frames }, (_, n) => poseAt(act(who), n, count));

  it('starts on the picture as painted, and comes back to it at the top of each pump', async () => {
    const { still, actors, cels } = await scene();
    expect(cels.quiet[4]).toBe('');
    expect(actors.quiet).toEqual(still);
    for (const f of Object.values(cels.figures)) {
      expect(f.poses[0][4]).toBe('');
      expect(f.shots).toHaveLength(0);
    }
    const out = still.slice();
    actors.clear(out);
    actors.step(0, out);
    expect(out).toEqual(still);
  });

  it('pumps his claws a pose at a time, with uneven holds and a double pump', () => {
    const { poses: order, frames } = act('chief').play!;
    expect(frames).toHaveLength(order.length);
    const seen = poses('chief', 4);
    const steps = seen.slice(1).map((p, n) => Math.abs(p - seen[n]));
    expect(Math.max(...steps)).toBe(1);
    expect(new Set(seen).size).toBe(4);
    const tops = frames.filter((_, k) => order[k] == 0);
    expect(new Set(tops).size).toBe(tops.length);
    expect(Math.max(...tops)).toBeLessThanOrEqual(2.5 * MOTION_FPS);
    expect(Math.min(...tops)).toBeLessThan(MOTION_FPS / 2); // the double pump
  });

  it('keeps every belt, and all below it, where it is', async () => {
    const { cels } = await scene();
    for (const [who, floor] of [
      ['chief', 181],
      ['left', 207],
      ['right', 197],
      ['king', 289],
    ] as const) {
      for (const [, y, , h] of cels.figures[who].poses.slice(1)) {
        expect(h).toBeGreaterThan(0);
        expect(y + h).toBeLessThanOrEqual(floor);
      }
    }
  });

  it('has the two guards breathe about every three seconds, out of step', () => {
    const [a, b] = ['left', 'right'].map(who => poses(who, 2));
    for (const g of [a, b]) {
      const breaths = g.slice(1).filter((p, n) => p > g[n]).length;
      expect(60 / breaths).toBeGreaterThan(2.5);
      expect(60 / breaths).toBeLessThan(3.7);
    }
    const apart = a.filter((p, n) => p != b[n]).length / MINUTE;
    expect(apart).toBeGreaterThan(0.25);
    expect(apart).toBeLessThan(0.75);
  });
});

describe('the Terran triumph', () => {
  const NAME = 'victory-terran';

  it('waves the banner and breathes the Dictator and the marine who aims, never in step', () => {
    expect(ACTING[NAME].map(a => a.who)).toEqual(['banner', 'king', 'aim']);
    const [king, aim] = ACTING[NAME]
      .slice(1)
      .map(a => Array.from({ length: MINUTE }, (_, n) => poseAt(a, n, 2)));
    for (const seen of [king, aim]) {
      const breaths = seen.slice(1).filter((p, n) => p > seen[n]).length;
      expect(60 / breaths).toBeGreaterThan(2);
      expect(60 / breaths).toBeLessThan(6);
    }
    const apart = king.filter((p, n) => p != aim[n]).length / MINUTE;
    expect(apart).toBeGreaterThan(0.25);
    expect(apart).toBeLessThan(0.75);
  });

  it('keeps the pole, the belt and the waist still', async () => {
    const { figures } = (await load(ROLE.MARINE, undefined, NAME)).cels;
    expect(figures.banner.poses).toHaveLength(6);
    for (const [x, y, w, h] of figures.banner.poses.slice(1)) {
      expect(w).toBeGreaterThan(40);
      expect(x + w).toBeLessThanOrEqual(684);
      expect(y + h).toBeLessThan(160);
    }
    for (const [who, floor] of [
      ['king', 240],
      ['aim', 204],
    ] as const) {
      const [, y, , h] = figures[who].poses[1];
      expect(h).toBeGreaterThan(0);
      expect(y + h).toBeLessThanOrEqual(floor);
    }
  });
});

describe('the Hyoko triumph', () => {
  const NAME = 'victory-hyoko';

  it('breathes the master and the Dictator, never in step', () => {
    expect(ACTING[NAME].map(a => a.who)).toEqual(['master', 'king']);
    const [master, king] = ACTING[NAME].map(a =>
      Array.from({ length: MINUTE }, (_, n) => poseAt(a, n, 2)),
    );
    for (const seen of [master, king]) {
      const breaths = seen.slice(1).filter((p, n) => p > seen[n]).length;
      expect(60 / breaths).toBeGreaterThan(2);
      expect(60 / breaths).toBeLessThan(6);
    }
    const apart = master.filter((p, n) => p != king[n]).length / MINUTE;
    expect(apart).toBeGreaterThan(0.25);
    expect(apart).toBeLessThan(0.75);
  });

  it('keeps the breaths above the belt and the waist', async () => {
    const { figures } = (await load(ROLE.MARINE, undefined, NAME)).cels;
    for (const [who, floor] of [
      ['master', 194],
      ['king', 240],
    ] as const) {
      const [, y, , h] = figures[who].poses[1];
      expect(h).toBeGreaterThan(0);
      expect(y + h).toBeLessThanOrEqual(floor);
    }
  });
});
