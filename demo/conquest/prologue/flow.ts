// The prologue's pictures follow one another by themselves up to the caves' page (the user, 2026-12-31:
// "chain the intro pictures rather than press a button each time"). The button and a press still go
// on sooner. The caves' page keeps its button: the browser gives the mouse to the game on a press alone.
import { reducedMotion } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import type { Narrator } from '../narrator/narrator';

/** Seconds a picture stays once its last word is said. */
export const REST = 1.5;
/** Without the voice: seconds it stays at least once its text is out, and the characters a second he reads. */
export const REST_READ = 3;
export const READ_RATE = 18;

/**
 * Goes on to `stage.next` once the words of `stage` are out and said. The pause menu holds it. Not for
 * one who asks for less motion: his text shows whole at once, and he leaves it when he has read it.
 */
export const flowOn = (stage: Stage, narrator: Narrator) => {
  if (reducedMotion()) {
    return;
  }
  const chars = stage.root.querySelector('.cine-lines')!.textContent!.length;
  let raf = 0;
  let last = performance.now();
  let shown = 0;
  let rest = 0;
  let voiced = false;
  let left = false;
  const loop = (now: number) => {
    if (left) {
      return;
    }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!stage.held()) {
      shown += dt;
      // Not while its recording is only on its way: it may never come.
      voiced ||= narrator.speaking() && narrator.pace().by == 'voice';
      rest = stage.typed && !narrator.speaking() ? rest + dt : 0;
      if (rest >= (voiced ? REST : REST_READ) && (voiced || shown >= chars / READ_RATE)) {
        stage.next?.();
        return;
      }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  stage.own(() => {
    left = true;
    cancelAnimationFrame(raf);
  });
};
