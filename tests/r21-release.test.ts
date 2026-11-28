import { expect, it } from 'vitest';
import { r21ReleaseBlocked } from '../shared/release-window';
it('honors the R21 smoke deadline, overnight resume and final cutoff with recovery reserve', () => {
  for (const [at, blocked] of [
    ['2026-11-28T14:59:59', true],
    ['2026-11-28T15:00:00', false],
    ['2026-11-28T17:14:59', false],
    ['2026-11-28T17:15:00', true],
    ['2026-11-28T17:45:00', true],
    ['2026-11-28T18:00:00', true],
    ['2026-11-28T22:59:59', true],
    ['2026-11-28T23:00:00', false],
    ['2026-11-29T17:29:59', false],
    ['2026-11-29T17:30:00', true],
    ['2026-11-29T18:00:00', true],
  ] as const)
    expect(r21ReleaseBlocked(Date.parse(at + '-05:00'))).toBe(blocked);
  expect(r21ReleaseBlocked(NaN)).toBe(true);
  expect(r21ReleaseBlocked(Date.now(), -1)).toBe(true);
});
