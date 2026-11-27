import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, GENERATED } from '../game/levels.js';
import { generate } from '../game/levelgen.js';
import { structuralProblems, botClearTime, parLimit } from './checks.js';

test('campaign has 25 levels with unique names, tips, and sizes that never shrink', () => {
  assert.equal(LEVELS.length, 25);
  assert.equal(new Set(LEVELS.map((l) => l.name)).size, LEVELS.length);
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].w * LEVELS[i].h >= LEVELS[i - 1].w * LEVELS[i - 1].h, `${LEVELS[i].name} is smaller than the level before it`);
  }
  LEVELS.forEach((l) => assert.ok(l.tip, `${l.name} has a tip`));
});

test('generator is deterministic', () => {
  for (const spec of GENERATED) assert.deepEqual(generate(spec).tiles, generate(spec).tiles, spec.name);
});

LEVELS.forEach((def, idx) => {
  const label = `level ${idx + 1} (${def.name})`;

  test(`${label}: keys before doors, no soft-locks, digging and keys required as designed`, () => {
    assert.deepEqual(structuralProblems(def), []);
  });

  test(`${label}: a bot using the real rules (dig, keys, pads) clears it with no guards`, () => {
    const t = botClearTime(def, 900);
    assert.ok(t !== null, 'not cleared');
    assert.ok(t <= parLimit(def), `par ${t}s over ${parLimit(def)}s`);
  });
});
