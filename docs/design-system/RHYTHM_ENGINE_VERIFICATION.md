# Rhythm Engine verification

The first integration used local base `3968807`, combining the checked-in design at `2eb5056` and Accounts & Cloud Sync at `c330264`. Both prerequisite PRs subsequently merged. The feature branch merged `main` at `b58780f` in `1747bfb` without conflicts. The merge retains implementation commit `ba64c19` and has the same source tree. [Rhythm design PR](https://github.com/robotsandpaperplanes/krivokoso/pull/20) · [Accounts & Cloud Sync PR](https://github.com/robotsandpaperplanes/krivokoso/pull/21)

## Automated checks

| Check | Evidence |
| --- | --- |
| Static checks and unit tests | `npm run check` passed. `npm test` passed 170 tests. The rhythm tests cover the seven meter grids and tempo references, grouping options, accent and rest spelling, tied-voice lifetime, immutable runs, and signed one-to-one tap assignment. |
| Guest and account builds | The guest `npm run build:vercel` passed. An account-enabled production-mode build passed with a disposable loopback URL and synthetic public key. Chromium ran the engine browser scenarios in both builds. A signed-out smoke check exercised the account panel and Spanish preferences and playback. The guest build had no account client chunk. Live account sign-in and sync were outside these build checks. |
| Pilot lessons | Chromium completed all ten approved lessons in English on desktop and in Russian with mobile touch emulation. The run covered listening examples, saved answers, completion and course progress. |
| Storybook | The protected deployment build passed locally. All 111 indexed stories passed their render and play checks, along with all 16 focused browser checks. Nine targeted browser checks covered the rhythm controls, tempo edit and restart in every meter, practice and workspace switching. |
| Timing and cancellation | Tests verified absolute voice spacing, cancellation inside lookahead, held voice isolation, replacement, late activation, tempo edits, interruption, mute and background return. A Chromium run stalled the main thread for 550 ms and observed correctly spaced 100 ms eighth-note starts in 6/8 at 200 dotted-quarter BPM. |
| Timing comparison | Chromium used controlled DOM timestamps correlated with Web Audio output and reported −45 ms, +61 ms, two misses and one extra. Separate browser inputs checked touch, pointer, Enter, Space and cancellation of a scroll gesture. Storybook clearly identifies fixture data before practice. |
| Layout and accessibility | App axe WCAG A/AA checks passed at 320, 390, 834 and 1440 px, with scrolling confined to the instrument. The desktop, tablet and phone captures showed the approved control order, responsive rail and shared instrument navigation. Independent checks also sampled the Russian light Storybook story. |

## Deferred audit findings

| ID | Evidence |
| --- | --- |
| F16 | Disable, pointer cancel, lost capture, blur and disconnection retain the last enabled value. Independent browser review observed one final commit per interrupted drag. Re-enabled controls accepted keyboard edits. |
| F17 | The loop uses a one-second lookahead and an absolute audio epoch. A delayed wake skips elapsed loop steps, and practice reports interruption if it loses the reference. The audio reviewer observed 21 correctly spaced sequencer starts and eight correctly spaced Piano scale starts through separate 920 ms main-thread stalls. The headless audio clock advanced about 630 ms during the sequencer stall. |
| F20 | The cursor publishes only discrete changes. Chromium observed zero fader subtree mutations while focus remained on a fader through playback. Piano and Guitar compare normalized highlight sets, with locale and disabled state still handled by their existing synchronization path. |
| F21 | Preview voices and rhythm runs have separate source ownership. Unit checks retained a held voice named `preview-1` through preview replacement and Rhythm Stop. In Chromium, switching to Guitar disconnected ten future Rhythm sources, and returning to Rhythm reused the same AudioContext. |
| F22 | Edits stop the run before publishing the new readout and Play starts a new epoch. The standalone legacy RhythmPad shows the active round’s BPM until Stop or completion. |

## Independent reviews

- The project music theory reviewer checked ten targeted tests and 37,544 combinations of all seven meters, positive integer groupings, joins and accent patterns. The review found an explicit-Stop scoring edge and duplicate Metronome guide audio. Both were corrected.
- The audio engineering reviewer checked Web Audio scheduling and source ownership with model-clock tests and real Chromium graphs. The review found a completion race after a missed scheduler wake. The corrected transport marks that round interrupted. Review also led to a 180 ms final input settlement period.
- The accessibility, implementation and QA review exercised keyboard, touch emulation, the axe scan, control disabling and shared viewport navigation. A touch swipe initially scored a tap. Pointer-up now commits the original press time only after a valid release. QA also verified that a press released 60 ms after the final bar retained its valid timestamp. The implementation review checked the integration diff against curriculum, grading, account protocol, database and authentication paths.

## Preview builds

The guest app, account-enabled fixture and deployment-form Storybook were built in the Cloud workspace. The guest route is `/student/playground/rhythm` on port 3000. Storybook is on port 6006 with the path `/?path=/story/04-musical-instruments-rhythm-playground--sequencer`. Both returned HTTP 200 on the Cloud host's network address. The environment exposed SSH only. The local servers require a restart after the Cloud environment wakes. Vercel branch previews can be reviewed when the feature branch is published. [Protected Storybook deployment](VERCEL_STORYBOOK.md)

The automated runs verify scheduled graph times, browser clock correlation and input behavior. The [physical-device test requirements](RHYTHM_DEVICE_TESTING.md) cover listening, real touch, audio-route recovery and calibrated latency measurements.

## Verification on the merged base

- The application rerun passed the static checks, all 170 unit tests, the guest production build, and the complete Chromium suite. This includes all ten Pilot lessons in English desktop and Russian mobile emulation, instrument and audio lifecycle checks, measured Rhythm practice, and responsive axe checks.
- The protected Storybook deployment build passed locally. The rerun covered all 111 stories, 16 focused browser checks and nine Rhythm checks.
- The account-enabled build used a disposable loopback gateway with Supabase Auth v2.200.0, PostgREST v16.8 and PostgreSQL 17. Both repository migrations were applied to the fixture. The full Rhythm browser checks also passed in guest mode on this account-enabled build.
- The complete account suite passed. It covered guest restoration and consent, interrupted import and replay, independent devices, offline attempts, completion, cross-tab account switching, expiry, password changes, database row-level security and RPC privileges. It also checked authenticated Rhythm scheduling, signed timing results, shared instrument navigation and axe at 390 px. The authenticated run preserved the original guest snapshot and both learners’ cloud records exactly.

## Reproduce the targeted checks

Run `npm run test:browser` against the guest build. The suite includes `scripts/test-rhythm-engine.mjs`. Serve `storybook-static` on port 6006 after building, then run `node scripts/test-rhythm-design.mjs http://127.0.0.1:6006`. Run the catalog checks with `npm run test:storybook -- --all`.

The account integration harness runs authenticated Rhythm in the same suite as account switching, lesson sync, and database access policies. Use a disposable loopback provider, build the account-enabled app against it, then run `node scripts/test-accounts.mjs` with that provider's test environment. Keep the service key in the test process. [Isolated account setup](../ACCOUNT_PERSISTENCE.md#configure-nota-and-vercel)
