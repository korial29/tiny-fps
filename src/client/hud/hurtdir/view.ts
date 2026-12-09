import { ARCS, COLOR, FADE, RADIUS, SPAN, STROKE, VIEW } from './data';
import { bearing, createArcs } from './logic';

const NS = 'http://www.w3.org/2000/svg';

/** The path of an arc SPAN degrees wide centred on the top of the overlay. */
const path = (() => {
  const h = (SPAN / 2) * (Math.PI / 180);
  const [x, y] = [RADIUS * Math.sin(h), -RADIUS * Math.cos(h)];
  return `M${-x.toFixed(2)} ${y.toFixed(2)}A${RADIUS} ${RADIUS} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
})();

/**
 * The damage arcs: one SVG overlay centred on the crosshair, a path per arc turned to where the
 * attacker stands, fading with its age. Styles are written only when they change.
 */
export const createHurtDir = (screen: HTMLElement) => {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('viewBox', `${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`);
  const paths = Array.from({ length: ARCS }, () => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', path);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', COLOR);
    p.setAttribute('stroke-width', `${STROKE}`);
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('opacity', '0');
    svg.append(p);
    return p;
  });
  const box = document.createElement('div');
  box.className = 'hd';
  box.append(svg);
  screen.append(box);
  const state = createArcs();
  const shown = paths.map(() => '');
  /** The own eye and look of the last frame: a hit is placed from them. */
  let [ex, ez, eyaw] = [0, 0, 0];
  return {
    /** An attacker at (`sx`, `sz`) hit the player, seen from where the last frame put him. */
    hit: (sx: number, sz: number) => state.hit(sx, sz, ex, ez, eyaw),
    clear: state.clear,
    /** Ages the arcs and turns them to the player's place and look; `alive` false drops them. */
    frame(dt: number, x: number, z: number, yaw: number, alive: boolean) {
      [ex, ez, eyaw] = [x, z, yaw];
      if (!alive) {
        state.clear();
      }
      state.tick(dt);
      state.arcs.forEach((a, i) => {
        const k = 1 - a.age / FADE;
        // A fast start and a soft tail.
        const opacity = k > 0.01 ? (0.5 * k * k + 0.5 * k).toFixed(2) : '0';
        const turn = opacity == '0' ? '' : `rotate(${bearing(x, z, yaw, a.x, a.z).toFixed(1)})`;
        if (shown[i] != opacity + turn) {
          shown[i] = opacity + turn;
          paths[i].setAttribute('opacity', opacity);
          if (turn) {
            paths[i].setAttribute('transform', turn);
          }
        }
      });
    },
  };
};
