import { HP_MAX, SUPER_ARMOR } from '../../shared/constants/health';
import { TONES } from '../face/features';
import { LOOK, SIZES } from '../face/constants';
import { LOOKS, LOOK_NAMES, PIXEL_SIZES } from '../options/pixel';
import { DETAILS, DETAIL_NAMES } from '../details/data';
import { AA_MODES, AA_NAMES } from '../render/aa/data';
import { SHADOW_LEVELS, SHADOW_NAMES } from '../render/cascade/levels';
import { ARM } from '../../shared/protocol/arm';
import { COMM } from './format';
import { GRID } from './glyphs/data';
import { glyph, glyphPath } from './glyphs/svg';
import {
  CAST,
  CONTROLS,
  GOAL,
  MIXES,
  PAUSE,
  OPTION_TABS,
  SHOT,
  TABS,
  rolesOf,
  swatch,
} from './text';

/** The Hunter's weapons' glyphs, as the counter's classes h0 to h4 show them. */
const HUNTER_GLYPHS = [ARM.BLADES, ARM.HARPOON, ARM.CANNON, ARM.DISC, ARM.WRIST];

/** The HUD's elements, as createHud() appends them to the screen; `ranked` tells the classes as rolesOf(). */
export const markupOf = (ranked: boolean): string =>
  `<aside hidden><span class="pm"><strong>PAUSED</strong>${PAUSE.map(t => `<button>${t}</button>`).join('')}</span>` +
  `<main><header><h6>TINY FPS</h6>` +
  TABS.map(
    (t, i) => `<button role="tab" aria-selected="${!i}" tabindex="${i && -1}">${t}</button>`,
  ).join('') +
  `<button class="bk">← Back</button><button><strong></strong></button></header>` +
  `<article role="tabpanel"><fieldset><h4>Character</h4><canvas width="${SHOT[0]}" height="${SHOT[1]}"></canvas><span class="loader">Loading</span><span class="op">` +
  `<span role="radiogroup" aria-label="Body">${CAST.map(c => `<button role="radio">${c}</button>`).join('')}</span>` +
  `<small>Skin</small><span role="radiogroup" aria-label="Skin" class="sw">${TONES.map(
    (t, i) =>
      `<button role="radio" aria-label="Skin ${i + 1}" style="background:${swatch(t)}"></button>`,
  ).join('')}</span>` +
  `<small>Hair</small><span role="radiogroup" aria-label="Hair" class="hc"></span></span>` +
  `<h4>Class</h4><span role="radiogroup" aria-label="Class" class="cl">${rolesOf(ranked)
    .map(
      ([n, pros, cons, where]) =>
        `<button role="radio"><strong>${n}</strong><span class="p">${pros}</span><span class="c">${cons}</span><span class="w">${where}</span></button>`,
    )
    .join('')}</span>` +
  `</fieldset><blockquote><h4>Game mode</h4><abbr>CTF</abbr><strong>Capture the flag</strong>${GOAL.map(l => `<span>${l}</span>`).join('')}</blockquote>` +
  `<address><h4>Map</h4><h3></h3><small></small><span></span></address></article>` +
  `<article role="tabpanel" hidden>${CONTROLS.map(
    ([group, rows]) =>
      `<table><caption>${group}</caption>${rows
        .map(
          ([keys, does]) =>
            `<tr><td>${keys
              .split('|')
              .map(k => (/^(\+|\/|or|twice)$/.test(k) ? k : `<kbd>${k}</kbd>`))
              .join(' ')}<td>${does}`,
        )
        .join('')}</table>`,
  ).join('')}</article>` +
  `<article role="tabpanel" class="mx" hidden><menu role="tablist" aria-label="Options">${OPTION_TABS.map(
    (t, i) => `<button role="tab" aria-selected="${!i}" tabindex="${i && -1}">${t}</button>`,
  ).join('')}</menu><form role="tabpanel">${MIXES.map(
    ([n]) => `<div>${n}<input type="range" min="-40" max="6" step="0.5"><span></span></div>`,
  ).join(
    '',
  )}<button>Reset</button></form><form role="tabpanel" hidden><div class="dp"><span>Render</span><select aria-label="Render">${LOOKS.map(l => `<option value="${l}">${LOOK_NAMES[l]}</option>`).join('')}</select><span>P</span></div><div class="dp"><span>Quality</span><select aria-label="Quality">${PIXEL_SIZES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select><span></span></div><div class="dp"><span>Anti-aliasing</span><select aria-label="Anti-aliasing">${AA_MODES.map(m => `<option value="${m}">${AA_NAMES[m]}</option>`).join('')}</select><span></span></div><div class="dp"><span>Details</span><select aria-label="Details">${DETAILS.map(d => `<option value="${d}">${DETAIL_NAMES[d]}</option>`).join('')}</select><span></span></div><div class="dp"><span>Shadows</span><select aria-label="Shadows">${SHADOW_LEVELS.map(l => `<option value="${l}">${SHADOW_NAMES[l]}</option>`).join('')}</select><span></span></div><div class="at" hidden><button>Test my machine</button><small></small></div></form></article></main></aside>` +
  `<del hidden></del><u></u><u class=s></u><h5 hidden>Muted (M)</h5>` +
  `<ul>${'<li></li>'.repeat(HP_MAX)}${'<li class=a></li>'.repeat(SUPER_ARMOR)}</ul><bdi hidden>2× damage</bdi><figure hidden><canvas width="${SIZES[LOOK.MAN][0]}" height="${SIZES[LOOK.MAN][1]}"></canvas></figure>` +
  // The weapon counter's glyphs: the gun's (tinted for the rail gun and the rifle), the katana's (the marine's sabre: vitals.ts),
  // the Hunter's five in one (h0 to h4: HUNTER_GLYPHS), the flak shotgun's, the rocket launcher's,
  // the ninja's crossbow's.
  `<dl hidden>${glyph(ARM.PISTOL)}${glyph(ARM.KATANA)}` +
  `<svg class=h viewBox="0 0 ${GRID[0]} ${GRID[1]}">${HUNTER_GLYPHS.map(glyphPath).join('')}</svg>${glyph(ARM.FLAK, 's')}${glyph(ARM.ROCKET, 'l')}${glyph(ARM.CROSSBOW, 'q')}` +
  `<data></data><span></span><small><kbd>1 gun</kbd><kbd>2 sabre</kbd><kbd>3 rail</kbd><kbd>4 rifle</kbd><kbd>5 fists</kbd><kbd>6 flak</kbd><kbd>7 rocket</kbd></small></dl>` +
  `<s hidden></s><mark hidden></mark><sup></sup><ins hidden><i></i><kbd></kbd></ins>` +
  `<nav hidden><span></span><time></time><span></span><small></small><small></small></nav><var hidden></var><i class="hv" hidden><kbd>V</kbd><span></span></i>` +
  `<h1 hidden>FRAGS<span>0</span></h1><label hidden><canvas width="${COMM}" height="${COMM}"></canvas><span></span><i>${'<b></b>'.repeat(5)}</i><small></small></label><ol></ol><hgroup hidden></hgroup><h2 hidden><span></span><small></small></h2>` +
  `<output hidden></output><samp hidden><var>E</var><span></span></samp><cite hidden><span></span><small>km/h</small></cite><q hidden></q><i class="sp" hidden></i><i class="hl" hidden><b></b><b></b><b></b><small>TRACKING</small></i><dfn hidden></dfn><dfn hidden></dfn><tt hidden></tt><tt hidden></tt><i class="fg" hidden></i><i class="o2" hidden></i>` +
  `<section hidden><h6></h6><strong></strong><table></table><span></span></section>`;

/** The HUD's elements in every room but conquest's. */
export const MARKUP = markupOf(false);
