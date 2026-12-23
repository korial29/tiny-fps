// The root of the generators' lazy chunk (registry.ts loadGenerators()): every map drawn from a
// seed, its generators and checks. Nothing else imports it at run time. No DOM, no Node API.
export { generated, routed } from './index';
export { openOf } from './open';
