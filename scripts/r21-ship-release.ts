// R21: owner-authorized release. All runtime state/commitments are preserved.
import './test-traffic';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, rmdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { artifactDigest } from './r19h-artifact';
import { releaseDigest } from './r20-artifact';
import { assertR21ProductionWindow } from '../shared/release-window';
const dir = 'review/r21-flow/',
  tmp = '.tmp/r21-ship/';
const read = (name: string) => JSON.parse(readFileSync(dir + name, 'utf8'));
const steps: any[] = [];
function run(name: string, args: string[], cmd = './node_modules/.bin/wrangler') {
  try {
    const out = execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    appendFileSync(tmp + 'release.log', name + '\n' + out);
    steps.push({ name, passed: true, at: new Date().toISOString() });
    return out;
  } catch (e: any) {
    appendFileSync(tmp + 'release.log', name + '\n' + e.stdout + '\n' + e.stderr);
    steps.push({ name, passed: false, at: new Date().toISOString() });
    throw Error(name + ' failed');
  } finally {
    writeFileSync(dir + 'ship-release-steps.json', JSON.stringify(steps, null, 2));
  }
}
const ts = (name: string, script: string, args: string[] = []) =>
  run(name, [script, ...args], './node_modules/.bin/tsx');
const guard = () => assertR21ProductionWindow();
const sql = (q: string) =>
  JSON.parse(
    run('Read nonsecret production commitment metadata', [
      'd1',
      'execute',
      'dibs-db',
      '--remote',
      '-c',
      'worker/wrangler.jsonc',
      '--json',
      '--command',
      q,
    ]),
  )[0].results;
const snapshot = () =>
  sql(
    'SELECT c.id,c.date,c.slug,c.status,c.drop_at,s.commitment,s.committed_at,json_array_length(s.golden_json) goldenCount FROM categories c JOIN daily_specials s ON s.category_id=c.id ORDER BY c.id',
  );
const evidence = read('ship-verification.json');
assert.ok(evidence.passed, 'Verification gates failed');
assert.ok(read('ship-practice-rehearsal.json').passed, 'Hosted old/new/socket/recovery gate');
assert.ok(read('practice-smoke.json').passed, 'Practice smoke');
assert.ok(read('practice-asset-integrity.json').passed, 'Practice assets');
assert.equal(
  artifactDigest('dist'),
  read('ship-practice-artifact.json').digest,
  'Practice artifact changed',
);
assert.equal(
  releaseDigest('worker'),
  evidence.workerSourceDigest,
  'Worker changed after verification',
);
const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
assert.equal(
  execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim(),
  'main',
);
guard();
mkdirSync(tmp + 'release.lock');
let productionChanged = false,
  activated = false,
  recoveryVersion = '',
  candidateVersion = '',
  recoveryPages = '';
const before = snapshot();
let proof: any;
try {
  assert.ok(
    before.filter((c: any) => c.date >= '2026-11-28').every((c: any) => c.date <= '2026-12-04'),
    'Recheck effective date: a later day is committed',
  );
  const next = sql(
    "SELECT date,slug FROM topic_schedule WHERE date>'2026-12-04' ORDER BY date LIMIT 1",
  )[0];
  assert.equal(next.date, '2026-12-05');
  ts('Capture original production IDs', 'scripts/r21-ship-state.ts');
  run('Private D1 backup', ['scripts/backup-production.sh'], 'sh');
  const rollback = read('ship-rollback.json');
  proof = {
    at: new Date().toISOString(),
    commit: head,
    effectiveGoldenDate: next.date,
    original: rollback,
    pagesDigest: artifactDigest('dist'),
    workerSourceDigest: releaseDigest('worker'),
    schemaDigest: artifactDigest('migrations'),
    backup: readFileSync('.backups/last-success.txt', 'utf8').trim(),
    journalRecovery:
      'Application-only recovery retains DAY_REGISTRY namespace and durable journal; D1 export includes mirrored checkpoints. No D1 restore over player progress. Full journal-loss RTO/RPO remains inherited follow-up.',
    priorCommitments: before,
    verification: evidence,
    steps,
  };
  writeFileSync(dir + 'ship-release-evidence.json', JSON.stringify(proof, null, 2));
  guard();
  run('Apply additive immutable day-rules table', [
    'd1',
    'execute',
    'dibs-db',
    '--remote',
    '-c',
    'worker/wrangler.jsonc',
    '--file',
    'migrations/0017_day_rules.sql',
  ]);
  guard();
  productionChanged = true;
  run('Publish practice-proven production Pages and immutable assets', [
    'pages',
    'deploy',
    'dist',
    '--project-name',
    'dibs',
    '--branch',
    'main',
    '--commit-dirty=true',
  ]);
  productionChanged = true;
  ts('Verify served production assets', 'scripts/r21-assets.ts', [
    'https://dibs.here',
    'dist',
    '--fresh',
  ]);
  ts('Capture compatible Pages recovery', 'scripts/r21-ship-state.ts', ['--released']);
  recoveryPages = read('ship-production.json').pages;
  // Both versions contain the verified 6%/+50 reader/writer. R20 is never an activated-policy recovery target.
  guard();
  const recover = run('Upload compatible recovery Worker', [
    'versions',
    'upload',
    '-c',
    'worker/wrangler.jsonc',
    '--tag',
    'r21-recovery',
    '--message',
    'Verified R21 six-percent compatible recovery',
  ]);
  recoveryVersion = recover.match(/Version ID:\s*([a-f0-9-]{36})/i)?.[1] || '';
  assert.ok(recoveryVersion, 'Recovery version ID missing');
  guard();
  const candidate = run('Upload candidate Worker', [
    'versions',
    'upload',
    '-c',
    'worker/wrangler.jsonc',
    '--tag',
    'r21-release',
    '--message',
    'R21 ship: effective 2026-12-05',
  ]);
  candidateVersion = candidate.match(/Version ID:\s*([a-f0-9-]{36})/i)?.[1] || '';
  assert.ok(candidateVersion, 'Candidate version ID missing');
  writeFileSync(
    dir + 'ship-compatible-recovery.json',
    JSON.stringify(
      {
        at: new Date().toISOString(),
        pages: recoveryPages,
        workerVersion: recoveryVersion,
        candidateVersion,
        policy: 'r21-6pct-v1',
        effectiveDate: '2026-12-05',
        neverUseR20AfterActivation: true,
      },
      null,
      2,
    ),
  );
  guard();
  activated = true;
  run('Activate verified R21 Worker', [
    'versions',
    'deploy',
    candidateVersion + '@100%',
    '-c',
    'worker/wrangler.jsonc',
    '--yes',
  ]);
  activated = true;
  ts('Read-only production smoke', 'scripts/r21-smoke.ts', ['https://dibs.here']);
  const publicProofs = await fetch('https://dibs.here/api/commitments');
  assert.ok(publicProofs.ok);
  assert.equal(publicProofs.headers.get('set-cookie'), null);
  const publicData: any = await publicProofs.json();
  assert.ok(publicData.commitments.length > 0 && publicData.commitments.length <= 8);
  for (const p of publicData.commitments) {
    assert.deepEqual(Object.keys(p).sort(), ['committedAt', 'commitment', 'date', 'policyDigest'].sort());
    assert.equal(before.find((c: any) => c.date === p.date)?.commitment, p.commitment);
  }
  writeFileSync(
    dir + 'ship-public-commitments.json',
    JSON.stringify(
      {
        at: new Date().toISOString(),
        passed: true,
        readOnly: true,
        proofs: publicData.commitments,
      },
      null,
      2,
    ),
  );
  assertR21ProductionWindow(Date.now(), 0);
  assert.deepEqual(snapshot(), before, 'A committed production day changed');
  ts('Capture final production IDs', 'scripts/r21-ship-state.ts', ['--released']);
  writeFileSync(
    dir + 'ship-release-summary.json',
    JSON.stringify(
      {
        passed: true,
        at: new Date().toISOString(),
        commit: head,
        deployment: read('ship-production.json'),
        recovery: read('ship-compatible-recovery.json'),
        effectiveGoldenDate: next.date,
        priorCommitmentsPreserved: before.length,
        backup: proof.backup,
        steps,
      },
      null,
      2,
    ),
  );
  console.log('PASS R21 production release and read-only smoke');
} catch (e) {
  if (productionChanged && !activated) {
    assertR21ProductionWindow(Date.now(), 0);
    const token = JSON.parse(
      execFileSync('./node_modules/.bin/wrangler', ['auth', 'token', '--json'], {
        encoding: 'utf8',
      }),
    ).token;
    const r = await fetch(
      'https://api.cloudflare.com/client/v4/accounts/5cf62cff0219727f2121253b3924f886/pages/projects/dibs/deployments/' +
        proof.original.pages +
        '/rollback',
      { method: 'POST', headers: { authorization: 'Bearer ' + token } },
    );
    const result: any = await r.json();
    assert.ok(r.ok && result.success, 'Pre-activation Pages rollback failed');
  }
  if (activated && recoveryVersion) {
    assertR21ProductionWindow(Date.now(), 0);
    run('Deploy compatible R21 recovery', [
      'versions',
      'deploy',
      recoveryVersion + '@100%',
      '-c',
      'worker/wrangler.jsonc',
      '--yes',
    ]);
    ts('Read-only compatible recovery smoke', 'scripts/r21-smoke.ts', ['https://dibs.here']);
    writeFileSync(
      dir + 'ship-recovery-result.json',
      JSON.stringify(
        {
          at: new Date().toISOString(),
          workerVersion: recoveryVersion,
          pages: recoveryPages,
          reason: String(e),
        },
        null,
        2,
      ),
    );
  }
  throw e;
} finally {
  rmdirSync(tmp + 'release.lock');
}
