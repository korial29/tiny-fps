// The squads' voices (2026-12-20): what a squad says when the commander selects it or gives it an
// order, in its faction's voice (src/client/voice/orders.ts, scripts/orders.py). The sprite loads
// on the first order with import(), never in the main bundle. One voice at a time: a new
// acknowledgement cuts the one before. Over the game's radio band, clip and all (sfx/radio.ts).
import { gain, LEVELS } from '../../src/client/sfx/audio';
import { BAND, CLIP, RADIO } from '../../src/client/sfx/radio';
import type { Faction, OrderKind } from './voice-lines';
import { FACTION_OF_ROLE, SELECT, lineCount, createPicker, RESELECT } from './voice-lines';

/**
 * The acknowledgement's loudness: the game's own radio line against its music (the user,
 * 2026-12-20: 0.9 then 0.25 were too loud, "aligne sur le son de la musique"): the voices' bus,
 * the radio's lift and the master, as the player's mix keeps them (audio.ts LEVELS, read at each
 * line so the Options menu's Volume part applies).
 */
const level = () => gain(LEVELS[0] + RADIO + LEVELS[7]);

export const createVoices = (now: () => number = () => performance.now() / 1000) => {
  const picker = createPicker(Math.random);
  let ctx: AudioContext | undefined;
  let sprite: Promise<AudioBuffer | undefined> | undefined;
  let voice: AudioBufferSourceNode | undefined;
  let selectedAt = -Infinity;
  let selectedSquad = -1;

  const load = (c: AudioContext) =>
    (sprite ??= (async () => {
      for (const get of [
        () => import('../../src/client/voice/orders-opus').then(m => m.default),
        () => import('../../src/client/voice/orders-mp3').then(m => m.default),
      ]) {
        try {
          const bytes = await (
            await fetch(`data:application/octet-stream;base64,${await get()}`)
          ).arrayBuffer();
          return await c.decodeAudioData(bytes);
        } catch {
          // The next format.
        }
      }
    })());

  const play = async (faction: Faction, kind: OrderKind) => {
    const c = (ctx ??= new AudioContext());
    const [{ ORDERS }, buffer] = await Promise.all([
      import('../../src/client/voice/orders'),
      load(c),
    ]);
    if (!buffer) {
      return;
    }
    if (c.state == 'suspended') {
      await c.resume();
    }
    const i = picker.pick(faction, kind, lineCount(ORDERS, faction, kind));
    const [at, len] = ORDERS[faction][kind][i];
    voice?.stop();
    const src = c.createBufferSource();
    src.buffer = buffer;
    const shaper = c.createWaveShaper();
    shaper.curve = CLIP;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = BAND[0];
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = BAND[1];
    const out = c.createGain();
    out.gain.value = level();
    src.connect(shaper).connect(hp).connect(lp).connect(out).connect(c.destination);
    src.start(0, at, len);
    voice = src;
  };

  return {
    /** The squad `n` of class `role` says a line of `kind`; a select within RESELECT of its last is silent. */
    say(n: number, role: number, kind: OrderKind) {
      const faction = FACTION_OF_ROLE.get(role);
      if (faction === undefined) {
        return;
      }
      const t = now();
      if (kind == SELECT) {
        const again = n == selectedSquad && t - selectedAt < RESELECT;
        selectedSquad = n;
        selectedAt = t;
        if (again) {
          return;
        }
      }
      void play(faction, kind);
    },
  };
};
