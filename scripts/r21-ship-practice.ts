import './test-traffic';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
const dir = '.tmp/r21-ship/',
  out = 'review/r21-flow/';
mkdirSync(dir, { recursive: true });
const vars = Object.fromEntries(
  readFileSync('.dev.vars.staging', 'utf8')
    .split('\n')
    .filter((s) => s.includes('='))
    .map((s) => {
      const i = s.indexOf('=');
      return [
        s.slice(0, i),
        s
          .slice(i + 1)
          .trim()
          .replace(/^['"]|['"]$/g, ''),
      ];
    }),
);
const origin = 'https://practice.dibs-7hz.pages.dev';
const baseConfig = JSON.parse(readFileSync('worker/wrangler.staging.jsonc', 'utf8'));
const run = (name: string, args: string[], input?: string) => {
  try {
    const r = execFileSync('./node_modules/.bin/wrangler', args, {
      encoding: 'utf8',
      input,
      maxBuffer: 32 * 1024 * 1024,
    });
    appendFileSync(dir + 'practice.log', name + '\n' + r);
    return r;
  } catch (e: any) {
    appendFileSync(dir + 'practice.log', name + '\n' + e.stdout + '\n' + e.stderr);
    throw Error(name + ' failed');
  }
};
const sql = (q: string) =>
  JSON.parse(
    run('Practice D1', [
      'd1',
      'execute',
      'dibs-db-staging',
      '--remote',
      '-c',
      'worker/wrangler.staging.jsonc',
      '--json',
      '--command',
      q,
    ]),
  )[0].results;
const quote = (v: string) => "'" + v.replaceAll("'", "''") + "'";
const token = JSON.parse(
  execFileSync('./node_modules/.bin/wrangler', ['auth', 'token', '--json'], { encoding: 'utf8' }),
).token;
async function currentVersion() {
  const r = await fetch(
    'https://api.cloudflare.com/client/v4/accounts/' +
      baseConfig.account_id +
      '/workers/scripts/dibs-api-staging/deployments',
    { headers: { authorization: 'Bearer ' + token } },
  );
  const d: any = await r.json();
  assert.ok(r.ok && d.success);
  return d.result.deployments[0].versions[0].version_id;
}
const originalVersion = await currentVersion();
const configPath = dir + 'rehearsal.json';
async function deploy(id: string, label: string) {
  const c = {
    ...baseConfig,
    main: process.cwd() + '/scripts/r21-rehearsal-worker.ts',
    vars: {
      ...baseConfig.vars,
      R21_REHEARSAL_ID: id,
      R21_REHEARSAL_BUILD: label,
      TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
    },
    define: { ...baseConfig.define, DIBS_PRACTICE_TEST_MODE: 'true' },
    triggers: { crons: [] },
  };
  c.d1_databases = c.d1_databases.map((d: any) => ({
    ...d,
    migrations_dir: process.cwd() + '/migrations',
  }));
  writeFileSync(configPath, JSON.stringify(c));
  run('Deploy isolated ' + id + ' ' + label, ['deploy', '-c', configPath]);
  await expect
    .poll(
      async () => {
        const r = await fetch(origin + '/api/__r21/status', {
          method: 'POST',
          headers: { authorization: 'Bearer ' + vars.ADMIN_TOKEN, origin },
        });
        if (!r.ok) return false;
        const d: any = await r.json();
        return d.id === id && d.build === label;
      },
      { timeout: 45000 },
    )
    .toBe(true);
}
async function admin(path: string) {
  const r = await fetch(origin + path, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + vars.ADMIN_TOKEN, origin },
  });
  assert.ok(
    r.ok,
    `Harness ${path} failed: ${r.status} ${r.ok ? '' : (await r.text()).slice(0, 250)}`,
  );
  return r.json() as any;
}
const summary: any = {
  at: new Date().toISOString(),
  originalVersion,
  days: [],
  checks: [],
  passed: false,
};
const browsers: any[] = [];
let installed = false;
try {
  run('Back up practice', [
    'd1',
    'export',
    'dibs-db-staging',
    '--remote',
    '-c',
    'worker/wrangler.staging.jsonc',
    '--output',
    dir + 'practice-before-' + Date.now() + '.sql',
  ]);
  run('Publish candidate practice Pages', [
    'pages',
    'deploy',
    'dist',
    '--project-name',
    'dibs',
    '--branch',
    'practice',
    '--commit-dirty=true',
  ]);
  run('Deploy compatible practice before secret edit', [
    'deploy',
    '-c',
    'worker/wrangler.staging.jsonc',
  ]);
  run(
    'Install official test secret',
    ['secret', 'put', 'TURNSTILE_SECRET', '-c', 'worker/wrangler.staging.jsonc'],
    '1x0000000000000000000000000000000AA\n',
  );
  installed = true;
  for (const [kind, date, bonus] of [
    ['old', '2099-01-03', 100],
    ['new', '2099-01-04', 50],
  ] as const) {
    const id = 'r21-ship-' + kind + '-v2';
    await deploy(id, 'recovery');
    const recovery = await currentVersion();
    const opens = new Date(Date.now() + 30000).toISOString();
    sql(
      `INSERT INTO categories(id,name,slug,total_registrable,source_json,date,drop_at,status) SELECT ${quote(id)},name,slug,total_registrable,${kind === 'new' ? "json_set(source_json,'$.goldenPolicy','r21-6pct-v1')" : "json_remove(source_json,'$.goldenPolicy')"},${quote(date)},${quote(opens)},'approved' FROM categories WHERE id='practice' ON CONFLICT(id) DO UPDATE SET drop_at=excluded.drop_at WHERE NOT EXISTS(SELECT 1 FROM daily_specials WHERE category_id=excluded.id);`,
    );
    const committed = await admin('/api/__r21/commit');
    assert.equal(committed.bonus, bonus);
    assert.equal(committed.count, kind === 'old' ? 3 : 180);
    const drop = sql(`SELECT drop_at FROM categories WHERE id=${quote(id)}`)[0].drop_at;
    assert.ok(Date.parse(committed.committedAt) < Date.parse(drop));
    if (kind === 'new') await deploy(id, 'candidate');
    const candidate = await currentVersion();
    const browser = await chromium.launch();
    browsers.push(browser);
    const contexts = await Promise.all(
      [0, 1].map(() =>
        browser.newContext({
          viewport: { width: 390, height: 844 },
          timezoneId: 'America/Toronto',
          reducedMotion: 'reduce',
        }),
      ),
    );
    for (const c of contexts)
      await c.addInitScript(() => {
        const Native = window.WebSocket;
        (window as any).__r21Sockets = [];
        window.WebSocket = class extends Native {
          constructor(url: string | URL, protocols?: string | string[]) {
            super(url, protocols);
            (window as any).__r21Sockets.push(this);
          }
        };
      });
    const pages = await Promise.all(contexts.map((c) => c.newPage()));
    const frames: any[] = [];
    pages.forEach((p, i) =>
      p.on('websocket', (ws) => {
        ws.on('framesent', (e) => {
          try {
            const d = JSON.parse(String(e.payload));
            if (d.path === '/claim') frames.push({ tab: i, requestId: d.id, path: d.path });
          } catch {}
        });
      }),
    );
    for (const p of pages) {
      await p.goto(origin);
    }
    for (const p of pages) {
      await p.locator('#answer').waitFor({ timeout: 60000 });
      const start = p.getByRole('button', { name: /start playing|got it|let.s play/i });
      if (await start.isVisible()) await start.click();
    }
    for (const p of pages)
      await expect
        .poll(
          () => p.evaluate(() => (window as any).__r21Sockets.some((s: any) => s.readyState === 1)),
          { timeout: 30000 },
        )
        .toBe(true);
    const golden = sql(
      `SELECT a.display FROM daily_specials s,json_each(s.golden_json) g JOIN answers a ON a.id=g.value WHERE s.category_id=${quote(id)} AND NOT EXISTS(SELECT 1 FROM r17_files f,json_each(f.data,'$.file.claims') c WHERE f.category_id=s.category_id AND json_extract(c.value,'$.answer_id')=g.value) LIMIT 1;`,
    )[0]?.display;
    assert.ok(golden, 'Available practice golden required');
    // Simultaneous tabs compete for one real hosted answer; exactly one owns it.
    await Promise.all(
      pages.map(async (p) => {
        await p.locator('#answer').fill(golden);
        await p.getByRole('button', { name: 'CALL DIBS', exact: true }).click();
      }),
    );
    await expect
      .poll(
        async () =>
          Promise.all(
            pages.map((p) =>
              p.evaluate(async () => {
                const d = await (await fetch('/api/me')).json();
                return { dibs: d.file?.dibs || 0, strikes: d.file?.strikes || 0 };
              }),
            ),
          ).then((a) => a.reduce((n, x) => n + x.dibs + x.strikes, 0)),
        { timeout: 60000 },
      )
      .toBe(2);
    const states = await Promise.all(
      pages.map((p) => p.evaluate(async () => (await fetch('/api/me')).json())),
    );
    const winner = states.findIndex((s) => s.file.dibs === 1),
      loser = 1 - winner;
    assert.ok(winner >= 0);
    assert.equal(states[loser].file.strikes, 1);
    assert.equal(states[winner].file.claims[0].bonus, bonus);
    assert.ok(states[winner].file.claims[0].golden);
    assert.equal(states[loser].file.dibs, 0);
    await expect(pages[winner].locator('.compact-payoff')).toContainText(`${bonus} golden bonus`);
    // The first verification can legitimately reconnect an anonymous socket after
    // bootstrap sets its cookie. Exercise two claims after both identities attach.
    for (const p of pages)
      await expect
        .poll(
          () => p.evaluate(() => (window as any).__r21Sockets.some((s: any) => s.readyState === 1)),
          { timeout: 30000 },
        )
        .toBe(true);
    const nextGolden = sql(
      `SELECT a.display FROM daily_specials s,json_each(s.golden_json) g JOIN answers a ON a.id=g.value WHERE s.category_id=${quote(id)} AND a.display<>${quote(golden)} AND NOT EXISTS(SELECT 1 FROM r17_files f,json_each(f.data,'$.file.claims') c WHERE f.category_id=s.category_id AND json_extract(c.value,'$.answer_id')=g.value) LIMIT 1;`,
    )[0]?.display;
    assert.ok(nextGolden, 'Second practice golden required for attached sockets');
    await Promise.all(
      pages.map(async (p) => {
        await p.locator('#answer').fill(nextGolden);
        await p.getByRole('button', { name: 'CALL DIBS', exact: true }).click();
      }),
    );
    await expect
      .poll(
        async () =>
          Promise.all(
            pages.map((p) =>
              p.evaluate(async () => {
                const d = await (await fetch('/api/me')).json();
                return d.file.dibs + d.file.strikes;
              }),
            ),
          ).then((a) => a.reduce((n, x) => n + x, 0)),
        { timeout: 60000 },
      )
      .toBe(4);
    await admin('/api/admin/r17-flush');
    summary.socketDiagnostics = { frames: frames.map((f) => ({ tab: f.tab, path: f.path })) };
    assert.ok(frames.length >= 2, 'Both tabs must submit through hosted sockets');
    await pages[winner].screenshot({ path: out + `ship-${kind}-golden.png`, fullPage: true });
    const finalState = await pages[winner].evaluate(async () => (await fetch('/api/me')).json());
    const stable = finalState.file.claims.map((c: any) => ({
      id: c.id,
      points: c.points,
      bonus: c.bonus,
      golden: c.golden,
    }));
    if (kind === 'new') {
      run('Compatible recovery', ['rollback', recovery, '-c', configPath, '--yes']);
      await pages[winner].reload();
      await expect
        .poll(
          async () =>
            pages[winner].evaluate(async () =>
              (await (await fetch('/api/me')).json()).file?.claims?.map((c: any) => ({
                id: c.id,
                points: c.points,
                bonus: c.bonus,
                golden: c.golden,
              })),
            ),
          { timeout: 30000 },
        )
        .toEqual(stable);
      const oldClaims = sql(
        "SELECT json_extract(c.value,'$.bonus') bonus FROM r17_files f,json_each(f.data,'$.file.claims') c WHERE f.category_id='r21-ship-old-v2'",
      );
      assert.ok(oldClaims.length > 0 && oldClaims.every((r: any) => r.bonus === 100));
      run('Forward candidate', ['rollback', candidate, '-c', configPath, '--yes']);
      await pages[winner].reload();
      await expect
        .poll(
          async () =>
            pages[winner].evaluate(async () =>
              (await (await fetch('/api/me')).json()).file?.claims?.map((c: any) => ({
                id: c.id,
                points: c.points,
                bonus: c.bonus,
                golden: c.golden,
              })),
            ),
          { timeout: 30000 },
        )
        .toEqual(stable);
      summary.checks.push(
        'New +50 journal scores survive compatible rollback and forward; old +100 mirror remains unchanged',
      );
    }
    summary.days.push({
      kind,
      date,
      bonus,
      ...committed,
      recovery,
      candidate,
      socketClaimRequests: frames.length,
      oneWinner: true,
      oneStrike: true,
      storedScore: stable[0].points,
    });
    for (const c of contexts) await c.close();
  }
  summary.passed = true;
} catch (e) {
  summary.error = String(e);
  throw e;
} finally {
  for (const b of browsers) await b.close();
  if (installed) {
    try {
      await admin('/api/__r21/cleanup');
      summary.isolatedObjectsCleared = true;
    } catch {
      summary.isolatedObjectsCleared = false;
    }
    run('Deploy ordinary compatible practice before restoring secret', [
      'deploy',
      '-c',
      'worker/wrangler.staging.jsonc',
    ]);
    run(
      'Restore real practice verification',
      ['secret', 'put', 'TURNSTILE_SECRET', '-c', 'worker/wrangler.staging.jsonc'],
      vars.TURNSTILE_SECRET + '\n',
    );
    run('Deploy final ordinary practice Worker', ['deploy', '-c', 'worker/wrangler.staging.jsonc']);
    summary.finalVersion = await currentVersion();
  }
  writeFileSync(out + 'ship-practice-rehearsal.json', JSON.stringify(summary, null, 2));
}
console.log('PASS hosted old/new policy, two-tab sockets, compatible rollback and forward');
