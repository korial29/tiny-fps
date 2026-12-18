import { DROPPED, PIP, PIP_GAP, SLANT, ZONE_BAR } from './data';
import { RULES } from '../../../shared/constants/core';
import { ZONE_SCORE } from '../../../shared/zone/data';

const STEP = PIP + PIP_GAP;

/**
 * Capture the flag's score bar (nav.ct, the user, 2026-12-17: the bare "RED 2 7:42 1 BLUE" read
 * poorly): a dark panel per team slanted at its outer edge, the name over a pip per capture up to
 * the limit, the score on a block of the team's colour (--c), glowing for the leader; the clock in
 * a dark box between them with the limit under it, red and beating in the last half minute. Under
 * each panel its flag's line behind a pennant: dim at base, the team's colour and beating when
 * taken, amber when dropped. The spans hold b, code and data (scorebar/view.ts).
 */
export const SCOREBAR_CSS =
  `nav.ct{grid-template-columns:1fr auto 1fr;gap:3px 0;align-items:stretch}` +
  `nav.ct span{display:grid;grid-template:"n d" auto "p d" auto/1fr auto;align-items:center;gap:4px 10px;min-width:118px;padding:4px 4px 4px ${SLANT + 10}px;font:inherit;background:linear-gradient(90deg,#0004,#000b 45%);clip-path:polygon(${SLANT}px 0,100% 0,100% 100%,0 100%)}` +
  `nav.ct time+span{grid-template:"d n" auto "d p" auto/auto 1fr;padding:4px ${SLANT + 10}px 4px 4px;background:linear-gradient(270deg,#0004,#000b 45%);clip-path:polygon(0 0,calc(100% - ${SLANT}px) 0,100% 100%,0 100%)}` +
  `nav.ct b{position:static;transform:none;grid-area:n;justify-self:end;font:800 clamp(10px,2.4vw,12px)/1 system-ui,sans-serif;letter-spacing:.2em}nav.ct time+span b,nav.ct time+span code{justify-self:start}` +
  `nav.ct code{grid-area:p;justify-self:end;width:${RULES.scoreLimit * STEP - PIP_GAP}px;height:5px;background:linear-gradient(90deg,currentColor calc(var(--n) * ${STEP}px),#fff3 0);-webkit-mask:repeating-linear-gradient(90deg,#000 0 ${PIP}px,#0000 0 ${STEP}px);mask:repeating-linear-gradient(90deg,#000 0 ${PIP}px,#0000 0 ${STEP}px)}` +
  `nav.ct time+span code{background:linear-gradient(270deg,currentColor calc(var(--n) * ${STEP}px),#fff3 0)}` +
  `nav.ct data{grid-area:d;min-width:1.4ch;padding:3px 8px;border-radius:3px;font:900 clamp(20px,5vw,28px)/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#fff;background:var(--c);box-shadow:inset 0 -3px #0004;text-shadow:0 1px 2px #0008}` +
  `nav.ct span.lead data{box-shadow:inset 0 -3px #0004,0 0 14px var(--c)}` +
  `nav.ct time{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px 14px;background:#000d;border-bottom:2px solid #fff4;font-size:clamp(16px,4.2vw,22px)}` +
  `nav.ct time::after{content:"FIRST TO ${RULES.scoreLimit}";font:800 8px/1 system-ui,sans-serif;letter-spacing:.22em;opacity:.6;color:#fff}` +
  `nav.ct time.late{color:#ff4d4d;animation:sb 1s ease-in-out infinite}` +
  `nav.ct small{display:flex;align-items:center;gap:6px;justify-self:end;margin-right:${SLANT}px;padding:3px 8px;border-radius:3px;font:800 clamp(9px,2.2vw,10px)/1 system-ui,sans-serif;letter-spacing:.14em;color:#fffb;background:#0009}` +
  `nav.ct small:last-of-type{grid-column:3;justify-self:start;margin:0 0 0 ${SLANT}px}` +
  `nav.ct small::before{content:"";width:9px;height:11px;background:var(--c);clip-path:polygon(0 0,100% 28%,2px 56%,2px 100%,0 100%)}` +
  `nav.ct small.tk{color:#fff;background:var(--c);animation:sb .8s ease-in-out infinite}nav.ct small.tk::before{background:#fff}` +
  `nav.ct small.dr{color:${DROPPED};box-shadow:inset 0 0 0 1px ${DROPPED}}nav.ct small.dr::before{background:${DROPPED}}` +
  `@keyframes sb{50%{opacity:.55}}` +
  // King of the hill (nav.zn over nav.ct): a bar filling toward ZONE_SCORE seconds (--f, 0 to 1)
  // in place of the pips, the score in seconds, and an empty line where nothing holds the zone.
  `nav.zn code{width:${ZONE_BAR}px;-webkit-mask:none;mask:none;border-radius:2px;background:linear-gradient(90deg,currentColor calc(var(--f,0) * 100%),#fff3 0)}` +
  `nav.zn time+span code{background:linear-gradient(270deg,currentColor calc(var(--f,0) * 100%),#fff3 0)}` +
  `nav.zn data::after{content:"s";font-size:.55em;opacity:.8}` +
  `nav.zn time::after{content:"HOLD ${ZONE_SCORE}S"}` +
  `nav.zn small:empty{visibility:hidden}`;
