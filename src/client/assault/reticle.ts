// The mounted gun's reticle (the user, 2026-12-23): a thin ring, four ticks and a dot over the common
// crosshair, light yellow edged in black to read on the sand and on the sea, red while the gun is
// overheated, a little tighter zoomed. Hidden off a gun.

/** The box and the ring's radius, pixels; the scale's loss at full zoom. */
const [SIZE, RING, TIGHT] = [64, 15, 0.25];
const [READY, HOT] = ['#ffe873', '#ff3b30'];

export interface Reticle {
  /** The held gun's state and the zoom (0 to 1); undefined hides it. */
  show(g?: { hot: boolean }, zoom?: number): void;
}

export const createReticle = (screen: HTMLElement): Reticle => {
  const box = document.createElement('div');
  box.hidden = true;
  box.style.cssText = `position:absolute;left:50%;top:50%;width:${SIZE}px;height:${SIZE}px;margin:${-SIZE / 2}px;background:none;overflow:visible;pointer-events:none`;
  const tick = `M0 ${-RING - 3}V${-RING - 11}M0 ${RING + 3}V${RING + 11}M${-RING - 3} 0H${-RING - 11}M${RING + 3} 0H${RING + 11}`;
  const lines = `<circle r="${RING}"/><path d="${tick}"/>`;
  box.innerHTML =
    `<svg width="${SIZE}" height="${SIZE}" viewBox="${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}" fill="none">` +
    `<g stroke="#000" stroke-opacity=".75" stroke-width="4">${lines}</g>` +
    `<g stroke="currentColor" stroke-width="2">${lines}</g>` +
    `<circle r="3" fill="currentColor" stroke="#000" stroke-width="1.5"/></svg>`;
  screen.append(box);
  let last = '';
  return {
    show(g, zoom = 0) {
      const key = g ? `${g.hot}${zoom.toFixed(2)}` : '';
      if (key === last) {
        return;
      }
      last = key;
      box.hidden = !g;
      if (g) {
        box.style.color = g.hot ? HOT : READY;
        box.style.transform = `scale(${1 - TIGHT * zoom})`;
      }
    },
  };
};
