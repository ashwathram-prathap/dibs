import './test-traffic';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const token = JSON.parse(
  execFileSync('./node_modules/.bin/wrangler', ['auth', 'token', '--json'], { encoding: 'utf8' }),
).token;
const base = 'https://api.cloudflare.com/client/v4/accounts/5cf62cff0219727f2121253b3924f886/';
async function get(path: string) {
  const r = await fetch(base + path, { headers: { authorization: 'Bearer ' + token } });
  const d: any = await r.json();
  assert.ok(r.ok && d.success, 'Deployment metadata unavailable');
  return d.result;
}
const practice = process.argv.includes('--practice');
const [pages, worker] = await Promise.all([
  get('pages/projects/dibs'),
  get('workers/scripts/dibs-api' + (practice ? '-staging' : '') + '/deployments'),
]);
let page = pages.canonical_deployment;
if (practice)
  page = (await get('pages/projects/dibs/deployments')).find(
    (p: any) => p.deployment_trigger?.metadata?.branch === 'practice',
  );
const latest = worker.deployments[0];
assert.equal(latest.versions.length, 1);
const state = {
  at: new Date().toISOString(),
  pages: page.id,
  workerVersion: latest.versions[0].version_id,
  workerDeployment: latest.id,
  production: !practice,
};
writeFileSync(
  'review/r21-flow/ship-' +
    (practice ? 'practice' : process.argv.includes('--released') ? 'production' : 'rollback') +
    '.json',
  JSON.stringify(state, null, 2),
);
console.log('Captured ' + (practice ? 'practice' : 'production') + ' Pages/Worker IDs');
