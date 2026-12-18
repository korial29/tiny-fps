// The XP of a match on the end screen (the user, 2026-12-16): a line a deed with its XP, the total,
// and the bar from where it stood to where it stands, with the rank's insignia and name. A host of
// its own with a shadow root, as the HUD's CSS names every tag.
import { RANKS, XP_RANKS } from '../../shared/rank/data';
import { WORDS } from './data';
import type { XpSummary } from './events';
import { insigniaImg } from './insignia';
import type { Standing } from './store';

const CSS =
  `:host{display:block;min-width:min(340px,86vw);font:600 14px/1.5 system-ui,sans-serif;color:#e9eef3}` +
  `p{display:flex;justify-content:space-between;gap:24px;margin:0}p b{font-weight:700;color:#ffe08a;font-variant-numeric:tabular-nums}p.neg b{color:#ff7a6a}` +
  `p.t{margin-top:4px;padding-top:4px;border-top:1px solid #ffffff33;font-weight:900}` +
  `.r{display:flex;align-items:center;gap:8px;margin-top:8px}.r img{width:26px;height:30px;image-rendering:pixelated}` +
  `.bar{position:relative;flex:1;height:10px;background:#0b0f14;box-shadow:0 0 0 1px #3a2c12}.bar i{position:absolute;top:0;bottom:0;left:0}` +
  `.o{background:#9a6a1a}.n{background:linear-gradient(#ffd45a,#e8890c)}` +
  `.s{display:flex;justify-content:center;gap:6px;margin:2px 0 6px;font-size:28px;line-height:1;color:#5f6c79}.s .on{color:#ffd45a;text-shadow:0 0 8px #e8890c}` +
  `.at{margin-top:2px;text-align:center;font-size:12px;font-weight:600;color:#8d9aa7;font-variant-numeric:tabular-nums}` +
  `.up{margin-top:4px;text-align:center;font-weight:900;letter-spacing:.2em;color:#ffe08a}`;

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** "1 340 / 1 800 XP to Lieutenant": where the bar stands between the rank's threshold and the next. */
export const barText = (s: Standing): string =>
  s.span
    ? `${XP_RANKS[s.rank - 1] + s.into} / ${XP_RANKS[s.rank]} XP to ${RANKS[s.rank].id}`
    : `${XP_RANKS[s.rank - 1] + s.into} XP: top rank`;

const rankLine = (s: Standing): HTMLElement => {
  const p = document.createElement('div');
  p.className = 'at';
  p.textContent = barText(s);
  return p;
};

/** The summary as an element to put on the end screen. */
export const xpSummaryEl = (xp: XpSummary): HTMLElement => {
  const host = document.createElement('div');
  // Inline: the HUD's `div{}` rule would give it a page's size and a black ground.
  host.style.cssText = 'position:relative;width:auto;height:auto;overflow:visible;background:none';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = CSS;
  root.append(style);
  const line = (text: string, value: string, cls = '') => {
    const p = document.createElement('p');
    p.className = cls;
    const [a, b] = [document.createElement('span'), document.createElement('b')];
    a.textContent = text;
    b.textContent = value;
    p.append(a, b);
    root.append(p);
  };
  // The stars, filled or empty, with the rule each one names.
  const stars = document.createElement('div');
  stars.className = 's';
  xp.stars.forEach(s => {
    const b = document.createElement('b');
    b.textContent = s.on ? '★' : '☆';
    b.title = s.name;
    b.className = s.on ? 'on' : '';
    stars.append(b);
  });
  root.append(stars);
  for (const l of xp.lines) {
    line(
      `${l.label ?? WORDS.DEEDS[l.deed]}${l.times > 1 ? ` ×${l.times}` : ''}`,
      sign(l.xp),
      l.xp < 0 ? 'neg' : '',
    );
  }
  line('Total', `${sign(xp.total)} XP`, 't');
  // The bar: the part there before the match, then what the match added (a rank gained fills the new rank's bar from the start).
  const row = document.createElement('div');
  row.className = 'r';
  const [from, to] = [xp.before, xp.after];
  const start = from.rank === to.rank ? from.fill : 0;
  row.append(insigniaImg(to.rank, 2));
  const bar = document.createElement('div');
  bar.className = 'bar';
  const [newer, older] = [document.createElement('i'), document.createElement('i')];
  newer.className = 'n';
  older.className = 'o';
  newer.style.width = `${Math.max(to.fill, start) * 100}%`;
  older.style.width = `${Math.min(to.fill, start) * 100}%`;
  bar.append(newer, older);
  row.append(bar);
  root.append(row);
  root.append(rankLine(to));
  if (to.rank > from.rank) {
    const up = document.createElement('div');
    up.className = 'up';
    up.textContent = `${WORDS.PROMOTED}: ${RANKS[to.rank - 1].id.toUpperCase()}`;
    root.append(up);
  }
  return host;
};
