/** Owner-authorized Saturday release; rollback is a mutation too. */
export const R20_OPEN = Date.parse('2026-11-28T00:30:00-05:00');
export const R20_FREEZE = Date.parse('2026-11-28T10:00:00-05:00');
export const R20_GO_NO_GO = Date.parse('2026-11-28T12:00:00-05:00');
export const R20_CUTOFF = Date.parse('2026-11-28T16:00:00-05:00');
export function eveningFreeze(now: number) {
  if (!Number.isFinite(now)) return true;
  const hour = Number(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Toronto',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(now)),
  );
  return hour >= 18 && hour < 23;
}
export function releaseBlocked(now: number, reserveMs = 30 * 60000) {
  return (
    !Number.isFinite(now) ||
    reserveMs < 0 ||
    !Number.isFinite(reserveMs) ||
    now < R20_OPEN ||
    now + reserveMs >= R20_CUTOFF ||
    eveningFreeze(now)
  );
}
export function assertProductionWindow(now = Date.now(), reserveMs = 30 * 60000) {
  if (releaseBlocked(now, reserveMs))
    throw Error(
      'R20/R21 production gate: Saturday Nov 28, 00:30–16:00 Toronto only, with recovery reserve; never 18:00–23:00.',
    );
}
/** Calendar may resume on a future owner-authorized round; scheduled opening is independent. */
export function assertProductionWriter(now = Date.now()) {
  assertProductionWindow(now);
}

// R21 owner ship window supersedes R20 only for the explicit R21 runner.
export function r21ReleaseBlocked(now: number, reserveMs = 30 * 60000) {
  if (!Number.isFinite(now) || !Number.isFinite(reserveMs) || reserveMs < 0) return true;
  const open = Date.parse('2026-11-28T15:00:00-05:00');
  const pause = Date.parse('2026-11-28T17:45:00-05:00');
  const resume = Date.parse('2026-11-28T23:00:00-05:00');
  const end = Date.parse('2026-11-29T18:00:00-05:00');
  return (
    now < open ||
    eveningFreeze(now) ||
    now + reserveMs >= end ||
    (now < resume && now + reserveMs >= pause)
  );
}
export function assertR21ProductionWindow(now = Date.now(), reserveMs = 30 * 60000) {
  if (r21ReleaseBlocked(now, reserveMs))
    throw Error(
      'R21 window closed: finish smoke by Saturday 17:45 or resume after 23:00; finish before Sunday 18:00 Toronto.',
    );
}
