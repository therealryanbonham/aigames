// Balance guarantees. A guard-dodging bot (a deliberately mediocre player with reaction lag)
// must be able to clear every level solo and as a team of four within the shared life pool.
// Run `npm run balance` for the full table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../game/levels.js';
import { balanceProblems } from './checks.js';

LEVELS.forEach((def, i) => {
  test(`balance ${i + 1} (${def.name})`, () => {
    assert.deepEqual(balanceProblems(def), []);
  });
});
