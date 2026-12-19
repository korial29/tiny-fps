// Escort (vip/) on the client: the VIP and the extraction as the roster told them, and the words
// the score bar, the kill feed and the banner use. No DOM.
import { STOPPERS } from '../../shared/vip/data';
import type { Beat } from '../play/beats';

let vip: number | undefined;
let extract: [number, number, number] | undefined;

/** The roster's VIP and extraction; none in other modes or before one is chosen. */
export const setVip = (
  id: number | undefined,
  at: [number, number, number] | undefined,
): void => {
  [vip, extract] = [id, at];
};

/** The VIP's id (setVip()), or undefined. */
export const vipId = (): number | undefined => vip;

/** The extraction's foot (setVip()), or undefined. */
export const extractAt = (): [number, number, number] | undefined => extract;

/** The score bar's line on red's side: the VIP's progress along his route, "VIP 47 %". */
export const vipLine = (percent: number): string => `VIP ${percent} %`;

/** The score bar's line on blue's side: the VIP's downs of the limit, "DOWNS 1/3". */
export const downsLine = (downs: number, limit: number): string =>
  `DOWNS ${Math.min(downs, limit)}/${limit}`;

/** The kill feed's and the banner's line when the VIP goes down: "VIP down (1/3)". */
export const vipDown = (downs: number, limit: number): string =>
  `VIP down (${Math.min(downs, limit)}/${limit})`;

/** The kill feed's and the banner's line when the VIP is out. */
export const VIP_OUT = 'VIP extracted';

/**
 * Escort's beats: red's score is the VIP's progress, which rises without a capture, so its beats
 * go; blue's "capture" is a down of the VIP, told as vipDown().
 */
export const escortBeats = (told: readonly Beat[]): Beat[] =>
  told.filter(b => b.kind != 'capture' || b.team == STOPPERS);
