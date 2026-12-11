// `--scene <name>`: a preset of flags per target (`scenes` beside its cameras, cameras/), so a pose
// an agent checks is one flag. A flag given on the command line overrides the preset's.

/** The options with the scene's flags under them, or `o` itself without `--scene`. */
export const expandScene = (o, targets) => {
  if (o.scene === undefined) {
    return o;
  }
  const target = targets[o.target];
  const scenes = target?.scenes ?? {};
  const preset = scenes[o.scene];
  if (!preset) {
    throw new Error(
      `${o.target} has no scene ${o.scene}; known: ${Object.keys(scenes).join(', ') || 'none'}`,
    );
  }
  const rest = { ...o };
  delete rest.scene;
  return { ...preset, ...rest };
};

/** One line per scene of every target, with the flags it stands for. */
export const listScenes = targets =>
  Object.entries(targets)
    .map(([name, t]) => {
      const lines = Object.entries(t.scenes ?? {}).map(
        ([scene, flags]) =>
          `  ${scene}: ${Object.entries(flags)
            .map(([k, v]) => `--${k} ${v}`)
            .join(' ')}`,
      );
      return [`${name}:`, ...(lines.length ? lines : ['  (no scenes)'])].join('\n');
    })
    .join('\n');
