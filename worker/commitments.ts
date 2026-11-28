import type { Env } from './routes';
// Only opaque proofs and dates are public before opening. Never select seeds,
// answer IDs, clues, catalog versions or policy metadata in this read.
export async function upcomingCommitments(env: Pick<Env, 'DB'>, now = new Date().toISOString()) {
  const rows = await env.DB.prepare(
    `SELECT c.date,s.commitment,s.committed_at,r.policy_digest FROM categories c
     JOIN daily_specials s ON s.category_id=c.id
     LEFT JOIN day_rules r ON r.category_id=c.id
     WHERE c.status='approved' AND c.drop_at>? AND s.committed_at<c.drop_at
     ORDER BY c.drop_at LIMIT 8`,
  )
    .bind(now)
    .all<any>();
  return rows.results.map((r) => ({
    date: r.date,
    commitment: r.commitment,
    policyDigest: r.policy_digest || null,
    committedAt: r.committed_at,
  }));
}
