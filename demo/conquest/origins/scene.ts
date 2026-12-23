// The pick's picture: the canvas behind the choices, and the animation that shows the home world.
import { FACTION_COLOURS, FACTIONS } from '../../../src/client/conquest/data';
import { reducedMotion } from '../cinema/picture';
import { createDrape, createSky } from './backdrop';
import type { Sky } from './backdrop';
import { END, GLOBE_FPS, PLACE, REWIND, ROWS, TURN, WORLDS } from './data';
import { emblemOf } from './emblem';
import { bakeWorld, createGlobe } from './globe';
import type { Globe } from './globe';
import { rgbOf } from './noise';
import { REST } from './sound/data';
import { createOriginsSound } from './sound/play';
import type { OriginsSound } from './sound/play';
import { columnX, shotAt } from './timeline';
import type { Pose } from './timeline';

export interface OriginsScene {
  readonly canvas: HTMLCanvasElement;
  /** The emblem under the pointer or the focus, -1 for none: it lights up. */
  hover(i: number): void;
  /** Plays the animation to emblem i's home world; `done` runs once it is there. */
  show(i: number, done: () => void): void;
  /** Plays it back to the choice. */
  back(done: () => void): void;
  /** Jumps to the end of what plays. */
  skip(): void;
  /** The pause menu opens (true) and closes (false): the sound waits with the picture. */
  hold(on: boolean): void;
  /** Runs at each frame with the name's strength, 0 to 1. */
  onName?: (k: number) => void;
  destroy(): void;
}

export const createOrigins = (
  frame: HTMLElement,
  held: () => boolean,
  sound: OriginsSound = createOriginsSound(),
): OriginsScene => {
  const canvas = document.createElement('canvas');
  canvas.className = 'origins';
  canvas.setAttribute('aria-hidden', 'true');
  frame.append(canvas);
  const g = canvas.getContext('2d');
  const still = reducedMotion();
  let w = 0;
  let h = 0;
  let sky: Sky | undefined;
  let drapes: HTMLCanvasElement[] = [];
  let globe: Globe | undefined;
  let picked = -1;
  let over = -1;
  /** The emblem already ticked, and the seconds the pointer has rested on this one. */
  let ticked = -1;
  let rest = 0;
  const warm = [0, 0, 0];
  /** Seconds into the animation, and which way it runs. */
  let at = 0;
  let way = 0;
  let done: (() => void) | undefined;
  let clock = 0;
  let drew = -1;
  let raf = 0;
  let last = performance.now();

  const worldOf = (i: number) => WORLDS[FACTIONS[i]];

  const size = () => {
    const { clientWidth: cw, clientHeight: ch } = frame;
    if (!cw || !ch) {
      return;
    }
    h = ROWS;
    w = Math.round((ROWS * cw) / ch);
    canvas.width = w;
    canvas.height = h;
    sky = createSky(w, h);
    drapes = FACTIONS.map((r, i) => createDrape(w * 0.44, h, FACTION_COLOURS[r].main, 60 + i * 13));
    globe = undefined;
  };

  /** An emblem's side in canvas pixels: narrower when the frame is too narrow for three. */
  const side = (p: Pose) => Math.min(p.size * h, w * (p.size / PLACE.row.size) * 0.29);

  const emblem = (i: number, p: Pose) => {
    if (!g || p.alpha <= 0) {
      return;
    }
    // A slow, uneven float: two beats that never fall together, each emblem on its own.
    const bob = still
      ? 0
      : Math.sin(clock * 0.9 + i * 2.1) * 1.6 + Math.sin(clock * 1.57 + i) * 0.8;
    const sway = still ? 0 : Math.sin(clock * 0.63 + i * 1.7) * 0.012;
    const s = side(p) * (1 + 0.06 * warm[i]);
    g.save();
    g.globalAlpha = p.alpha;
    g.translate(p.x * w, p.y * h + bob);
    g.rotate(p.spin + sway);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(emblemOf(FACTIONS[i]), -s / 2, -s / 2, s, s);
    g.restore();
  };

  /** The world, its air, its moons and its belt, centred at x, y. */
  const world = (x: number, y: number, r: number) => {
    if (!g) {
      return;
    }
    const { look } = worldOf(picked);
    globe ??= createGlobe(look, r);
    const turn = still ? 0.2 : clock / TURN;
    const tick = Math.floor(clock * GLOBE_FPS);
    if (tick != drew) {
      drew = tick;
      globe.draw(turn);
    }
    const [cr, cg, cb] = rgbOf(look.air);
    const halo = g.createRadialGradient(x - r * 0.1, y - r * 0.1, r * 0.92, x, y, r * 1.42);
    halo.addColorStop(0, `rgb(${cr} ${cg} ${cb} / 0.75)`);
    halo.addColorStop(0.25, `rgb(${cr} ${cg} ${cb} / 0.3)`);
    halo.addColorStop(1, `rgb(${cr} ${cg} ${cb} / 0)`);
    g.fillStyle = halo;
    g.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    const belt = (front: boolean) => {
      if (!look.belt) {
        return;
      }
      g.fillStyle = look.belt;
      for (let k = 0; k < 900; k++) {
        // Scattered rocks on a tilted ellipse, denser on its middle lane.
        const a = k * 2.399963 + turn * 9;
        const near = Math.sin(a) > 0;
        if (near != front) {
          continue;
        }
        const lane = 1.28 + 0.3 * (((k * 0.61803) % 1) * 0.6 + ((k * 0.7548) % 1) * 0.4);
        const ex = Math.cos(a) * lane * r;
        const ey = Math.sin(a) * lane * r * 0.2;
        const bx = ex * 0.94 + ey * 0.34;
        const by = ey * 0.94 - ex * 0.34;
        g.globalAlpha = (0.25 + 0.65 * ((k * 0.3247) % 1)) * (bx > r * 0.5 && !near ? 0.35 : 1);
        g.fillRect(Math.round(x + bx), Math.round(y + by), k % 13 ? 1 : 2, 1);
      }
      g.globalAlpha = 1;
    };
    belt(false);
    g.imageSmoothingEnabled = false;
    g.drawImage(
      globe.canvas,
      Math.round(x - globe.canvas.width / 2),
      Math.round(y - globe.canvas.height / 2),
    );
    belt(true);
    for (const m of look.moons) {
      const a = m.at + turn * 2.2;
      const mx = x + Math.cos(a) * m.far * r;
      const my = y + Math.sin(a) * m.far * r * 0.62;
      const mr = m.size * r;
      const shade = g.createRadialGradient(mx - mr * 0.4, my - mr * 0.4, 0, mx, my, mr);
      shade.addColorStop(0, '#eef1f6');
      shade.addColorStop(0.55, '#8f97a8');
      shade.addColorStop(1, '#1a1d28');
      g.fillStyle = shade;
      g.beginPath();
      g.arc(mx, my, mr, 0, 7);
      g.fill();
    }
  };

  /** The two lines from the emblem's ring to the globe's edges. */
  const tie = (k: number, x: number, y: number, r: number) => {
    if (!g || k <= 0) {
      return;
    }
    const kx = PLACE.knot.x * w;
    const ky = PLACE.knot.y * h;
    const kr = PLACE.knot.r * h;
    g.strokeStyle = FACTION_COLOURS[FACTIONS[picked]].light;
    g.lineWidth = 1;
    g.globalAlpha = 0.85 * k;
    g.beginPath();
    g.ellipse(kx, ky, kr, kr, 0, 0, 7);
    g.stroke();
    g.fillStyle = g.strokeStyle;
    g.fillRect(Math.round(kx) - 1, Math.round(ky) - 1, 2, 2);
    for (const v of [-1, 1]) {
      // It opens from an upright stroke by the ring to the line to the globe's edge.
      const ex = x + Math.cos(0.78 * v) * r * 1.02;
      const ey = y + Math.sin(0.78 * v) * r * 1.02;
      const sx = kx - kr * 0.8;
      const sy = ky + kr * 0.6 * v;
      const tx = sx + (ex - sx) * k;
      const ty = sy + (ky + h * 0.2 * v - sy) * (1 - k) + (ey - sy) * k;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(tx, ty);
      g.stroke();
    }
    g.globalAlpha = 1;
  };

  const draw = () => {
    if (!g || !sky) {
      return;
    }
    const shot = shotAt(at, picked);
    sky.draw(g, shot.climb, still ? 0 : clock);
    if (shot.drapes > 0) {
      g.imageSmoothingEnabled = false;
      g.globalCompositeOperation = 'lighter';
      drapes.forEach((d, i) => {
        g.globalAlpha = shot.drapes * (0.72 + 0.28 * warm[i]);
        g.drawImage(d, Math.round(columnX(i) * w - d.width / 2), 0);
      });
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    if (picked >= 0 && shot.climb > 0) {
      const r = Math.min(PLACE.globe.r * h, w * 0.2);
      const x = PLACE.globe.x * w;
      const top = -r * 1.7;
      const y = top + (PLACE.globe.y * h - top) * shot.climb;
      world(x, y, r);
      tie(shot.tie, x, y, r);
    }
    shot.emblems.forEach((p, i) => i != picked && emblem(i, p));
    if (picked >= 0) {
      emblem(picked, shot.emblems[picked]);
    }
    scene.onName?.(picked < 0 ? 0 : shot.name);
  };

  const settle = () => {
    at = way > 0 ? END : 0;
    if (way < 0) {
      // The focus comes back to the emblem just left: nothing new to tick for.
      ticked = picked;
      picked = -1;
    }
    way = 0;
    const f = done;
    done = undefined;
    f?.();
  };

  /** Ticks once for an emblem the pointer rests on, never for one it sweeps past. */
  const touch = (dt: number) => {
    if (over < 0 || over != ticked) {
      rest = over < 0 || way || picked >= 0 ? 0 : rest + dt;
      ticked = -1;
    }
    if (rest >= REST) {
      rest = 0;
      ticked = over;
      sound.tick();
    }
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (held()) {
      return;
    }
    clock += dt;
    for (let i = 0; i < 3; i++) {
      warm[i] += ((i == over && picked < 0 ? 1 : 0) - warm[i]) * Math.min(1, dt * 9);
    }
    if (way) {
      at += dt * (way > 0 ? 1 : -REWIND);
      if (at >= END || at <= 0) {
        sound.arrive();
        settle();
      } else {
        sound.follow(way > 0 ? at : (END - at) / REWIND);
      }
    }
    if (!still) {
      touch(dt);
    }
    draw();
  };

  const scene: OriginsScene = {
    canvas,
    hover(i) {
      if (i != over) {
        rest = 0;
      }
      over = i;
    },
    show(i, then) {
      if (i != picked) {
        globe = undefined;
        drew = -1;
      }
      picked = i;
      at = 0;
      way = 1;
      done = then;
      if (still) {
        settle();
      } else {
        sound.start('up');
      }
    },
    back(then) {
      way = -1;
      done = then;
      if (still) {
        settle();
      } else {
        sound.start('down');
      }
    },
    skip() {
      if (way) {
        sound.stop();
        settle();
      }
    },
    hold: sound.hold,
    destroy() {
      cancelAnimationFrame(raf);
      watch.disconnect();
      clearTimeout(baking);
      sound.destroy();
      canvas.remove();
    },
  };

  const watch = new ResizeObserver(size);
  watch.observe(frame);
  size();
  // The worlds' maps, one at a time while the choice stands still: none is built mid-animation
  // unless the pick comes at once.
  let next = 0;
  const bakeNext = () => {
    bakeWorld(worldOf(next).look);
    if (++next < FACTIONS.length) {
      baking = setTimeout(bakeNext, 60);
    } else if (!still) {
      sound.warm();
    }
  };
  let baking = setTimeout(bakeNext, 120);
  raf = requestAnimationFrame(tick);
  return scene;
};
