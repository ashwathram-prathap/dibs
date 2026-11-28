// Finish a release that is already serving the identical compatible R21 recovery.
// Read-only: no redeploy, no new identity, no replay of passing suites.
import './test-traffic';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { assertR21ProductionWindow } from '../shared/release-window';
import { artifactDigest } from './r19h-artifact';
import { releaseDigest } from './r20-artifact';
const dir = 'review/r21-flow/',
  read = (n: string) => JSON.parse(readFileSync(dir + n, 'utf8'));
assertR21ProductionWindow(Date.now(), 0);
const proof = read('ship-release-evidence.json'),
  recovery = read('ship-compatible-recovery.json');
assert.equal(artifactDigest('dist'), proof.pagesDigest);
assert.equal(releaseDigest('worker'), proof.workerSourceDigest);
const smoke = read('production-smoke.json');
assert.ok(smoke.passed && smoke.results.length === 36);
const steps = read('ship-release-steps.json');
assert.ok(steps.every((s: any) => s.passed));
assert.ok(steps.some((s: any) => s.name === 'Read-only compatible recovery smoke'));
const sql =
  'SELECT c.id,c.date,c.slug,c.status,c.drop_at,s.commitment,s.committed_at,json_array_length(s.golden_json) goldenCount FROM categories c JOIN daily_specials s ON s.category_id=c.id ORDER BY c.id';
const after = JSON.parse(
  execFileSync(
    './node_modules/.bin/wrangler',
    [
      'd1',
      'execute',
      'dibs-db',
      '--remote',
      '-c',
      'worker/wrangler.jsonc',
      '--json',
      '--command',
      sql,
    ],
    { encoding: 'utf8' },
  ),
)[0].results;
assert.deepEqual(after, proof.priorCommitments, 'Existing commitment changed');
const r = await fetch('https://dibs.here/api/commitments');
assert.ok(r.ok);
assert.equal(r.headers.get('set-cookie'), null);
const data: any = await r.json();
assert.ok(data.commitments.length > 0 && data.commitments.length <= 8);
for (const p of data.commitments) {
  assert.deepEqual(
    Object.keys(p).sort(),
    ['committedAt', 'commitment', 'date', 'policyDigest'].sort(),
  );
  assert.equal(after.find((c: any) => c.date === p.date)?.commitment, p.commitment);
}
writeFileSync(
  dir + 'ship-public-commitments.json',
  JSON.stringify(
    { at: new Date().toISOString(), passed: true, readOnly: true, proofs: data.commitments },
    null,
    2,
  ),
);
execFileSync('./node_modules/.bin/tsx', ['scripts/r21-ship-state.ts', '--released'], {
  stdio: 'pipe',
});
const deployment = read('ship-production.json');
assert.equal(deployment.workerVersion, recovery.workerVersion);
assert.equal(deployment.pages, recovery.pages);
const token = JSON.parse(
  execFileSync('./node_modules/.bin/wrangler', ['auth', 'token', '--json'], { encoding: 'utf8' }),
).token;
const v = await fetch(
  'https://api.cloudflare.com/client/v4/accounts/5cf62cff0219727f2121253b3924f886/workers/scripts/dibs-api/versions/' +
    deployment.workerVersion,
  { headers: { authorization: 'Bearer ' + token } },
);
const version: any = await v.json();
assert.ok(v.ok && version.success);
const vars = Object.fromEntries(
  version.result.resources.bindings
    .filter((b: any) => b.type === 'plain_text')
    .map((b: any) => [b.name, b.text]),
);
assert.equal(vars.R21_GOLDEN_POLICY, 'enabled');
assert.equal(vars.R21_GOLDEN_EFFECTIVE, '2026-12-05');
assert.notEqual(vars.STAGING, 'true');
writeFileSync(
  dir + 'ship-release-summary.json',
  JSON.stringify(
    {
      passed: true,
      at: new Date().toISOString(),
      commit: proof.commit,
      deployment,
      recovery,
      effectiveGoldenDate: '2026-12-05',
      priorCommitmentsPreserved: after.length,
      backup: proof.backup,
      steps,
      finalization:
        'Candidate and compatible recovery smoke passed. A release-script key-order assertion triggered compatible recovery after candidate smoke; corrected proof check passed read-only. The recovery is the same verified R21 source/config, and remains live. No R20 rollback and no test-suite replay during finalization.',
      publicProofs: data.commitments.length,
      livePolicyBindingVerified: true,
    },
    null,
    2,
  ),
);
console.log(
  'PASS final R21 release: 36 smoke checks, ' +
    after.length +
    ' commitments unchanged, live future policy binding verified',
);
