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

/** The page's address on `base` for a target, a size and extra PlayerState fields. */
export const pageUrl = (base, target, [w, h], set) => {
  const cfg = { ...target.page, w, h, set: { ...target.page.set, ...set } };
  return `${base}/shots.html?cfg=${encodeURIComponent(JSON.stringify(cfg))}`;
};

export const decodeDataUrl = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

/**
 * Renders each camera name of `target` after 30 settling frames of the fake clock and writes
 * `<dir>/<cam>.png`. Returns { cam: { file, ms } } (ms: wall time of the render).
 */
export const renderStills = async (browser, base, target, names, size, set, dir) => {
  await browser.load(pageUrl(base, target, size, set));
  mkdirSync(dir, { recursive: true });
  const out = {};
  for (const name of names) {
    const t0 = Date.now();
    const url = await browser.eval(
      `window.shots.reset(${JSON.stringify({ ...target.page.set, ...set })}, 0), window.shots.render(${JSON.stringify(target.cams[name])}, 30)`,
    );
    const file = join(dir, `${name}.png`);
    writeFileSync(file, decodeDataUrl(url));
    out[name] = { file, ms: Date.now() - t0 };
  }
  return out;
};
