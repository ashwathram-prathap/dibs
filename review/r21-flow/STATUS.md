# R21 shipped — November 28, 2026

R21 is verified live and tagged `r21-flow-done`. Golden policy is 6% of eligible answers, limited to 100–200, +50, effective December 5. Existing commitments are unchanged. Final coverage: 312 unit/API checks, 1,296 browser/device cases, 36 final production smoke checks; Firefox is now verified locally. See [SHIP-REPORT.md](SHIP-REPORT.md) for live/recovery IDs, the operational recovery, exact evidence and remaining physical-device/future-observation follow-ups.

The earlier practice-only status below is historical and superseded by the ship report.

# R21 practice only — no production release

Production remains R20. Branch `r21-flow-practice` contains the implementation; `deployment.json` records the practice Pages/Worker IDs after application rollback and forward recovery. No production migration, policy activation, schedule change or r21-flow-done tag.

## Policy gate

The owner-approved 3%-of-eligible-pool rule (50–100, +50) was simulated with 1,000 independent draws each against the first two closed nights. Actual pool boundary ties are retained, reserved IDs excluded, aliases counted once, and historical accepted claims preserved in order. All-claimer expected intervals are 25.4/25.0 nights; three-claim players (95/110) project 19.1/19.0 nights, missing the 7–14-night target. These projections are limited behavioral samples, not measured future odds. Activation remains blocked for owner resolution. There is no effective rule date. Existing active, closed and precommitted future days retain their original rules.

## Implemented on practice

Skippable acknowledged-result phases; neutral missing-data fallback; versioned reproducible pool assets with all cutoff ties; per-claim evidence in the existing journal snapshot; red off-register stamp, actual pool/count copy and sound; independent golden flag and stored bonus; momentum/taken age; measured slot treatments; real finished-file title ladder; concealed/consented exports; own/closed-board off-register mark; cached admin tier/title/claim/return aggregation. New rules and +50 are implemented behind explicit future-day policy opt-in, disabled in both hosted configs. Separate policy digest preserves the v1 selection commitment.

## Validation

Initial practice evidence remains preserved in the original reports. The merged refresh includes the verified R20 follow-up plus the remaining server OG treatment, certificate/title/export handling, single-frame golden canvas correction and silent background acknowledgement handling.

The final full suite passes 309 checks in final-unit-tests.json; it includes shared stamp-label concealment, pinned tiers and late-ack snapshot guards. The frozen Chromium/WebKit width/theme/1.3-font matrix passes 360 cases at 320–2560px. R20 onboarding/recap regression passes 32 cases; legacy golden regression passes 64. The expanded OVERNIGHT device matrix passed 324 cases; final single-certificate tier/title/consent checks pass 120 cases, separate from that continuation matrix. Twenty-seven 390px/1440px reveal recordings (including phone larger-font cases) were saved under videos-refresh/. AA checks remain in the browser tests.

114 server OG fixtures and 18 actual feed crops pass; red diagonal off-register SVGs, stored +50/+100, titles and concealed views are included. Canvas instrumentation passes 176 current-rule/legacy combinations and 128 focused legacy exports: feed/story, hidden answers, 0/1/2/5 strikes, stored points, bounds, byte limits and exactly one enclosing frame per export. The current app had an inherited extra golden single-certificate frame; that is corrected here and being ported separately to R20 production.

Refreshed practice immutable assets, 36 read-only smoke checks and application rollback/forward preservation pass. Final Lighthouse mobile 98 performance / 100 accessibility and desktop 100/100 are in lighthouse-final/summary.json. No Actions matrices. Local Firefox failed launch in the three previously recorded attempts, so it remains unverified.

Earlier failures remain failures: the first refresh navigation test clicked a mobile nav deliberately hidden while the input/keyboard was focused; blurring before using navigation matches the actual mobile interaction, and the full matrix passed. An OG fixture initially stripped the separately provided public title before rendering; the harness now matches the production boundary. The background test found a real acknowledgement-while-hidden issue, which was fixed before the final matrix. Full reruns replace only their corresponding failed scopes.

Local Chromium diagnostic: three R20 and three R21 trials, rAF p95 about 16.7–16.8 ms and 16.7 ms respectively. Whole-page post-claim heap was approximately 4.8–5.0 MB versus 5.6–5.7 MB. Concurrent local tests were running; this is not hosted DO memory, physical-device frame proof or a causal benchmark. See browser-cost.json and payload-cost.json.

## Exact remaining acceptance / limitations

- Owner target resolution and an explicit earliest uncommitted effective date; no silent tuning beyond the approved formula.
- Hosted old/new-policy coexistence and a compatible +50 recovery version. Current rollback proves preservation of existing legacy days only. Never roll an activated +50 day back to R20.
- New-phase lost-ack/retry, typing/IME/skip/media changes, hidden acknowledgement/resume, overlapping results, rollover/navigation and final fifth strike now have fresh browser evidence. Remote completion uses an authoritative-snapshot fixture; a full hosted two-tab/socket coexistence rehearsal and physical software keyboards remain unverified.
- Server OG diagonal off-register treatment and crop comparison are now complete. Native in-app crawler UI captures remain unverified; public crawler metadata/cache behavior is covered by local runtime tests.
- Hosted before/after DO heap/broadcast profiling and physical software keyboards remain unverified; local browser heap/frame diagnostics are reported above. Measured fixture metadata adds 162 bytes/claim (486/three-claim snapshot), zero new per-guess writes and no extra per-guess asset request. Audio measurements are in payload-cost.json; no capacity claim.
- Public live board marks deliberately omit concealed tiers until close; own row remains marked. This privacy rule takes precedence over the owner's unqualified public-mark request.
- Historical tier evidence absent from old files remains unclassified, never guessed. Historical date-aligned share/copy intent is unavailable, not zero. First post-ship night and next-night return observations are pending because R21 is not live.

Friday baseline and costs remain in the R20 evidence. No production private answer, seed, draw or identity is exported here.

The small DIBS subtitle now uses the shared pinned tier helper instead of the old obscurity-only Deep cut rule. Single-certificate share text explicitly includes Off the register when consented and omits it when hidden; the file title remains truthful and provisional.

The first single-certificate probe used a Copy result button hidden behind the existing More menu and failed; the corrected test opens More, then uses the actual copy control. Three targeted cases pass; the final width/font matrix passes 120 cases in certificate-final-tests.json. This existing compact share layout is not presented as a newly changed layout.

Late replies are bounded by lifecycle: a reward cannot begin after its view unmounts, and an old-day accepted reply cannot overwrite a newer registry-day snapshot. The matching state regression and same-day retry counter check are in late-snapshot-tests.json; pending-navigation browser evidence is in late-navigation-tests.json.

Final certificate sweep attempt 3 passed 114/120; six narrow enlarged-font copy interactions did not update the clipboard after hiding answers. Pointer-event tracing identified a real inherited bug: a focused checkbox was treated as a software keyboard, so bottom navigation reappeared between pointer-down and pointer-up and swallowed Copy. Keyboard detection now excludes non-text inputs. The six exact failing cases pass; the full rerun is recorded separately. An initial stable-label hypothesis was rejected and reverted.

Final practice client source is 6009f8e; Worker remains 238f5d3e-a055-4f8a-bc2a-dc5f58334f2c. Hosted asset and 36 read-only smoke checks pass. Final artifact is archived locally for restoring practice after the R20 correction rehearsal. The three isolated inherited fixes (single canvas frame, late-day snapshot protection and checkbox keyboard detection) are being ported to main separately.

Pending-reply navigation checks pass 40/40 across both engines, all widths and phone font scales. Final client checks are complete; remaining acceptance above is explicitly unverified or blocked, not silently waived.

Practice restored after R20 final correction validation: Pages fbf1c396-3d56-4159-8bfc-b1020ba8459a, Worker 238f5d3e-a055-4f8a-bc2a-dc5f58334f2c, deployment 4581c47b-8dc3-4fc1-86ed-f94bcd9d54b2. Client source 6009f8e; final archived artifact, served R21 handler and 36 smoke checks verified in restored-practice-*.json. The isolated three client corrections are now verified on R20 production as well. No policy activation or production R21 release.

Restoration smoke screenshots are stored in restored-practice/; R20 final production screenshots remain in ../round20/production/.
