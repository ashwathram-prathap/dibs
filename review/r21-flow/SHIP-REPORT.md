# R21 ship report — November 28, 2026

Release in progress. Production is still R20 until the release summary and final tag below are recorded.

## Approved policy and effective date

The owner-approved rule is `min(eligible, clamp(round(0.06 × eligible), 100, 200))`, +50. Eligibility retains pinned boundary ties, excludes actual reserved/house IDs and counts aliases once. The new rules version is `r21-6pct-v1`; the selection commitment retains its v1 bytes and the separate immutable policy/pool digest.

December 5, 2026 is the earliest uncommitted scheduled date. November 28–December 4 were already committed and retain their original counts and +100. December 5's planned Albums pool has 2,990 eligible answers, giving 179 tickets. The production flag pins the effective date; normal calendar preparation will seal that day's draw before opening. No production seed or selected answer was inspected, and no historical claim was recalculated.

## Simulation (projections, not observed odds)

| Closed registry night | Draws | Eligible golden count | All claimers: nights between goldens | Three-claim players: nights between goldens |
|---|---:|---:|---:|---:|
| November 23 | 1,000 | 180 | 12.94 | 9.68 |
| November 24 | 1,000 | 179 | 12.68 | 9.69 |

The three-claim projections meet the approximate 7–14-night target. These two historical behavior samples preserve accepted canonical claims, order and competition; they are not a promise of future odds. See [ship-simulation.json](ship-simulation.json).

## Implementation and remaining verification

Merged `r21-flow-practice` into main and reconciled the inherited single-frame canvas export, late-day acknowledgement and checkbox keyboard-detection fixes. Updated the golden formula/version, future effective-date configuration and FAQ. Calendar mutations now respect the 6–11 PM Toronto freeze and cannot replace committed dates. Practice needs `global_fetch_strictly_public` to fetch its Pages catalog assets; production routing is unchanged. Cloudflare documents the flag's routing behavior in its [fetch reference](https://developers.cloudflare.com/workers/runtime-apis/fetch/).

Final verification uses `zsh verify.sh full playwright.r21-ship.config.ts` once. Subsequent repairs run only failed specs. The two initial calendar failures expected replacement of committed days; corrected fixtures now verify preservation. Final coverage is 312 unit/API checks and 1,296 browser/device cases, with zero unresolved failures. The one full matrix initially passed 1,148 cases and failed 148: 144 Firefox launch failures and four small-screen onboarding cases. Only failed scopes and changed policy safety checks were rerun. All initial reports remain retained. See [verification counts](ship-verification-summary.txt).

Hosted rehearsal passed two isolated practice days using the actual claim handlers, official practice Turnstile test keys and two independent browser tabs: old 3/+100, new 180/+50, four socket claim requests per day. The new day survived compatible application rollback and forward recovery, and old bonuses stayed +100. All 48 pre-existing practice claims and its original schedule/catalog were preserved. Real verification was restored; isolated fixture alarms and sockets were stopped, with journal evidence retained. See [hosted rehearsal](ship-practice-rehearsal.json) and [preservation proof](ship-practice-preservation.json). Rehearsal setup failures remain failures: Cloudflare rejected secret edits while an older version was deployed; the first harness URL was outside the Pages API route; same-zone catalog fetches returned 522 until the practice routing flag was enabled; fresh identity verification could legitimately reconnect a socket and use HTTP; the completed rehearsal verifies subsequent attached socket claims. A stale deployed route briefly returned 401 and was resolved by waiting for the harness version to propagate. Production was not changed by these attempts.

Firefox is now verified locally across the failed scopes, using an isolated app-data directory inside the project. The personal Firefox profile was not accessed. The macOS issue and isolation behavior are documented in [Playwright #42768](https://github.com/microsoft/playwright/issues/42768). Enlarged text at 320×568 now starts at the onboarding heading, with compact spacing and a keyboard-reachable button; four exact repaired cases pass.

Two final policy safety gaps were closed: missing new-day metadata fails closed instead of falling back to +100, and preparation crossing opening cannot seal a late draw. `/api/commitments` publishes up to eight future dates and opaque selection/policy proofs before opening. New policy commitments include a random nonce so the proof cannot fingerprint a forthcoming category from its catalog metadata. Seeds, selected IDs, clues and pool details are absent from that endpoint. This adds one bounded read only when the proof endpoint is requested, zero per-guess writes and 47 bytes to a newly prepared day's policy JSON; per-claim journal metadata is unchanged.

## Recovery and follow-ups

R20 is not a valid recovery version after +50 policy activation. The release will record a compatible R21 Worker version and practice-proven R21 Pages artifact. Application recovery preserves Durable Object namespaces, journals and pinned assets. A private D1 export captures mirrored checkpoints; it is not proof of full journal-loss RTO/RPO. Never restore that export over live claims.

Physical keyboards/devices and native in-app crawler UI captures remain follow-ups. Retain the prior limitations on full journal-loss recovery, cross-machine campaign accounting, active-path capacity/CPU/heap profiling and historical missing tier/share evidence. Post-ship outcomes and next-night return observations are due after their windows mature.

No notification, announcement, email, production test player, paid-tier change, destructive production migration or production draw inspection is authorized by this report. No ntfy alert was sent.

## Observation windows

The retained night-one admin baseline is 191 participating players, 171 claimers, 376 accepted claims and 113 finished files; see [the overnight report](../overnight-sat/REPORT.md). Simulation uses its own documented eligible/visible claim denominators. Historical claims without pinned tier evidence remain unclassified.

The first complete presentation-only post-ship night is November 28, closing November 29 at 9 PM Toronto. Its next-night return window closes November 30 at 9 PM. Both measurements are pending. The first +50-policy night is December 5, closing December 6 at 9 PM; its return window closes December 7 at 9 PM. Concurrent product changes and these small samples prevent causal conclusions.
