// The black bars of a cinematic (docs/CAVES.md "Scenes"), over the whole page, in and out from its edges.

/** Their height, a share of the screen's, and how long they take, seconds. */
const [HIGH, TAKES] = [0.11, 0.35];

export const bars = () => {
  let two: HTMLElement[] = [];
  let shown = false;
  return {
    show(now: boolean) {
      if (now === shown) {
        return;
      }
      shown = now;
      if (!two.length) {
        two = ['top', 'bottom'].map(edge => {
          const el = document.createElement('div');
          el.style.cssText = `position:fixed;left:0;right:0;${edge}:0;height:${100 * HIGH}vh;background:#000;pointer-events:none;z-index:1;transform:scaleY(0);transform-origin:${edge};transition:transform ${TAKES}s`;
          document.body.append(el);
          // Laid out once shut: its way in is seen.
          void el.offsetHeight;
          return el;
        });
      }
      two.forEach(el => (el.style.transform = `scaleY(${+now})`));
    },
    remove: () => two.forEach(el => el.remove()),
  };
};
