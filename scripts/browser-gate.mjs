/**
 * Local browser and API release checks. The npm script first compiles the
 * template, translation and motion modules against the current checkout.
 *
 * Requires a server the caller has already started, passed as argv[2]. That
 * server must be configured as:
 *
 *   MYSQL_DATABASE=gameengine_test   `stranger-write` and friends manipulate
 *                                    rows directly and refuse any database
 *                                    whose name is not exactly that
 *   FEATURE_FLAG_CREATION_AI=true    `stage-panel` sets its fixture up through
 *                                    /api/ai/apply-update, which is behind the
 *                                    flag and 503s under the production default
 *   seeded                           `npm run seed:examples` against the same
 *                                    database, or `examples-play` has nothing
 *                                    to play
 *
 * Each suite asserts on its own and signals by exit code, so this gate judges
 * exit status rather than parsing a test summary.
 *
 *   npm run test:browser -- http://localhost:3456
 */

import process from 'node:process';
import { run } from './lib/test-gate.mjs';
import { assertLocalBaseUrl } from '../test/helpers/local-base-url.mjs';

const BASE = assertLocalBaseUrl(process.argv[2] || 'http://localhost:3456');

if (process.env.MYSQL_DATABASE !== 'gameengine_test') throw new Error('Browser gate requires gameengine_test');

const SUITES = [
  'test/api/authorization-matrix.mjs',
  'test/visual/stranger-write.mjs',
  'test/visual/locales.mjs',
  'test/video/camera-pipeline.mjs',
  // Access boundaries, in a real browser rather than by fetch.
  'test/visual/private-project.mjs',
  'test/visual/admin-console.mjs',
  // Signup should show a delivery failure and let the player retry.
  'test/visual/consent-delivery.mjs',
  // A new account without sharing permission must remain private.
  'test/visual/share-flow.mjs',
  // The reviewed publish path: share → queue → approve → play → edit →
  // update → approve again. Promotes a moderator by writing profiles.role.
  'test/visual/publish-flow.mjs',
  'test/visual/stage-panel.mjs',
  'test/visual/journey.mjs',
  // The gallery actually playing, not merely rendering.
  'test/visual/examples-play.mjs',
  // Pixels. The only check in the repo that looks at rendered output.
  'test/visual/lighting-probe.mjs',
];

console.log(`\n=== browser gate: ${SUITES.length} suites against ${BASE} ===\n`);

const failures = [];
for (const suite of SUITES) {
  console.log(`\n--- ${suite} ---\n`);
  const result = await run(process.execPath, [suite, BASE]);
  if (result.code !== 0) failures.push(suite);
}

if (failures.length) {
  console.error(`\nbrowser gate FAILED:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}

console.log(`\nbrowser gate passed — ${SUITES.length} suites`);
