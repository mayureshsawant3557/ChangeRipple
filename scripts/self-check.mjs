import assert from 'node:assert/strict';
import esbuild from 'esbuild';

const checkSource = `
import assert from 'node:assert/strict';
import { computeTextDiff } from './src/services/diffEngine.ts';
import { buildPropagation, getUpstreamIds, getDownstreamIds } from './src/services/propagationEngine.ts';
import { seedComponents, seedDependencies, POLICY_V2_4, POLICY_V3_0, RULES_JSON_V2, RULES_JSON_V3 } from './src/data/demoSeed.ts';

const mdDiff = computeTextDiff(POLICY_V2_4, POLICY_V3_0, 'md');
assert.ok(mdDiff.summary.totalChanges > 0, 'Expected Markdown policy changes');
assert.ok(mdDiff.summary.added > 0 && mdDiff.summary.modified > 0, 'Expected added and modified rows');

const jsonDiff = computeTextDiff(RULES_JSON_V2, RULES_JSON_V3, 'json');
assert.ok(jsonDiff.summary.totalChanges > 0, 'Expected JSON rule changes');

const steps = buildPropagation('cmp-src-policy', seedComponents, seedDependencies);
assert.equal(steps.length, seedComponents.length, 'All 13 demo nodes must be reachable from source');
assert.equal(steps[0].wave, 0, 'Source wave must be 0');
assert.ok(steps.every((s, i) => i === 0 || s.wave >= steps[i - 1].wave), 'Steps must be ordered by BFS wave');

const up = getUpstreamIds('cmp-qa-suite', seedDependencies);
assert.ok(up.has('cmp-src-policy') && up.has('cmp-db-schema'), 'Upstream path should include policy and DB');

const down = getDownstreamIds('cmp-req-registry', seedDependencies);
assert.ok(down.has('cmp-portal') && down.has('cmp-qa-suite') && !down.has('cmp-src-policy'), 'Downstream path should exclude source policy');

console.log('SELF_CHECK_OK', JSON.stringify({
  mdChanges: mdDiff.summary,
  jsonChanges: jsonDiff.summary,
  nodesReached: steps.length,
  maxWave: Math.max(...steps.map((s) => s.wave)),
}));
`;

const result = await esbuild.build({
  stdin: { contents: checkSource, resolveDir: process.cwd(), loader: 'ts', sourcefile: 'self-check.ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

const b64 = Buffer.from(result.outputFiles[0].text).toString('base64');
await import(`data:text/javascript;base64,${b64}`);
assert.ok(result.outputFiles.length === 1);
