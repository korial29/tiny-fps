// The classes' models, the chunk loaded on demand (kit.ts loadClasses()): each class's pieces
// built once, gathered from the files that declare them. Nothing in the entry imports this file
// but as a type: whatever it reaches only through here stays out of the entry.

export const classes = {
  ninja: {},
  xeno: {},
  hunter: {},
};

export type Classes = typeof classes;
