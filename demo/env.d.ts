/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The game server the demo's Games step lists (`wss://host`), set at build time; unset: the page's host on 8787. */
  readonly VITE_SERVER?: string;
}
