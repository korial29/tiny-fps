// The routes of the maps as lists of legs, flown with the real physics by the tests
// (test/routes.ts) and by the bots (bot/movement.ts). A route is written once for red's half,
// outbound (a spawn to the centre line) and inbound (the centre line to the flag); the blue half's
// are their mirror images across the map's centre line, so a whole way across is `out` then the
// mirror of `in`. The pieces live in routes/: this entry re-exports the folder.
export * from './routes/legs';
export * from './routes/highline';
export * from './routes/lagoon';
export * from './routes/seraph';
