// The HUD, in the game's Shadow DOM: the title screen (a menu on the left, the Game panel with the characters,
// the mode and the map, the Controls panel), the muted mark, the score
// and the clock with the state of both flags, the markers toward the flags, the banner of the last
// event and the end screen of a match.

import { REPEATER_ROCKETS } from '../../shared/repeater/constants';
import { GUN_MAG, RAIL_CAP, RAIL_MAX, NADE_MAX, RIFLE_CLIP } from '../../shared/constants/guns';
import { HP_MAX } from '../../shared/constants/health';
import { FLAK_LOAD } from '../../shared/flak/constants';
import { ROCKET_TUBES } from '../../shared/rocket/constants';
import { VEHICLE } from '../../shared/constants/core';
import { SHIP } from '../../shared/ship/constants';
import { createHurtDir } from './hurtdir/view';
import { pixelsOf } from './comm';
import { createScorebar } from './scorebar/view';
import { createBoard } from '../deathmatch/board';
import { teamColor } from '../survival/look';
import { NEUTRAL_COLOR } from '../../shared/survival';
import { EMPTY_MARK, OFFICER_GOLD, OFFICER_MARK } from './marks';
import { slotted, WEAPON } from '../play/input';
import { ROLE } from '../../shared/kit';
import { SHURIKEN_HAND, SMOKES } from '../../shared/ninja/constants';
import { LOOK, PALETTE, SIZES } from '../face/constants';
import { sprite } from '../face/sprite';
import { createSignal, scramble } from './signal';
import { isLow, lowAt } from './low';
import {
  BANNER_MS,
  COMM,
  COMM_TAIL,
  FEED_MAX,
  FEED_MS,
  FRAG_MS,
  HEAD_MS,
  HIT_MS,
  KILL_MS,
  height,
  warning,
} from './format';
import { markupOf } from './markup';
import { glyph, glyphName } from './glyphs/svg';
import { armOf } from '../../shared/protocol/arm';
import { set } from './dom';
import { createEnd } from './end';
import { createMenu } from './menu';
import { GLORY_ACT } from './text';
import { FOV } from '../render/constants';
import type { Hud } from './types';

/** The beats (radians a second) of the shoulder cannon's three tracking triangles: out of step. */
const AIM_BEAT = [2.3, 3.4, 2.8];
/** What a marker's distance reads after, by its kind. */
const LABEL = {
  flag: '',
  base: 'Base ',
  station: 'Station ',
  post: 'Command post ',
  zone: 'Zone ',
  officer: 'Officer ',
  vip: 'VIP ',
  extract: 'Extraction ',
};

/**
 * Appends the HUD to `screen`, whose stylesheet has HUD_CSS. `play` is the title screen's button:
 * the click that starts the game (the panel takes its other clicks, the view round it plays too).
 * `recast`: what the pause menu's Character opens instead of the panel's part (the whole-page screen).
 * `quitNote`: a line shown under the pause menu's Quit.
 */
export const createHud = (
  screen: HTMLElement,
  play = () => {},
  quit = () => {},
  recast?: () => void,
  quitNote?: string,
  /** The class is kept for the match (a ranked room, conquest): the pause menu has no Character. */
  kept = false,
): Hud => {
  screen.insertAdjacentHTML('beforeend', markupOf(kept));
  const { menu, muted, picked, pick, ...menuHud } = createMenu(
    screen,
    play,
    quit,
    recast,
    quitNote,
    kept,
  );
  const one = <T extends HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  let lastVitals: Parameters<Hud['vitals']> | undefined;
  let lastRole = -1;
  /** The weapon and rounds of the last count, and whether a shot just left a low magazine (dry()). */
  let seen = ['', 0] as [string, number];
  let dried = false;
  let mags = [GUN_MAG, RAIL_CAP, RIFLE_CLIP];
  const bar = one('nav');
  const scorebar = createScorebar(bar);
  const pips = [...one('ul').querySelectorAll('li')];
  const plates = pips.splice(HP_MAX);
  const furyTag = one('bdi');
  /** As many health pips as `max`, before the armour's. */
  const pipsOf = (max: number) => {
    lastVitals = undefined;
    while (pips.length < max) {
      const li = document.createElement('li');
      plates[0].before(li);
      pips.push(li);
    }
    pips.splice(max).forEach(li => li.remove());
  };
  const [life, ammo, marker, fallen] = [one('ul'), one('dl'), one('s'), one('mark')];
  const [rope, knot, urge] = [one('ins'), one('ins i'), one('ins kbd')];
  const [count, spare, slots] = [one('data'), one('dl span'), one('dl small')];
  let ticker: ReturnType<typeof setTimeout> | undefined;
  const [frame, mug] = [one('figure'), one<HTMLCanvasElement>('figure canvas')];
  let pen: CanvasRenderingContext2D | null | undefined;
  let shown = -1;
  /** The own player's face (LOOK in face.ts): the man's, the woman's, the xeno's head. */
  let fem = 0;
  const banner = one('output');
  const [prompt, act, meter, speed] = ['samp', 'samp span', 'cite', 'cite span'].map(t => one(t));
  const vignette = one('u');
  const hurtDir = createHurtDir(screen);
  const light = one('sup');
  const smoked = one('u.s');
  const rim = one('del');
  const mission = one('var');
  const vision = one('i.hv');
  const visionName = one('i.hv span');
  const aim = one('q');
  const hunterSight = one('i.hl');
  const [panel, warn] = screen.querySelectorAll<HTMLElement>('dfn');
  const bars = screen.querySelectorAll<HTMLElement>('tt');
  const gauge = one('i.fg');
  let flung = 0;
  const ticks = one('i.sp');
  let strayed = '';
  const pins: HTMLElement[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const [tally, list, notice] = [one('h1'), one('ol'), one('h2')];
  const [victim, award] = [...notice.children] as HTMLElement[];
  let shout: ReturnType<typeof setTimeout> | undefined;
  let radio: ReturnType<typeof setTimeout> | undefined;
  /** The radio screen's frame request. */
  let tuned = 0;
  const board = createBoard(one('hgroup'), scorebar.red, scorebar.blue);
  const tint = (el: HTMLElement, team: number) => (el.style.color = teamColor(team));
  /** Adds a line to the kill feed, the newest at the bottom, FEED_MAX at most, each gone after FEED_MS. */
  const feedLine = (li: HTMLElement) => {
    list.append(li);
    while (list.children.length > FEED_MAX) {
      list.firstElementChild!.remove();
    }
    setTimeout(() => li.remove(), FEED_MS);
  };
  return {
    ...menuHud,
    magazines(sizes) {
      mags = sizes;
      lastVitals = undefined;
    },
    life: pipsOf,
    mute: on => (muted.hidden = !on),
    match: scorebar.match,
    marks(list) {
      while (pins.length < list.length) {
        const el = document.createElement('em');
        el.innerHTML = '<span></span><small></small>';
        pins.push(el);
        screen.append(el);
      }
      pins.splice(list.length).forEach(el => el.remove());
      list.forEach((m, i) => {
        const el = pins[i];
        el.style.left = `${m.x * 100}%`;
        el.style.top = `${m.y * 100}%`;
        el.style.color =
          m.team === EMPTY_MARK
            ? NEUTRAL_COLOR
            : m.team === OFFICER_MARK
              ? OFFICER_GOLD
              : m.team < 0
                ? '#ffb347'
                : teamColor(m.team);
        const [arrow, text] = [el.children[0] as HTMLElement, el.children[1] as HTMLElement];
        // Over its target a mark points down at it; at the edge it points the way to turn.
        arrow.style.transform = m.arrow === undefined ? '' : `rotate(${m.arrow}rad)`;
        set(arrow, m.arrow === undefined ? '▼' : '▲');
        set(text, `${LABEL[m.kind]}${m.text}`);
      });
    },
    mission(text = '', hot = false) {
      mission.toggleAttribute('hidden', !text);
      mission.classList.toggle('hot', hot);
      set(mission, text);
    },
    hunterVision(text = '', scoped = false, hint = false, bow = false) {
      screen.classList.toggle('scoped', scoped);
      // The yumi's zoom shows its sight's bead and ring, not the harpoon's crosshair.
      screen.classList.toggle('bow', scoped && bow);
      vision.toggleAttribute('hidden', !text && !hint);
      vision.classList.toggle('idle', !text);
      set(visionName, text || 'VISION');
    },
    visor: on => {
      rim.hidden = !on;
      // Under a space helmet no haircut shows: no pictures of them.
      menu.classList.toggle('hm', on);
    },
    fury(on) {
      if (furyTag.hidden === on) {
        furyTag.hidden = !on;
      }
    },
    hurt(level) {
      const v = level < 0.01 ? '' : `${Math.min(1, level)}`;
      if (vignette.style.opacity != v) {
        vignette.style.opacity = v;
      }
    },
    hurtFrom: hurtDir.hit,
    hurtArcs: hurtDir.frame,
    haze(smoke) {
      const v = smoke < 0.01 ? '' : `${Math.min(1, smoke).toFixed(2)}`;
      if (smoked.style.opacity != v) {
        smoked.style.opacity = v;
      }
    },
    glare(level) {
      const k = Math.min(1, level);
      const v = k < 0.01 ? '' : `${Math.min(1, 2 * k)}`;
      if (light.style.opacity != v) {
        light.style.opacity = v;
        light.style.setProperty('--w', v && `${(100 * k).toFixed(1)}%`);
      }
    },
    fling(level) {
      const v = Math.round(Math.min(1, level) * 100);
      if (v != flung) {
        flung = v;
        gauge.toggleAttribute('hidden', !v);
        gauge.style.setProperty('--a', `${v}%`);
      }
    },
    spread(by) {
      const v = by ? `${((50 * Math.tan(by)) / FOV).toFixed(2)}vh` : '';
      if (v != strayed) {
        strayed = v;
        ticks.toggleAttribute('hidden', !v);
        ticks.style.setProperty('--g', v);
      }
    },
    dry() {
      const was = dried;
      dried = false;
      return was;
    },

    vitals(...values) {
      const role = picked().role ?? -1;
      const hunter = role === ROLE.HUNTER;
      // The ninja's own arsenal (the user, 2026-11-30): in the Hunter's slots, under its own names.
      const ninja = role === ROLE.NINJA;
      const own = hunter || ninja;
      if (
        role === lastRole &&
        lastVitals?.length === values.length &&
        values.every((v, i) => v === lastVitals![i])
      ) {
        return;
      }
      lastVitals = values;
      lastRole = role;
      const [
        hp,
        rounds,
        blade = false,
        wield = false,
        rail = -1,
        railed = false,
        loaded,
        swapping = false,
        rifle = -1,
        rifled = false,
        nades = 0,
        armor = 0,
        fists = false,
        sided = false,
        other = -1,
        flak = -1,
        flaked = false,
        rockets = -1,
        rocketed = false,
      ] = values;
      pips.forEach((li, i) => li.classList.toggle('e', i >= hp));
      plates.forEach((li, i) => li.classList.toggle('e', i >= armor));
      life.classList.toggle('low', hp <= 1);
      const have = [rounds >= 0, blade, rail >= 0, rifle >= 0];
      const k =
        !fists && !railed && !rifled && !flaked && !rocketed && blade && (wield || !have[0]);
      const n = rocketed ? rockets : flaked ? flak : rifled ? rifle : railed ? rail : rounds;
      ammo.hidden = !have.some(Boolean) && !fists && flak < 0 && rockets < 0;
      ammo.classList.toggle('b', fists);
      ammo.classList.toggle('k', k);
      ammo.classList.toggle('r', railed);
      ammo.classList.toggle('f', rifled && !own);
      // The Hunter's wrist laser is in the shotgun's fields: rounds alone, no barrels.
      const pulses = hunter && flaked;
      ammo.classList.toggle('s', flaked && !pulses);
      ammo.classList.toggle('l', rocketed);
      const m = Math.max(loaded ?? n, 0);
      // The Hunter's shoulder cannon and disc and the ninja's kusarigama spend nothing: no count, never empty.
      const cannon = (hunter && (railed || rifled)) || (ninja && railed);
      // The rocket launcher's barrels are empty between two volleys: it is out with no rocket left.
      ammo.classList.toggle('e', !k && !(rocketed ? n : m) && !cannon);
      ammo.classList.toggle('w', swapping);
      // The Hunter's glyph, by his slot: the blades, the harpoon, the cannon, the disc, the wrist laser.
      const glyph = k ? 0 : pulses ? 4 : railed ? 2 : rifled ? 3 : 1;
      // His pistol counts as the marine's gun, with the gun's glyph.
      ammo.classList.toggle('h', hunter && !sided);
      for (let i = 0; i < 5; i++) {
        ammo.classList.toggle(`h${i}`, hunter && glyph == i);
      }
      // The flak shotgun's two barrels as two shells, a hollow one for a spent barrel; the rocket
      // launcher's six, a full one for a barrel loaded.
      const barrels = rocketed ? ROCKET_TUBES : flaked && !pulses ? FLAK_LOAD : 0;
      set(
        count,
        cannon ? '∞' : barrels ? `${'●'.repeat(m)}${'○'.repeat(Math.max(barrels - m, 0))}` : `${m}`,
      );
      // The rest as the magazines it makes, full ones and an open one for a part, over its count.
      const rest = cannon ? 0 : Math.max(n - m, 0);
      const size = barrels
        ? barrels
        : rifled
          ? mags[2]
          : railed
            ? (mags[1] * 99) / RAIL_MAX
            : sided
              ? ninja
                ? SHURIKEN_HAND
                : GUN_MAG
              : mags[0];
      // A magazine down to a quarter pulses the count; each shot that leaves it so is dry() once.
      const counted = !barrels && !cannon && !k && !fists && !railed && !flaked;
      const gun = `${+rifled}${+sided}`;
      ammo.classList.toggle('z', counted && isLow(m, size));
      dried ||= counted && gun === seen[0] && m < seen[1] && m <= lowAt(size);
      seen = [gun, m];
      // The rifle's grenades, or the ninja's smoke bombs.
      const bombs = ninja ? SMOKES : NADE_MAX;
      const dots = rifled ? `  ${'●'.repeat(nades)}${'○'.repeat(Math.max(bombs - nades, 0))}` : '';
      set(
        spare,
        cannon
          ? ''
          : pulses
            ? `${'●'.repeat(nades)}${'○'.repeat(Math.max(REPEATER_ROCKETS - nades, 0))}\nrockets`
            : barrels
              ? `${rest}\n${rocketed ? 'rockets' : 'shells'}`
              : `${'▮'.repeat(rest / size)}${rest % size ? '▯' : ''}\n${rest}${dots}`,
      );
      const names = hunter
        ? ['1 blades', '2 pistol', '3 harpoon', '4 cannon', '5 disc', '6 laser', '']
        : ninja
          ? ['1 katana', '2 shuriken', '3 bow', '4 sickle', '5 bombs', '', '']
          : ['1 fists', '2 katana', '3 gun', '4 rifle', '5 rail', '6 flak', '7 rocket'];
      // The keys in slot order; each shows the weapon in that slot (the Hunter's blades are first).
      const held = fists
        ? 4
        : sided
          ? 5
          : k
            ? 1
            : rocketed
              ? WEAPON.ROCKET
              : flaked
                ? WEAPON.FLAK
                : rifled
                  ? 3
                  : railed
                    ? 2
                    : 0;
      [...slots.children].forEach((kbd, i) => {
        const w = slotted(i, own, hunter);
        kbd.textContent = names[i];
        (kbd as HTMLElement).title = names[i];
        // The Hunter shows the weapons he has found and no others, and has no fists (the user,
        // 2026-11-26). His pistol and his harpoon share `rounds`: the one out of hand is `other`.
        const got = own
          ? w == WEAPON.SIDE
            ? (sided ? rounds : other) >= 0
            : w == WEAPON.GUN
              ? (sided ? other : rounds) >= 0
              : w == WEAPON.FLAK
                ? flak >= 0
                : !!have[w]
          : w == WEAPON.FLAK
            ? flak >= 0
            : w == WEAPON.ROCKET
              ? rockets >= 0
              : w > 3 || have[w];
        (kbd as HTMLElement).hidden = !got;
        kbd.classList.toggle('a', w == held);
      });
    },
    wear(body, c = {}, roles) {
      pick(body, c, roles);
      // The face's look: the man's, the woman's, the xeno's or the Hunter's head (face.ts).
      const look =
        c.role === ROLE.XENO ? LOOK.XENO : c.role === ROLE.HUNTER ? LOOK.HUNTER : +!!body;
      if (look != fem) {
        [fem, shown] = [look, -1];
      }
    },
    face(n) {
      frame.toggleAttribute('hidden', n < 0);
      if (n < 0 || n == shown) {
        return;
      }
      shown = n;
      pen ??= mug.getContext('2d');
      if (pen) {
        // Each look at its own size (the Hunter finer, the user, 2026-12-20), the box as wide.
        const [w, h] = SIZES[fem];
        if (mug.width != w || mug.height != h) {
          [mug.width, mug.height] = [w, h];
        }
        const img = pen.createImageData(w, h);
        const px = new Uint32Array(img.data.buffer);
        sprite(n, fem).forEach((c, i) => (px[i] = PALETTE[c]));
        pen.putImageData(img, 0, 0);
      }
    },
    hit(kill = false, head = false) {
      // A lesser mark told while a kill's or a headshot's shows (the snapshot's hit after the frag
      // or the head's text) leaves it: kill over head over a plain hit.
      const rank = kill ? 2 : +head;
      const shows = marker.classList.contains('k') ? 2 : +marker.classList.contains('h');
      if (!marker.hidden && rank < shows) {
        return;
      }
      marker.hidden = false;
      marker.classList.toggle('k', kill);
      marker.classList.toggle('h', !kill && head);
      clearTimeout(ticker);
      ticker = setTimeout(() => (marker.hidden = true), kill ? KILL_MS : head ? HEAD_MS : HIT_MS);
    },
    duel(lead, left = 0) {
      rope.toggleAttribute('hidden', lead === undefined);
      if (lead === undefined) {
        return;
      }
      set(urge, `CLICK! ${left.toFixed(1)}`);
      knot.style.left = `${50 + 50 * Math.max(-1, Math.min(1, lead))}%`;
    },
    down(level, left, what = 'DOWN') {
      fallen.toggleAttribute('hidden', level < 0.02);
      fallen.style.opacity = `${Math.min(level, 1)}`;
      set(
        fallen,
        fallen.hidden ? '' : Number.isFinite(left) ? `${what}\nBack in ${left.toFixed(1)}` : what,
      );
    },
    banner(text, team, color) {
      banner.hidden = false;
      // Each banner pops in again.
      banner.style.animation = 'none';
      void banner.offsetWidth;
      banner.style.animation = '';
      set(banner, text);
      banner.style.color = color ?? (team === undefined ? '#fff' : teamColor(team));
      clearTimeout(timer);
      timer = setTimeout(() => (banner.hidden = true), BANNER_MS);
    },
    ranking(rows, me) {
      one('hgroup').hidden = false;
      bar.classList.add('dm');
      board.update(rows, me);
    },
    frags(n) {
      tally.hidden = false;
      set(tally.lastElementChild as HTMLElement, `${n}`);
    },
    fragged(text, prize = '') {
      notice.hidden = false;
      notice.style.animation = 'none';
      void notice.offsetWidth;
      notice.style.animation = '';
      set(victim, text);
      set(award, prize);
      clearTimeout(shout);
      shout = setTimeout(() => (notice.hidden = true), FRAG_MS);
    },
    comm(who, team, secs, face) {
      const box = one('label');
      box.hidden = false;
      // Each line flickers it open again.
      box.style.animation = 'none';
      void box.offsetWidth;
      box.style.animation = '';
      tint(box, team);
      set(one('label span'), who);
      clearTimeout(radio);
      radio = setTimeout(() => (box.hidden = true), (secs + COMM_TAIL) * 1000);
      cancelAnimationFrame(tuned);
      const c = one<HTMLCanvasElement>('label canvas');
      const g = c.getContext('2d');
      if (!g) {
        return;
      }
      // Read when the face was drawn (hud/comm.ts): a read back here waits on the GPU.
      const src = pixelsOf(face);
      const img = g.createImageData(COMM, COMM);
      const loss = createSignal(secs, COMM_TAIL);
      let last = performance.now();
      const tune = (now: number) => {
        if (!box.hidden) {
          scramble(src, img.data, COMM, COMM, loss(Math.min((now - last) / 1000, 0.1)));
          g.putImageData(img, 0, 0);
          last = now;
          tuned = requestAnimationFrame(tune);
        }
      };
      // At once: the screen opens on static, not on a clear face.
      tune(last);
    },
    feed([a, at], [b, bt], how, arm) {
      const li = document.createElement('li');
      const name = (n: string, t: number) => {
        const el = document.createElement('span');
        el.textContent = n;
        tint(el, t);
        return el;
      };
      const verb = document.createElement('em');
      // Every frag shows the glyph of the weapon that made it (the user, 2026-12-16; the flak
      // shotgun's first, 2026-12-01), named in its title: the host's `arm`, else the FRAG's own.
      const used = arm ?? (how === undefined ? undefined : armOf(how));
      if (used === undefined || !glyphName(used)) {
        verb.textContent = 'killed';
      } else {
        verb.innerHTML = glyph(used);
        verb.title = glyphName(used);
      }
      li.append(name(a, at), verb, name(b, bt));
      feedLine(li);
    },
    note(text, team) {
      const li = document.createElement('li');
      const el = document.createElement('span');
      el.textContent = text;
      tint(el, team);
      li.append(el);
      feedLine(li);
    },
    aim(at) {
      aim.toggleAttribute('hidden', !at);
      if (at) {
        aim.style.left = `${at[0] * 100}%`;
        aim.style.top = `${at[1] * 100}%`;
      }
    },
    hunterAim(at, progress = 0, now = 0) {
      hunterSight.toggleAttribute('hidden', !at);
      if (at) {
        hunterSight.style.left = `${at[0] * 100}%`;
        hunterSight.style.top = `${at[1] * 100}%`;
        // Tracking, the three sides of the triangle stand far out round the foe, each drifting
        // and tilting on its own beat; they close in over the lock's 3 s and join into the
        // triangle when it is locked, which then turns, 180 degrees a second (the user,
        // 2026-11-23).
        const off = 1 - Math.max(0, Math.min(1, progress));
        const t = now / 1000;
        const spin = progress >= 1 ? (t * 180) % 360 : 0;
        hunterSight.querySelectorAll('b').forEach((side, i) => {
          const r = 44 * off * (0.75 + 0.25 * Math.sin(t * AIM_BEAT[i] + 2.1 * i));
          const a = spin + 120 * i + 35 * off * Math.sin(t * AIM_BEAT[2 - i] * 0.8 + 1.3 + i);
          (side as HTMLElement).style.transform = `rotate(${a}deg) translateY(${-r}px)`;
        });
        hunterSight.classList.toggle('locked', progress >= 1);
        hunterSight.querySelector('small')!.textContent = progress >= 1 ? 'LOCK' : 'TRACKING';
      }
    },
    ship(s) {
      panel.toggleAttribute('hidden', !s);
      const w = s ? warning(s.up, s.out) : '';
      warn.toggleAttribute('hidden', !w);
      set(warn, w);
      if (s) {
        set(panel, `MISSILES ${s.nades}/${SHIP.MISSILES}  ·  ALT ${height(s.alt)}`);
      }
    },
    hull(own, near) {
      [own, near?.hp].forEach((hp, i) => {
        const bar = bars[i];
        bar.toggleAttribute('hidden', hp === undefined);
        if (hp !== undefined) {
          // Green, amber from 6 down, red from 3.
          bar.style.setProperty('--a', `${Math.max(0, Math.min(1, hp / VEHICLE.HP)) * 100}%`);
          bar.style.setProperty('--c', hp > 6 ? '#5fd28a' : hp > 3 ? '#f0b429' : '#e5484d');
        }
      });
      if (near) {
        bars[1].style.left = `${near.at[0] * 100}%`;
        bars[1].style.top = `${near.at[1] * 100}%`;
      }
    },
    rover(what, v) {
      prompt.toggleAttribute('hidden', !what);
      prompt.classList.toggle('g', what == GLORY_ACT);
      set(act, what);
      meter.toggleAttribute('hidden', v === undefined);
      set(speed, `${v ?? 0}`);
      screen.classList.toggle('v', v !== undefined);
    },
    outside(on) {
      screen.classList.toggle('o', on);
    },
    end: createEnd(screen),
  };
};
