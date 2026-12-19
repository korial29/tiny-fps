// The character screen before a match (the user, 2026-11-24): the whole page, the classes as tiles
// on the left, a live picture on a third of the width, and beside it a panel
// with the body, skin and haircut first, then the strengths and weaknesses (the user, 2026-12-12),
// Start in the middle at the bottom. Nothing of the match loads and the room
// is not joined before Start: the picture has a renderer of its own over an empty studio, one
// brush under the map's sky, which goes when Start is pressed.
import { PARRY } from '../../shared/constants/blade';
import { RIFLE_CLIP } from '../../shared/constants/guns';
import { XENO_HP } from '../../shared/constants/health';
import { offered, teamColor } from '../survival/look';
import { ROLE, buildOf } from '../../shared/kit';
import { HUNTER_GEAR } from '../soldier/data/hunter';
import { STILL, spawn } from '../../shared/physics';
import type { Choice, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { TONES } from '../face/features';
import { CAST, HAIR_NAMES, swatch } from './text';
import { loadProfile } from '../profile/store';
import { rankOf } from '../../shared/rank/ladder';
import {
  BARE,
  PORTRAIT,
  backing,
  createRenderer,
  decor,
  loadPixel,
  outfit,
  pictureSteps,
  warmSteps,
} from '../render';
import { createQueue } from '../render/tasks';
import { CSS } from './lobby-css';
import { look as render, nextLook, onLook, pixelOn } from '../options/pixel';
import { aa, onAa } from '../options/aa';
import { withClasses } from '../classes/kit';
import { withWeapons } from '../weapons/kit';
import type { Decor, Renderer, Shot } from '../render';

/** A whole choice: the body, the skin, the haircut and the class. */
export type Cast = Choice & { body: number };

/** Each class in ROLE's order: its name, a few words for its tile, and plain lists of what it is good and bad at. */
export const TRAITS: { name: string; tag: string; pros: string[]; cons: string[] }[] = [
  {
    name: 'Marine',
    tag: 'Full firepower',
    pros: ['Full ammo and magazines', 'Full rate of fire and damage with every gun'],
    cons: ['Standard moves: one dash', 'Normal speed and jumps', 'City maps only'],
  },
  {
    name: 'Ninja',
    tag: 'Speed and blade',
    pros: [
      '20 % faster, higher jumps',
      'Twice the wall-run time, 3 dashes',
      'A katana that cuts twice as fast',
      `The katana parries ${Math.round(PARRY * 100)} % of frontal shots`,
      'Shuriken, a yumi bow, a chain sickle that hooks',
      'Explosive bombs and smoke bombs',
    ],
    cons: ['None of the marine’s guns', 'No fists', 'Drawing the bow slows him'],
  },
  {
    name: 'Astronaut',
    tag: 'Moon trooper',
    pros: ['The marine’s full firepower', 'A suit made for low gravity'],
    cons: ['Standard moves: one dash', 'Moon only'],
  },
  {
    name: 'Xenomorph',
    tag: 'Wall-crawling beast',
    pros: [
      `${XENO_HP} health, slightly faster`,
      'Double jump height, runs up walls',
      '3 long dashes that pin foes',
      'A head bite heals it',
      'Claws, charged tail, acid blood',
      'Sees through walls',
    ],
    cons: ['Melee only', 'No armour', 'No vehicles'],
  },
  {
    name: 'Hunter',
    tag: 'Stalker with gadgets',
    pros: [
      'Twin wrist blades',
      'Scoped harpoon rifle: 4 HP a bolt',
      'Shoulder cannon that locks on',
      'A disc that comes back',
      'Thermal and alien vision (V)',
    ],
    cons: ['No fists', 'Starts with the blades alone', 'Harpoon reloads in 1.3 s'],
  },
];

/** Where the last choice is kept, so the next visit starts with it. */
const SAVED = 'tiny-fps-cast';
/** The side of a tile's pixel art (cast-art.ts), in its own pixels. */
const ART_SIZE = 64;
/**
 * The id each class's pictures are drawn with (its face is this id's): one per class, as the
 * renderer keeps a player's skin by his id, and a tile of another class would take the big
 * picture's.
 */
const idOf = (role: number) => 10 + role;
/** Pictures a second at most: the runner breathes, nothing more. */
const HZ = 30;
/** The whole runner, feet to head, in a picture about as wide as high (the Hunter has his own in portrait()). */
export const MENU_SHOT: Shot = { ...PORTRAIT, eye: 0.95, away: 3.9, turn: -0.35, fov: 30 };
/**
 * The weapon each class holds in its big picture (the user, 2026-11-24): the marine's assault
 * rifle, the ninja's katana, the Hunter's wrist blades; the others empty-handed.
 */
export const MENU_ARMS: Partial<Record<number, Partial<Shot>>> = {
  // The rifle low, at the ready, rather than aimed at the camera.
  [ROLE.MARINE]: {
    hold: { rifle: RIFLE_CLIP, clip: RIFLE_CLIP, rifled: true, pitch: -0.2 },
    spin: 0.35,
  },
  [ROLE.NINJA]: { hold: { blade: true, wield: true } },
  // His disc put away (the user, 2026-11-24): as while it flies (`clip`), none hangs at his belt.
  [ROLE.HUNTER]: { hold: { blade: true, wield: true, clip: 1 }, spin: 0.45 },
};

/**
 * The level a class's big picture draws him at (render/fill.ts): close (3) within CLOSE's 4 m, as
 * MENU_SHOT's 3.9 m; the Hunter's own shot stands back 4.6 m (render/portrait.ts), near (1).
 */
const lodOf = (role: number) => (role === ROLE.HUNTER ? 1 : 3);

/** No lens effect on the frame that sizes the targets. */
const BLANK = { fov: 0, roll: 0, lines: 0 } as unknown as Parameters<Renderer['frame']>[5];

const load = (): Partial<Cast> => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? '{}') as Partial<Cast>;
  } catch {
    return {};
  }
};

export interface Lobby {
  destroy(): void;
  /**
   * In a match: the game's frame at `now` (ms) offers its renderer. `draw` is asked for the picture
   * of the choice shown, HZ times a second at most, and says whether it drew it.
   */
  paint(now: number, draw: (into: HTMLCanvasElement, c: Cast, shot: Shot) => boolean): void;
}

/**
 * Shows the character screen in `container` for the map `def` (the classes it offers, its sky);
 * `start` hears the whole choice on Start, after the screen is gone. `now`: opened again in a
 * match from the pause menu (the user, 2026-11-25), over the game, on what the player wears: no
 * renderer of its own (the game's draws the big picture, paint()), no head shots on the tiles, Apply
 * for Start and a way back (Escape too) that changes nothing.
 */
export const createLobby = (
  container: HTMLElement,
  def: WorldDef,
  start: (c: Cast) => void,
  now?: Partial<Cast>,
  /** The class the screen opens on, over the saved one (TinyFpsOptions.role). */
  role?: number,
  /** Offers only `role`'s tile (TinyFpsOptions.lockRole), as the map plays it. */
  lock = false,
  /** Shows the profile's rank and what each rank gives (TinyFpsOptions.ranked): conquest's alone. */
  ranked = false,
): Lobby => {
  const roles = offered(def, lock ? role : undefined);
  const again = !!now;
  // A part the player never picked is undefined in a match (JSON drops it): the default stays.
  const was = JSON.parse(JSON.stringify(now ?? load())) as Partial<Cast>;
  let c: Cast = {
    body: 0,
    tone: 0,
    hair: 0,
    role: roles[0],
    ...was,
    ...(role === undefined ? {} : { role }),
  };
  c.body = +!!c.body;
  if (!roles.includes(c.role ?? -1)) {
    c.role = roles[0];
  }
  if ((c.hair ?? 0) >= HAIR_NAMES[c.body].length) {
    c.hair = 0;
  }
  const host = document.createElement('div');
  // In a match the host is a child of the game's screen, over its menu and its death screen.
  host.style.cssText = again
    ? 'position:absolute;inset:0;z-index:4;background:none;text-shadow:none'
    : 'width:100%;height:100%';
  const root = host.attachShadow({ mode: 'open' });
  const radio = (label: string, extra = '') => `<button role="radio" ${extra}>${label}</button>`;
  root.innerHTML =
    `<style>${CSS}</style><div class="lb${again ? ' ag' : ''}"><h6>TINY FPS</h6><h2>Select your character</h2>` +
    `<div class="side"><div role="radiogroup" aria-label="Class" class="tl">${roles
      .map(r =>
        radio(
          `<canvas width="${ART_SIZE}" height="${ART_SIZE}"></canvas><b>${TRAITS[r].name}</b><small>${TRAITS[r].tag}</small>`,
        ),
      )
      .join('')}</div></div>` +
    `<main><figure role="img"><canvas></canvas><span>Loading</span></figure><div class="in"><div class="rk"></div>` +
    `<div class="look"><div><h4>Body</h4><div role="radiogroup" aria-label="Body">${CAST.map(n => radio(n)).join('')}</div></div>` +
    `<div><h4>Skin</h4><div role="radiogroup" aria-label="Skin" class="sw">${TONES.map((t, i) =>
      radio('', `aria-label="Skin ${i + 1}" style="background:${swatch(t)}"`),
    ).join('')}</div></div>` +
    `<div><h4>Hair</h4><div role="radiogroup" aria-label="Hair"></div></div></div>` +
    `<div class="tr"><div><h4>Strengths</h4><ul class="p"></ul></div><div><h4>Weaknesses</h4><ul class="c"></ul></div></div></div></main>` +
    (again ? `<button class="bk">← Back</button>` : '') +
    `<button class="go">${again ? 'Apply' : 'Start'}</button><canvas class="gl"></canvas></div>`;
  container.append(host);
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const [tiles, bodies, skins, hairs] = [
    ...root.querySelectorAll<HTMLElement>('[role=radiogroup]'),
  ];
  const look = $<HTMLElement>('.look');
  let rank = $<HTMLElement>('.rk');
  /** The armour's paper doll over the picture (hud/inventory/): a ranked room's, not the xenomorph's. */
  let doll: HTMLElement | undefined;
  /** The profile's XP, read once: a ranked room's screen shows the rank he joins with. */
  const xp = ranked ? loadProfile().xp : 0;
  const [figure, loader] = [$<HTMLElement>('figure'), $<HTMLElement>('figure span')];
  const picture = $<HTMLCanvasElement>('figure canvas');
  const gl = $<HTMLCanvasElement>('.gl');
  const [pros, cons] = [$<HTMLElement>('.p'), $<HTMLElement>('.c')];
  const thumbs = [...tiles.querySelectorAll('canvas')];
  // The tiles' pictures: pixel art drawn by hand (the user, 2026-11-26), in a chunk of its own.
  void import('./cast-art').then(({ ART, ART_KEYS }) =>
    thumbs.forEach((t, i) => {
      const [palette, pixels] = ART[roles[i]];
      const g = t.getContext('2d');
      if (!g) {
        return;
      }
      const img = g.createImageData(ART_SIZE, ART_SIZE);
      for (let k = 0; k < pixels.length; k++) {
        const at = ART_KEYS.indexOf(pixels[k]) * 6;
        if (at >= 0) {
          const n = parseInt(palette.slice(at, at + 6), 16);
          img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
        }
      }
      g.putImageData(img, 0, 0);
    }),
  );
  const buttons = (g: HTMLElement) => [...g.children] as HTMLButtonElement[];

  /** Each group's pick lit and alone in the Tab order; the parts the class has no choice of hidden. */
  const lit = () => {
    const at = [roles.indexOf(c.role!), c.body, c.tone ?? -1, c.hair ?? -1];
    [tiles, bodies, skins, hairs].forEach((g, k) =>
      buttons(g).forEach((b, i) => {
        b.setAttribute('aria-checked', `${i == at[k]}`);
        b.tabIndex = i == Math.max(0, at[k]) ? 0 : -1;
      }),
    );
    const fixed = c.role == ROLE.XENO || c.role == ROLE.HUNTER;
    look.hidden = fixed;
    // The astronaut's helmet hides the face and hair (the user, 2026-11-29): no skin or haircut to pick.
    const helmet = c.role == ROLE.ASTRONAUT;
    skins.parentElement!.hidden = helmet;
    hairs.parentElement!.hidden = helmet || c.role == ROLE.NINJA;
    const t = TRAITS[c.role!];
    figure.setAttribute('aria-label', t.name);
    // The profile's rank, its XP and what the class gets at each rank (profile/panel.ts).
    // The panel comes in a chunk of its own (the user, 2026-12-16): the screen shows without it.
    // Only for a ranked room (conquest): elsewhere the racks give the weapons.
    const role = c.role!;
    if (ranked) {
      void import('../profile/panel').then(({ rankPanel }) => {
        if (!gone && c.role === role) {
          rank.replaceWith((rank = rankPanel(role, xp)));
        }
      });
      // The armour's slots round the picture (the user, 2026-12-19), in a chunk of their own too.
      void import('./inventory/slots').then(({ dollSlots }) => {
        if (!gone && c.role === role) {
          doll?.remove();
          doll = dollSlots(role, xp, MENU_SHOT);
          if (doll) {
            figure.after(doll);
          }
        }
      });
    }
    pros.innerHTML = t.pros.map(s => `<li>${s}</li>`).join('');
    cons.innerHTML = t.cons.map(s => `<li>${s}</li>`).join('');
  };
  const cuts = () =>
    hairs.replaceChildren(
      ...HAIR_NAMES[c.body].map(n => {
        const b = document.createElement('button');
        b.setAttribute('role', 'radio');
        b.textContent = n;
        return b;
      }),
    );
  const choose = (k: number, i: number) => {
    if (i < 0) {
      return;
    }
    if (k == 0) {
      c.role = roles[i];
    } else if (k == 1 && i != c.body) {
      c = { ...c, body: i, hair: 0 };
      cuts();
    } else if (k == 2) {
      c.tone = i;
    } else if (k == 3) {
      c.hair = i;
    }
    lit();
  };
  [tiles, bodies, skins, hairs].forEach((g, k) => {
    g.onclick = e => choose(k, buttons(g).indexOf((e.target as Element).closest('[role=radio]')!));
    g.onkeydown = e => {
      const d = +/^Arrow(Down|Right)/.test(e.code) - +/^Arrow(Up|Left)/.test(e.code);
      const all = buttons(g);
      const at = all.indexOf(e.target as HTMLButtonElement);
      if (d && at >= 0) {
        e.preventDefault();
        const to = (at + d + all.length) % all.length;
        choose(k, to);
        all[to].focus();
      }
    };
  });
  cuts();
  lit();

  // The pictures: a renderer over an empty studio under the map's sky, made once the screen is painted.
  const studio = build({
    ...{ name: def.name, sun: def.sun, sky: def.sky, fog: def.fog, gravity: def.gravity },
    ...{ helmets: def.helmets, armor: def.armor, teams: def.teams, floor: 0 },
    brushes: [def.brushes[0]],
  });
  const stand = (role: number): PlayerState => ({
    ...STILL,
    ...spawn(idOf(role), studio, 0, 0),
    id: idOf(role),
    // The Hunter's picture shows his whole arsenal, though he finds it on the racks.
    ...(role === ROLE.HUNTER && HUNTER_GEAR),
  });
  const men = roles.map(stand);
  const me = (role: number) => men[roles.indexOf(role)];
  let rd: Renderer | undefined;
  let raf = 0;
  let next = 0;
  let shown = false;
  /**
   * The renderer's builds, a task at a time (render/tasks.ts): a class's picture's first
   * (pictureSteps()), the rest of the warm-up (warmSteps()) once the first picture shows.
   */
  const warm = createQueue(() => !gone);
  /** The pictures whose builds are done, by `role build`; those queued, and those put first. */
  const [built, queued, urgent] = [new Set<string>(), new Set<string>(), new Set<string>()];
  /** The builds whose skins and cuts are queued (outfit()): the man's are in warmSteps(). */
  const dressed = new Set([0]);
  /**
   * Whether the picture of `role` in the current look can be drawn without a stall: its builds
   * are done. If not, they are queued: ahead of the rest when `now` (the class shown, even if
   * queued already), at the end otherwise (a tile the player may click next). `done` hears when
   * they are through. A step run twice finds its build made: it costs nothing.
   */
  const ready = (role: number, now: boolean, done?: () => void) => {
    const b = buildOf({ ...c, role }, def);
    const key = `${role} ${b}`;
    if (!built.has(key) && !(now ? urgent : queued).has(key)) {
      queued.add(key);
      if (now) {
        urgent.add(key);
      }
      const steps = pictureSteps(role, b, lodOf(role));
      const end = () => {
        built.add(key);
        next = 0;
        done?.();
      };
      if (now) {
        warm.first(steps, end);
      } else {
        warm.add([...steps, end]);
      }
    }
    if (shown && !dressed.has(b)) {
      dressed.add(b);
      warm.add(outfit(b));
    }
    return built.has(key);
  };
  /** After the first picture: the other classes' pictures, then the rest of the warm-up. */
  const rest = () => {
    roles.forEach(r => ready(r, false));
    warm.add(warmSteps(undefined, roles.includes(ROLE.HUNTER)));
  };
  /** The size changed: a frame of the view first, which sizes the renderer's own targets anew. */
  let resized = false;
  /** The picture's and the renderer's canvases the size the picture shows at. */
  const fit = () => {
    const [w, h] = [figure.clientWidth, figure.clientHeight];
    gl.style.width = `${w}px`;
    gl.style.height = `${h}px`;
    const [pw, ph] = backing(w, h, devicePixelRatio);
    if (picture.width != pw || picture.height != ph) {
      [picture.width, picture.height] = [pw, ph];
      [next, resized] = [0, true];
    }
  };
  const seen = new ResizeObserver(fit);
  seen.observe(figure);
  const color = teamColor(0);
  // A ranked room's player wears his rank's armour (the user, 2026-12-17), here as in the match.
  const grade = ranked ? { rank: rankOf(xp) } : {};
  const lookOf = (role: number): Choice => ({ ...c, role, ...grade });
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!rd || !picture.height) {
      return;
    }
    if (resized) {
      resized = false;
      rd.frame([men[0].x, men[0].y + 1.6, men[0].z + 3], 0, 0, [], new Map(), BLANK, []);
    }
    // A class or body not built yet: the last picture stays while its builds come first. Its
    // player is not dressed through wear() either: the picture's look is portrait()'s own, and
    // wear() built every class's skins (and the Hunter's models) in the frame.
    if (!ready(c.role!, true)) {
      loader.hidden = false;
      return;
    }
    if (now >= next || !shown) {
      next = Math.max(next, now - 1000 / HZ) + 1000 / HZ;
      const drew = rd.portrait(picture, me(c.role!), buildOf(c, def), color, lookOf(c.role!), {
        ...MENU_SHOT,
        ...MENU_ARMS[c.role!],
      });
      if (drew) {
        loader.hidden = true;
      }
      if (drew && !shown) {
        shown = true;
        rest();
      }
    }
  };
  // In a match the screen has no renderer: the game's stays the only one (paint()). Its builds
  // run a task at a time, so the page answers and its loader turns meanwhile: only those of the
  // class shown before the first picture (pictureSteps()), the studio's look and the pixel mode's
  // chunk coming meanwhile; the rest of the warm-up (warmSteps()) after it (rest()).
  const timer =
    again ||
    setTimeout(
      () =>
        // The classes' models and the weapons' code first (classes/kit.ts, weapons/kit.ts): the
        // portraits draw them.
        withClasses(() =>
          withWeapons(() => {
            if (gone) {
              return;
            }
            const made = (d: Decor) => {
              if (gone) {
                return;
              }
              fit();
              try {
                // Without warmSteps(): this screen runs them after its first picture.
                const r = createRenderer(gl, studio, d, false);
                // Its anti-aliasing as the match's (options/aa.ts).
                void r.aa(aa());
                // The picture in the pixel-art mode when it is on (options/pixel.ts), as in a
                // match. The renderer goes to tick() only once the mode's chunk is in, so the
                // loader stays up instead of a second of classic picture first (the user,
                // 2026-12-16).
                const asked = render();
                const take = () => {
                  if (gone) {
                    r.destroy();
                    return;
                  }
                  rd = r;
                  // The render switched while the chunk came (onLook() below had no renderer).
                  if (render() != asked) {
                    void r.pixel(pixelOn()).then(() => (next = 0));
                  }
                };
                void (pixelOn() ? r.pixel(true) : Promise.resolve()).then(take, take);
              } catch {
                loader.textContent = 'WebGL2 is not available';
              }
            };
            // The renderer is made once the studio's look, its surfaces and the class's builds
            // are all in.
            let look: Decor | undefined;
            let [steps, surfaced] = [false, false];
            const both = () => {
              if (look && steps && surfaced) {
                made(look);
              }
            };
            const got = (d: Decor) => {
              look = d;
              // Highline's surfaces a layer a task (City.surfacing()), as play/entry.ts makes
              // them: 250 ms in all, in the renderer's first task otherwise.
              warm.first(d.city ? [d.city.surfacing] : [], () => {
                surfaced = true;
                both();
              });
            };
            // The studio is drawn as the city: with Highline's look, which comes in its chunk.
            const came = decor(studio.def);
            if (came instanceof Promise) {
              void came.then(got, () => got(BARE));
            } else {
              got(came);
            }
            if (pixelOn()) {
              void loadPixel().catch(() => {});
            }
            ready(c.role!, true, () => {
              steps = true;
              both();
            });
          }),
        ),
      50,
    );
  if (!again) {
    raf = requestAnimationFrame(tick);
  }

  // The render switched (P below, or the Options tab): the picture drawn again in it at once. A
  // match's renderer switches itself (play/match.ts); the screen's own is switched here.
  const unaa = onAa(m => {
    next = 0;
    void rd?.aa(m).then(() => (next = 0));
  });
  const unpixel = onLook(() => {
    next = 0;
    void rd?.pixel(pixelOn()).then(() => (next = 0));
  });
  let gone = false;
  const destroy = () => {
    if (gone) {
      return;
    }
    gone = true;
    clearTimeout(+timer);
    cancelAnimationFrame(raf);
    seen.disconnect();
    document.removeEventListener('keydown', onKey);
    unpixel();
    unaa();
    rd?.destroy();
    host.remove();
  };
  const go = () => {
    try {
      localStorage.setItem(SAVED, JSON.stringify(c));
    } catch {
      // No storage (a private window): the next visit starts afresh.
    }
    destroy();
    start(c);
  };
  // Enter starts from anywhere but a button, which Enter presses.
  const onKey = (e: KeyboardEvent) => {
    if (e.code == 'Enter' && !(e.composedPath()[0] instanceof HTMLButtonElement)) {
      go();
    } else if (e.code == 'Escape' && again) {
      destroy();
    } else if (e.code == 'KeyP' && !e.repeat) {
      // P cycles the render, as in a match (play/input.ts), whose keys sleep under the screen.
      nextLook();
    }
  };
  document.addEventListener('keydown', onKey);
  if (again) {
    $<HTMLElement>('.bk').onclick = destroy;
  }
  $<HTMLElement>('.go').onclick = go;
  return {
    destroy,
    paint(at, draw) {
      if (!gone && picture.height && at >= next) {
        next = Math.max(next, at - 1000 / HZ) + 1000 / HZ;
        if (draw(picture, c, { ...MENU_SHOT, ...MENU_ARMS[c.role!] })) {
          loader.hidden = true;
        }
      }
    },
  };
};
