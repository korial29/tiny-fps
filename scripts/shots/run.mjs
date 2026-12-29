// Renders cameras of a target in the one Chrome page and saves each as a PNG.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Parses `a:1,b:true` into PlayerState overrides. */
export const parseSet = text =>
  Object.fromEntries(
    (text ?? '')
      .split(',')
      .filter(Boolean)
      .map(pair => {
        const [k, v] = pair.split(':');
        return [k, v === 'true' || v === 'false' ? v === 'true' : +v];
      }),
  );

/**
 * The page's address on `base` for a target, a size, extra PlayerState fields and a key script
 * ([[KEY name, from s, to s], ...], see demo/shots/main.ts).
 */
export const pageUrl = (base, target, [w, h], set, keys) => {
  const cfg = { ...target.page, w, h, set: { ...target.page.set, ...set }, ...(keys && { keys }) };
  return `${base}/shots.html?cfg=${encodeURIComponent(JSON.stringify(cfg))}${cfg.art ? `&art=${cfg.art}` : ''}${cfg.light ? `&light=${cfg.light}` : ''}`;
};

export const decodeDataUrl = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

/**
 * Renders each camera name of `target` after 30 settling frames of the fake clock and writes
 * `<dir>/<cam>.png`. Returns { cam: { file, ms } } (ms: wall time of the render).
 */
/**
 * Frames settled before a still: a first-person view waits for the weapon's draw-in to end (about a
 * second), or it shows the hands on their way up; a turn script is read from its start, so it keeps 30.
 * A camera's own `settle` overrides both (the ninja's bombs: past their draw from the sash).
 */
export const settleOf = cam => cam.settle ?? (cam.fp && !cam.fp.turn ? 150 : 30);

export const renderStills = async (browser, base, target, names, size, set, dir) => {
  await browser.load(pageUrl(base, target, size, set));
  mkdirSync(dir, { recursive: true });
  const out = {};
  for (const name of names) {
    const t0 = Date.now();
    const url = await browser.eval(
      `window.shots.reset(${JSON.stringify({ ...target.page.set, ...set })}, 0), window.shots.render(${JSON.stringify(target.cams[name])}, ${settleOf(target.cams[name])})`,
    );
    const file = join(dir, `${name}.png`);
    // A picture with the page's own HTML over the canvas (demo/shots-champion.ts), or one at a
    // device pixel ratio (--dpr): the screen's.
    const png =
      url === 'dom' || target.page.screen
        ? Buffer.from(
            (
              await browser.send('Page.captureScreenshot', {
                format: 'png',
                captureBeyondViewport: true,
                clip: { x: 0, y: 0, width: size[0], height: size[1], scale: 1 },
              })
            ).data,
            'base64',
          )
        : decodeDataUrl(url);
    writeFileSync(file, png);
    out[name] = { file, ms: Date.now() - t0 };
  }
  return out;
};
