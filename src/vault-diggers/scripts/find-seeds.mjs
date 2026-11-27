// Finds, for each generated level spec, the first seed whose map passes every structural and
// balance check. Usage: node scripts/find-seeds.mjs [--structural] [name ...]
// Paste the printed seeds into GENERATED in game/levels.js.
import { GENERATED, LEVELS } from '../game/levels.js';
import { generate } from '../game/levelgen.js';
import { structuralProblems, balanceProblems, botClearTime, parLimit } from '../test/checks.js';

const args = process.argv.slice(2);
const structuralOnly = args.includes('--structural');
const names = args.filter((a) => !a.startsWith('--'));
const specs = GENERATED.filter((s) => !names.length || names.includes(s.name));
const MAX_SEEDS = Number(process.env.MAX_SEEDS) || 300;

for (const spec of specs) {
  const reasons = {};
  let found = null;
  for (let seed = spec.seed; seed < spec.seed + MAX_SEEDS && !found; seed++) {
    const def = generate({ ...spec, seed });
    if (def) def.index = LEVELS.findIndex((l) => l.name === spec.name);
    if (!def) { reasons.unplaceable = (reasons.unplaceable || 0) + 1; continue; }
    const sp = structuralProblems(def);
    if (sp.length) { const k = sp[0].split(':')[0].split(' ').slice(0, 3).join(' '); reasons[k] = (reasons[k] || 0) + 1; continue; }
    const par = botClearTime(def, 900);
    if (par === null || par > parLimit(def)) { reasons.par = (reasons.par || 0) + 1; continue; }
    if (!structuralOnly) {
      // must pass the test suite's exact check (3 solo + 2 quad runs) and a stricter 6 + 3 run check
      const bp = [...balanceProblems(def), ...balanceProblems(def, { soloRuns: 6, quadRuns: 3 })];
      if (bp.length) { const k = bp[0].split(' ')[0]; reasons[k] = (reasons[k] || 0) + 1; continue; }
    }
    found = { seed, par };
  }
  console.log(found ? `${spec.name}: seed ${found.seed} (par ${found.par}s)` : `${spec.name}: NONE`, JSON.stringify(reasons));
}
