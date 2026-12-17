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
import { BARE, PORTRAIT, backing, createRenderer, decor, warmSteps } from '../render';
import { stepwise } from '../render/tasks';
import { comicOn, look as render, nextLook, onLook, pixelOn } from '../options/pixel';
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

/** No lens effect on the frame that sizes the targets. */
const BLANK = { fov: 0, roll: 0, lines: 0 } as unknown as Parameters<Renderer['frame']>[5];

const CSS =
  `:host{display:block;width:100%;height:100%;container-type:size}` +
  `.lb{position:relative;width:100%;height:100%;box-sizing:border-box;overflow:hidden;display:grid;grid-template:"logo head" auto "side main" 1fr "go go" auto/minmax(0,27fr) minmax(0,73fr);gap:10px clamp(18px,3vw,40px);` +
  `padding:clamp(14px,3vh,30px) clamp(16px,3.5vw,48px);background:radial-gradient(ellipse at 68% 38%,#1d2a37,#070b10 72%);color:#e9eef3;font:500 14px/1.35 system-ui,sans-serif;user-select:none}` +
  `button{margin:0;padding:0;font:inherit;color:inherit;cursor:pointer;border:1px solid #0000;border-radius:10px;background:none}button:focus-visible{outline:2px solid #ffb347;outline-offset:2px}` +
  `h6{grid-area:logo;margin:0;font:900 clamp(26px,4.4vh,38px)/1 system-ui,sans-serif;letter-spacing:.04em;transform:skewX(-8deg);justify-self:start;` +
  `background:linear-gradient(#fe6,#f92 45%,#d21);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #500) drop-shadow(0 0 14px #f604)}` +
  // The screen's own title (the user, 2026-11-30), with room under it (2026-12-12).
  `h2{grid-area:head;margin:0 0 clamp(10px,2.6vh,28px);text-align:center;font:900 clamp(26px,6vh,58px)/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;text-shadow:0 4px 30px #f7782a55}` +
  `h4{margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#8d9aa7}` +
  `.side{grid-area:side;min-height:0;display:flex;flex-direction:column;gap:clamp(8px,1.6vh,14px)}` +
  `.tl{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:clamp(5px,1vh,8px)}` +
  `.tl button{flex:1 1 0;min-height:0;max-height:150px;display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr 1fr;column-gap:clamp(10px,1.3cqw,18px);align-items:center;padding:8px 10px 8px 8px;text-align:left;` +
  `border-color:#26323e;background:#0f161e;transition:border-color .15s,background .15s}` +
  `.tl button:hover{border-color:#3a4a5a;background:#141e28}.tl [aria-checked=true],.tl [aria-checked=true]:hover{border-color:#f7782a;box-shadow:0 0 0 1px #f7782a;background:linear-gradient(90deg,#f7782a2a,#0f161e 70%)}` +
  `.tl canvas{grid-row:span 2;height:100%;max-height:min(132px,9cqw);aspect-ratio:1;border-radius:10px;image-rendering:pixelated;background:radial-gradient(#26323e,#0d141c)}` +
  `.tl b{align-self:end;font-size:clamp(15px,min(3.4vh,2cqw),28px);font-weight:800;color:#fff}.tl small{align-self:start;font-size:clamp(12px,min(2vh,1.25cqw),16px);color:#8d9aa7}` +
  `.look{display:grid;gap:clamp(8px,1.5vh,14px);padding:clamp(10px,1.8vh,18px) 14px;border:1px solid #26323e;border-radius:12px;background:#0b1117}.look[hidden],.look [hidden]{display:none}` +
  `.look>div{display:grid;grid-template-columns:46px 1fr;gap:12px;align-items:center}.look h4{margin:0}.look [role=radiogroup]{display:flex;flex-wrap:wrap;gap:5px}` +
  `.look [role=radio]{padding:clamp(4px,.7vh,7px) clamp(9px,.9vw,14px);border-color:#26323e;background:#121a23;font-size:clamp(12px,1.6vh,15px);font-weight:700}.look [role=radio]:hover{border-color:#3a4a5a}` +
  `.look [aria-checked=true],.look [aria-checked=true]:hover{border-color:#f7782a;box-shadow:0 0 0 1px #f7782a;color:#fff}` +
  `.sw [role=radio]{width:clamp(22px,3.2vh,30px);height:clamp(22px,3.2vh,30px);padding:0;border-radius:50%;border:2px solid #0b1016}.sw [aria-checked=true]{box-shadow:0 0 0 2px #f7782a}` +
  // The picture takes a third of the screen, the panel beside it the rest.
  `main{grid-area:main;min-height:0;display:grid;grid-template:"pic info" minmax(0,1fr)/33.4cqw minmax(0,1fr);gap:clamp(6px,1.4vh,14px) clamp(18px,2.4vw,36px)}` +
  `figure{grid-area:pic;position:relative;margin:0;min-height:0;border:1px solid #26323e;border-radius:16px;overflow:hidden;background:radial-gradient(#26323e,#0d141c)}` +
  `figure canvas{display:block;width:100%;height:100%}` +
  `figure span{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#8d9aa7}figure span[hidden]{display:none}` +
  `.in{grid-area:info;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:clamp(14px,2.6vh,26px)}` +
  `.tr{display:grid;gap:clamp(14px,2.6vh,26px)}` +
  `ul{margin:0;padding:0;list-style:none;display:grid;gap:clamp(3px,.9vh,9px)}li{position:relative;padding-left:22px;font-size:clamp(13px,2vh,18px)}` +
  `li::before{position:absolute;left:0;font-weight:900}.p li::before{content:"+";color:#5ad17a}.c li::before{content:"−";color:#ff5a4f}` +
  `.go{grid-area:go;justify-self:center;min-width:min(320px,80vw);padding:clamp(12px,2vh,18px) 48px;border:0;background:linear-gradient(#ff9a4a,#e8590c);box-shadow:0 10px 30px -8px #e8590ccc;` +
  `font:900 clamp(18px,3vh,24px)/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fff}.go:hover{filter:brightness(1.1)}` +
  // In a match (`now`): no second renderer beside the game's (the user, 2026-11-25), which draws
  // the big picture alone (paint()): the tiles are words without a head shot, and the way back is
  // left of Apply.
  // The logo's place stays, empty: the page may show something of its own there (the demo's bar).
  `.ag h6{visibility:hidden}.ag .tl canvas{display:none}.ag .tl button{grid-template:1fr/auto 1fr;padding-left:20px;max-height:92px}.ag .tl b,.ag .tl small{align-self:center}` +
  `.bk{grid-area:go;justify-self:start;align-self:center;padding:10px 14px;font-size:15px;font-weight:700;color:#8d9aa7}.bk:hover{color:#fff}` +
  // Too narrow for three columns: the panel under the picture.
  `@container (max-width:900px){.lb{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}main{grid-template:"pic" minmax(0,1fr) "info" minmax(0,1fr)/minmax(0,1fr)}}` +
  // The renderer's own canvas: the size of the picture, under it, never seen (portrait() copies from it).
  `.gl{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none}`;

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
  /** The look the classes were last dressed in. */
  let worn = '';
  let shown = false;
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
    const key = JSON.stringify(c);
    if (key != worn) {
      worn = key;
      // Each class's player dressed as the room would: the Hunter's model needs it.
      rd.wear(
        new Map(roles.map(r => [idOf(r), buildOf({ ...c, role: r }, def)])),
        new Map(roles.map(r => [idOf(r), lookOf(r)])),
      );
    }
    if (now >= next || !shown) {
      next = Math.max(next, now - 1000 / HZ) + 1000 / HZ;
      const drew = rd.portrait(picture, me(c.role!), buildOf(c, def), color, lookOf(c.role!), {
        ...MENU_SHOT,
        ...MENU_ARMS[c.role!],
      });
      if (drew && !shown) {
        shown = true;
        loader.hidden = true;
      }
    }
  };
  // In a match the screen has no renderer: the game's stays the only one (paint()). Its builds
  // (warmSteps()) run a task at a time first, so the page answers and its loader turns meanwhile.
  const timer =
    again ||
    setTimeout(
      () =>
        // The classes' models and the weapons' code first (classes/kit.ts, weapons/kit.ts): the
        // portraits draw them.
        withClasses(() =>
          withWeapons(() =>
            stepwise(
              warmSteps(undefined, roles.includes(ROLE.HUNTER)),
              () => {
                fit();
                // The studio is drawn as the city: with Highline's look, which comes in its chunk.
                const made = (d: Decor) => {
                  if (gone) {
                    return;
                  }
                  try {
                    const r = createRenderer(gl, studio, d);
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
                        void r.pixel(pixelOn(), comicOn()).then(() => (next = 0));
                      }
                    };
                    void (pixelOn() ? r.pixel(true, comicOn()) : Promise.resolve()).then(
                      take,
                      take,
                    );
                  } catch {
                    loader.textContent = 'WebGL2 is not available';
                  }
                };
                const came = decor(studio.def);
                if (came instanceof Promise) {
                  void came.then(made, () => made(BARE));
                } else {
                  made(came);
                }
              },
              () => !gone,
            ),
          ),
        ),
      50,
    );
  if (!again) {
    raf = requestAnimationFrame(tick);
  }

  // The render switched (P below, or the Options tab): the picture drawn again in it at once. A
  // match's renderer switches itself (play/match.ts); the screen's own is switched here.
  const unpixel = onLook(() => {
    next = 0;
    void rd?.pixel(pixelOn(), comicOn()).then(() => (next = 0));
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
