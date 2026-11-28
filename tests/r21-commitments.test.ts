import { it, expect } from 'vitest';
import { upcomingCommitments } from '../worker/commitments';
it('publishes bounded pre-opening opaque proofs without answers, clues or category fingerprints', async () => {
  let sql = '',
    bound = '';
  const env: any = {
    DB: {
      prepare: (s: string) => {
        sql = s;
        return {
          bind: (b: string) => {
            bound = b;
            return {
              all: async () => ({
                results: [
                  {
                    date: '2026-12-05',
                    commitment: 'a'.repeat(64),
                    committed_at: '2026-11-28T23:00:00Z',
                    policy_digest: 'b'.repeat(64),
                    seed: 'private',
                    golden_json: 'private',
                    slug: 'private',
                    pool_json: 'private',
                  },
                ],
              }),
            };
          },
        };
      },
    },
  };
  const result = await upcomingCommitments(env, '2026-11-28T20:00:00Z');
  expect(result).toEqual([
    {
      date: '2026-12-05',
      commitment: 'a'.repeat(64),
      policyDigest: 'b'.repeat(64),
      committedAt: '2026-11-28T23:00:00Z',
    },
  ]);
  expect(JSON.stringify(result)).not.toContain('private');
  expect(sql).toContain('LIMIT 8');
  expect(sql).toContain('s.committed_at<c.drop_at');
  expect(sql).toContain('c.drop_at>?');
  expect(sql).not.toMatch(/seed|golden_json|pool_json|slug|policy_json/);
  expect(bound).toBe('2026-11-28T20:00:00Z');
});
