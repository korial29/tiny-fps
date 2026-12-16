// The XP bar of a match (the user, 2026-12-16), Diablo style: a thin strip across the bottom of the
// screen, the rank's insignia at its left end, the bar filling from the rank's threshold to the
// next one's, "+10" floaters rising over it on each gain, and a "promoted" banner with a flash on a
// rank-up. It lives in a shadow root of its own, so the HUD's tag selectors never touch it, and it
// writes the DOM only when the XP or the rank changes.
import { RANKS } from '../../shared/rank/data';
import { BANNER_MS, BAR, FLOAT, FLOAT_GAP, INSIGNIA_H, INSIGNIA_W, WORDS } from './data';
import { insigniaImg, insigniaUrl } from './insignia';
import { standing } from './store';
import type { LiveProfile } from './store';
import type { Gain } from './run';

const CSS =
  `:host{position:absolute;inset:0;pointer-events:none;z-index:1;font:700 12px/1 system-ui,sans-serif;text-shadow:0 1px 2px #000}` +
  `.xp{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:6px;padding:0 6px 0 4px;pointer-events:none}` +
  `.xp img{flex:none;width:${INSIGNIA_W + 2}px;height:${INSIGNIA_H + 2}px;image-rendering:pixelated;filter:drop-shadow(0 1px 0 #000)}` +
  `.bar{position:relative;flex:1;height:${BAR.HEIGHT}px;margin-bottom:0;background:${BAR.BACK};box-shadow:0 0 0 1px ${BAR.FRAME};overflow:hidden}` +
  `.bar i{position:absolute;inset:0;transform-origin:0 50%;background:${BAR.FILL};transition:transform .35s ease-out}` +
  `.bar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,#0000 0 9.5%,#0006 9.5% 10%)}` +
  `.xp.up .bar{animation:flash ${BAR.FLASH_MS}ms ease-out}@keyframes flash{0%,40%{box-shadow:0 0 14px 4px #ffe08a;filter:brightness(2)}100%{box-shadow:0 0 0 1px ${BAR.FRAME}}}` +
  `.fl{position:absolute;bottom:10px;font:900 15px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:${FLOAT.GAIN};opacity:0;animation:rise ${FLOAT.MS}ms ease-out both}` +
  `.fl.neg{color:${FLOAT.LOSS}}@keyframes rise{0%{opacity:0;transform:translateY(0)}12%{opacity:1}100%{opacity:0;transform:translateY(-${FLOAT.RISE}px)}}` +
  `.up-b{position:absolute;left:50%;top:26%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;animation:promo ${BANNER_MS}ms ease-out both}` +
  `.up-b img{width:52px;height:60px;image-rendering:pixelated;filter:drop-shadow(0 0 10px #ffe08a)}` +
  `.up-b b{font:900 13px/1 system-ui,sans-serif;letter-spacing:.3em;color:#ffe08a}.up-b strong{font:900 30px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#fff}` +
  `@keyframes promo{0%{opacity:0;transform:translateX(-50%) scale(1.4)}10%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}`;

/**
 * The XP bar in `screen`, over the match (shown from `show(true)`). `gain()` is what a run
 * (run.ts) tells on each deed; `refresh()` redraws after the profile changed some other way.
 */
export const createXpHud = (screen: HTMLElement, profile: LiveProfile) => {
  const host = document.createElement('div');
  // Inline: the match's own `div{}` rule would make it a black page of its own.
  host.style.cssText =
    'position:absolute;inset:0;width:auto;height:auto;overflow:visible;background:none;pointer-events:none;z-index:1';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CSS}</style><div class="xp" hidden><img alt=""><div class="bar"><i></i></div></div>`;
  screen.append(host);
  const [strip, mark, fill] = [
    root.querySelector<HTMLElement>('.xp')!,
    root.querySelector<HTMLImageElement>('.xp img')!,
    root.querySelector<HTMLElement>('.bar i')!,
  ];
  let shown = '';
  let rank = 0;
  /** When the last floater of a burst starts (ms), so that the next one waits its turn. */
  let queued = 0;
  const live = new Set<HTMLElement>();
  const refresh = () => {
    const s = standing(profile.xp());
    const key = `${s.rank}|${s.into}|${s.span}`;
    if (key === shown) {
      return;
    }
    shown = key;
    if (s.rank !== rank) {
      rank = s.rank;
      mark.src = insigniaUrl(rank);
    }
    fill.style.transform = `scaleX(${s.fill})`;
  };
  const float = (n: number) => {
    const el = document.createElement('div');
    el.className = n < 0 ? 'fl neg' : 'fl';
    el.textContent = n > 0 ? `+${n}` : `${n}`;
    const now = performance.now();
    queued = Math.max(now, queued + FLOAT_GAP);
    el.style.animationDelay = `${queued - now}ms`;
    // Over the bar's filled end: past the insignia, short of the XP count.
    const wide = host.clientWidth || 800;
    let at = 28 + (wide - 40) * standing(profile.xp()).fill;
    // Not over the face portrait and the health pips at the middle: right of them.
    if (Math.abs(at - wide / 2) < FLOAT.CLEAR) {
      at = wide / 2 + FLOAT.CLEAR;
    }
    el.style.left = `${at}px`;
    root.append(el);
    live.add(el);
    while (live.size > FLOAT.MAX) {
      const old = live.values().next().value!;
      old.remove();
      live.delete(old);
    }
    setTimeout(
      () => {
        el.remove();
        live.delete(el);
      },
      queued - now + FLOAT.MS,
    );
  };
  const promote = (r: number) => {
    strip.classList.remove('up');
    void strip.offsetWidth;
    strip.classList.add('up');
    const b = document.createElement('div');
    b.className = 'up-b';
    b.append(
      insigniaImg(r, 4),
      Object.assign(document.createElement('b'), { textContent: WORDS.PROMOTED }),
      Object.assign(document.createElement('strong'), { textContent: RANKS[r - 1].id }),
    );
    root.append(b);
    setTimeout(() => b.remove(), BANNER_MS);
  };
  refresh();
  return {
    refresh,
    show: (on: boolean) => void (strip.hidden = !on),
    /** A deed's gain: the bar fills, a floater rises, a rank-up flashes. */
    gain(g: Gain) {
      refresh();
      if (g.gained) {
        float(g.gained);
      }
      if (g.rankUp) {
        promote(profile.rank());
      }
    },
    destroy: () => host.remove(),
  };
};

export type XpHud = ReturnType<typeof createXpHud>;
