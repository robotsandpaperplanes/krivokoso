# Nota findings register

[Decision](TECHNICAL_AUDIT.md) · [Evidence](BASELINE.md) · [Sequence and acceptance](REMEDIATION_PLAN.md)

All references are repository paths at `48dac9d48d47464e0245fb860b9ad0eeb4083f04`. IDs give the recommended order within each stage. Later work is conditional on the named feature. Effort is relative. Small means a local change with tests, medium spans a contract or multiple components, large involves migration or transport design. Risk estimates concern regression during repair.

| Severity | Meaning | IDs |
| --- | --- | --- |
| P0 | Critical correctness, security or data loss | None substantiated |
| P1 | Significant reliability or access failure | F01–F03 |
| P2 | Material correctness, maintenance, performance or verification gap | F04–F19 |
| P3 | Narrow edge or optional cleanup | F20–F24 |

## 1. Before building further on the affected paths

### F01 · P1 · One malformed record can block startup or grant credit

**Learner storage and progress** · Medium effort · Medium risk to historical records

`packages/platform/src/learner.ts:84–105,114–118,137–143,182–202` · `packages/core/src/learning.ts:23–28` · `apps/web/src/main.tsx:42–74,149–164` · `apps/web/src/lesson-page.tsx:24–49`

The repository checks the outer maps, casts the result and hydrates every cursor before any route mounts. In separate disposable browser fixtures a stale cursor with a missing attempt blocked even Playground on every retry, and a null completion under the first lesson's key changed progress from 0 to 1. In an isolated repository probe, saving with the stored string revision `"1"` returned `"11"`. The course counts key presence. The lesson restart UI cannot catch a failure before bootstrap. No spontaneous corruption or destruction of a valid committed record was observed.

Validate revisions as safe nonnegative integers, completion identity, key, time and run, and cursor/attempt shape and relationships at the storage boundary. Preserve a first completion even when a repeat has a different run. Isolate damaged entries, keep originals recoverable, allow healthy content to load and prevent writes over unknown versions. Test all three fixtures alongside intact history. This prevents false progress and confines recovery to affected data.

### F02 · P1 · First touch can be silent on direct instrument entry

**Browser audio and instruments** · Medium effort · Medium risk to immediate attack

`packages/platform/src/audio.ts:54–61,88–91` · `packages/ui-kit/src/elements/kit-elements.js:210–227` · `apps/web/src/playground.tsx:176–178` · `packages/ui-kit/src/learning/LearningBlock.tsx:70–77` · `scripts/test-browser.mjs:574–592`

Fresh Chromium touch contexts, default sound on, direct piano and guitar URLs. First pointer-down emitted MIDI 60 or 64 with transient activation false, zero contexts and zero oscillator starts. Activation was true on pointer-up. The next tap created four or five oscillator starts. A control can show a note while playback drops it. The lesson handler also dispatches input independently of playback. The existing test navigates first. Physical hardware remains unverified.

Prepare from an eligible user gesture when entering an instrument. Expose an explicit enable or retry action when a direct entry cannot unlock audio. Keep immediate pointer-down on running engines. Never replay a released touch. Verify fresh entry without a scripted activation, idle expiry, mute, feedback off and interruption. This makes readiness observable without retuning the instrument. Address F05 alongside it.

### F03 · P1 · Click-only activation cannot select notes

**Instrument accessibility** · Medium effort · Medium risk of duplicate answers

`packages/ui-kit/src/elements/kit-elements.js:210–254,268,274` · `packages/ui-kit/src/learning/LearningBlock.tsx:70–77` · `packages/ui-kit/src/elements/kit-learning.js:22–28`

The rendered controls are buttons. Calling `HTMLElement.click()` on the first piano and guitar note emitted a click with detail zero and no note events. Space and emulated touch each produced one matched pair. An assistive input that issues only a click cannot submit that note. This confirms the event gap. Actual reader and OS combinations still require testing.

Provide a bounded activation path for otherwise unhandled clicks with unique voice ownership and paired release. Suppress duplicates from existing keyboard and pointer paths. Test disabled state, unmount, one selection per action and real assistive technology. Keep press, hold and glide behavior intact.

## 2. Worth fixing before Student Workspace

### F04 · P2 · An unsaved lesson loses its warning on navigation

**Web save orchestration** · Medium effort · Medium risk around conflicts

`apps/web/src/lesson-writer.ts:15–36` · `apps/web/src/lesson-page.tsx:25–28,85–123,161–165` · `apps/web/src/main.tsx:77–80,124–147,176–207` · `packages/platform/test/learner.test.mjs:68–126`

Injecting a quota error on the first Next in lesson 01 showed an alert at step 2 of 8. The course showed none. In-app reopen retained step 2 and the error, while reload reverted to step 1. The writer retains the failed snapshot in memory and blocks further commits until retry. Only uncommitted changes were lost. Real two-tab revision contention correctly gave a winner and a conflict.

Surface failed and pending writes across routes. Offer retry for recoverable failures, distinguish closed storage and stale writers, and warn before abandoning unsaved work. Add deferred writer tests, failure after unmount, abort, retry through Finish and two-tab coverage. Learners can tell what will survive reload without weakening revision checks.

### F05 · P2 · Pending audio resume is reported as ready

**Audio lifecycle** · Medium effort · Medium risk to cancellation

`packages/platform/src/kit-audio.js:44–61,80–105,141–149` · `packages/platform/src/audio.ts:87–106` · `apps/web/src/main.tsx:82,107–110,207` · `packages/platform/test/parity-browser.mjs:22–44`

Resume is deduplicated and rejection is caught, but `ensure()` returns true immediately. With a suspended mock clock at zero and resume held pending, prepare succeeded. A three-note 450 ms sequence scheduled 12 oscillators at zero. After 20 wall-clock ticks of 100 ms, none remained connected before resume. The one-shot error has no recovery signal. This is a simulation of interruption.

Distinguish requested, running and failed states. Start timed playback only when running, invalidate pending work on stop, mute, hide or replacement, and clear recovered errors. Test pending, rejected and late success paths. This prevents silent expiry while keeping the running input path synchronous.

### F06 · P2 · A modifier change can strand a piano shortcut

**Keyboard input** · Small effort · Low risk

`packages/ui-kit/src/elements/kit-model.js:13` · `packages/ui-kit/src/elements/kit-elements.js:210–218,246–254` · `packages/platform/src/kit-audio.js:80–108`

On the focused piano press semicolon, press Shift, release semicolon, release Shift. MIDI 76 started, the release lookup used a colon, the key stayed lit and the next semicolon supplied only the missing off. Synthesis has a finite stop. Remember the chosen logical binding by physical code until release, with fallback for missing codes and cleanup on blur. Cover modified punctuation and ordinary letters to restore reliable retriggering.

### F07 · P2 · Impossible history can restore after Back

**Core session** · Medium effort · Medium compatibility risk

`packages/core/src/session.ts:27–66,102–119` · `packages/core/src/lesson-session.js:28–58` · `packages/core/test/progress.test.mjs:6–23`

In a synthetic Pilot 01 snapshot, complete the introduction, controls and pitch task, then go back twice. Removing only the introduction from completed IDs still restored with later credit intact. Required predecessors are checked only before the current cursor. Validate predecessors through the furthest evidenced position, allowing optional omissions and legitimate backtracking. Test both modified and untouched round trips. This rejects inconsistent evidence before reuse or import. No spontaneous corruption was shown.

### F08 · P2 · Reload can repair a broken isolation test

**Application QA** · Small effort · Low risk

`scripts/test-browser.mjs:270,301,328,521–543,565–570`

The init script seeds missing legacy keys on every document. In a synthetic map, removing the study fixture and rerunning the initializer restored all four keys and passed equality. A deletion before reload could be missed. No deletion was observed in Nota. Seed the context once, compare before and after reload, and prove the assertion fails on removal. Keep the independent research export check. This makes the preservation test trustworthy.

### F09 · P2 · Three focused accessibility scans only log results

**Storybook QA** · Small effort · Low risk

`scripts/test-storybook.mjs:663–676` · `.storybook/preview.tsx:91–94` · `scripts/test-browser.mjs:181–190,249,264`

All six scans were clean. The focused command asserts two Select variants and Course Tile only. Button, Piano and Guided Practice results are logged. The addon and index runner provide separate coverage. Assert all six independent results with rule IDs and targets, then include failure and focus states. This makes new violations fail the focused command.

### F10 · P2 · Public package boundaries are only partly enforced

**Platform, kit and boundary checker** · Small effort · Low risk

`docs/architecture/MODULE_CONTRACTS.md:3–7` · `scripts/check-boundaries.mjs:6–14,89–119` · `packages/platform/src/kit-audio.js:1` · `packages/platform/src/integrations/expansion-progress.js:1–3` · `.storybook/preview.tsx:4–5` · `packages/core/package.json:5–13`

The active synth reaches the core file by relative path despite an exported music entry. Storybook takes the theme by source path. Relative imports are resolved and checked for layer direction, but these legal directions bypass export checks. Deferred expansion also depends on private exercise and session files. Moving a private file can silently become a cross-package change.

Use the existing music and theme exports where supported, test a forbidden relative cross-package import, and enumerate narrow fixture or recovery exceptions. Keep tests able to inspect internals. This makes private refactoring safer without exposing the entire core.

### F11 · P2 · Storybook tooling has two moderate dependency findings

**Development dependency tree** · Small to medium effort · Medium tooling risk

`package-lock.json:884–900,2190–2210,3081–3100,3558–3575` · `package.json:30–44`

Full npm audit identified `glob@13.0.7` and `minimatch@10.2.6` via the Storybook React docgen plugin. The production-only audit returned zero. [Baseline](BASELINE.md) records all four advisory IDs. These concern pattern matching and resource use in tooling. No reachable learner incident was established. Review a compatible parent or lockfile update separately and rerun clean install, both builds and both story suites. This reduces tooling exposure while checking story discovery and generated documentation.

## 3. Address when the relevant capability changes

### F12 · P2 · The release check cannot prove historical immutability

**Publication tooling, before the next edition** · Medium effort · Low risk

`scripts/check-content.mjs:56–88` · `packages/core/src/release-schema.js:44–71,90–105` · `packages/core/test/content.test.mjs:11–19,53–63` · `apps/web/src/catalog.ts:7–10` · `apps/web/src/main.tsx:204`

An in-memory input substitution bumped lesson 01 to 1.0.1, matched the manifest and new digest, dropped the old digest and kept release 1.0.0. The publication script accepted it. Today's separate course snapshot test would catch the catalog change. Also, adding `alternateInstrument` to compatible lesson 06 passed the reader without altering lesson hashes. No drift was found in the actual release.

Compare all previously published ledger entries with the review base during publication and review edition version and approved manifest flags alongside content. Keep shallow builds self-contained. This protects old attribution and control approvals when the current snapshot is deliberately updated.

### F13 · P2 · Theory summaries lose written degree spelling

**Playground, before extending theory** · Medium effort · Medium notation risk

`apps/web/src/playground.tsx:122–124,157–170` · `packages/core/src/patterns.js:15–29` · `packages/ui-kit/src/elements/kit-i18n.js:133–141` · `packages/core/src/curriculum-music.js:58–90` · `curriculum/content/pilot.json:744`

Replaying the calculation with default letter names gives F major with A♯, C♯ major with F, and “Minor third” with C–D♯. Pitch and audio are correct. A theory label can imply the wrong written interval. The Pilot explicitly discusses sharp keyboard names. With product approval, use degree-aware spelling through a supported core export for summaries, then format notation. Test all roots, octave rollover and tritone conventions. Keep generic key labels, MIDI, curriculum and grading unchanged.

### F14 · P2 · Localized triad comparison distorts equal fifths

**TheoryExplainer, before using the quality scene** · Medium effort · Medium visual risk

`packages/ui-kit/src/elements/kit-explainer.js:62–69,96–102,131` · `packages/ui-kit/src/theory/TheoryExplainer.stories.tsx:20–30`

At 1440 × 900 in the built Scene Catalog, quality step 3, the two seven-semitone spans measured 385/385 SVG units in English letters, 560/462 in Spanish solfege and 658/560 in Russian solfege. The Russian right endpoint at x=1117.5 exceeds the 1000-wide viewBox. Each side adjusts units for labels and the outer SVG ignores returned widths. Use one shared scale and derive starts, divider and viewport together. Assert equal spans and visible labels across locales and notations. This protects the intended comparison. The current Pilot does not use this scene.

### F15 · P2 · Interface messages have competing owners

**Locale and stories, before expanding localized blocks** · Medium effort · Low risk

`apps/web/src/i18n.ts:48–60,69–86` · `packages/ui-kit/src/elements/kit-i18n.js:59,104–112` · `packages/ui-kit/src/learning/BlockExample.tsx:19–36,44–51` · `packages/ui-kit/src/learning/GuidedPractice.stories.tsx:42,97–105` · `packages/ui-kit/src/learning/LearningBlock.tsx:116–129` · `apps/web/src/lesson-page.tsx:45–48`

“Check answer” has different Russian and Spanish variants in shell and kit. English source doubles as a lookup key. The finite-retry limit and lesson/preview placeholders fall through to English in the app translator while a Russian specimen supplies them. Spanish selects the English guided specimen. The recovery heading also omits the English tag used on the ordinary lesson title. Finite retries are draft-only.

Give shared UI messages stable typed IDs and one formatter per concept. Use the same formatter in examples, explicitly tag fallback text and exercise language switches during errors. Keep approved authored overlays independent. This reduces silent misses and makes the catalog representative.

### F16 · P2 · Disabling a range mid-drag still permits changes

**Tactile controls, before dynamic disabling** · Small effort · Medium gesture risk

`packages/ui-kit/src/elements/kit-elements.js:126–165,174–179` · `packages/ui-kit/src/primitives/TactileControls.tsx:144–162`

An isolated knob starting at 60 emitted 70 after moving up 24 px. Disable it, move up another 24 px and release. It emitted input and change at 80. Only pointer-down and keyboard entry check disabled. End capture on disable and suppress further edits. Specify whether the last enabled value commits once and test cancel, lost capture, blur and disconnect. This keeps disabled state truthful without changing drag or detent response. No active host was shown to disable mid-drag.

### F17 · P2 · Timed notes can collapse under main-thread stalls

**Transport, before rhythm or longer sequences** · Medium to large effort · High timing risk

`packages/platform/src/audio.ts:93–109` · `packages/platform/src/kit-audio.js:80–105,141–149,170–179` · `apps/web/src/playground.tsx:132–135` · `packages/ui-kit/src/elements/kit-explainer.js:209–229` · `packages/ui-kit/src/elements/kit-learning.js:34–55,77–85`

A warmed Chromium service requested three notes with 330 ms duration and 380 ms spacing. First-partial start calls arrived at 4/390/771 ms. Introducing a deliberate 920 ms busy loop gave 0/965/966 ms and audio-clock offsets 0/679/679 ms. The last two attacks coincided. This stress case demonstrates timer dependence, with no inference about typical acoustic latency.

Schedule timed attacks and releases against a common audio epoch. Keep immediate held notes separate. Provide cancellation of scheduled voices and beats, synchronize highlights and use bounded lookahead for long streams. Verify stop, restart, hide, rapid replacement and graph parity. This preserves interval spacing when the UI is busy.

### F18 · P2 · Saving one change scales with the entire history

**Learner repository and React projection, before large histories** · Small benchmark, large migration · High migration risk

`packages/platform/src/learner.ts:31–38,114–143,182–214` · `apps/web/src/main.tsx:124–137` · `apps/web/src/lesson-page.tsx:99–123`

Each commit reads and writes the entire learner. The shell copies the historical attempt map on save. Preferences also touch the full record. At 0, 1,000 and 10,000 synthetic historical attempts two browser runs had median save costs of 3.6/8.8/103.8 and 9.5/60.5/311.4 ms. See [measurement limits](BASELINE.md). Queue growth is plausible. Pilot degradation was not established.

Benchmark representative devices and queue depth before changing stores. If material, separate immutable attempts and scoped cursors while retaining a single atomic transaction, first credit and reversible migration. Avoid copying unrelated attempts into every view update. This bounds write work without pruning evidence.

### F19 · P2 · Local identity and revision rules cannot safely merge offline branches

**Future accounts only, before synchronization** · Large effort · High data risk

`packages/core/src/session.ts:23–25` · `packages/platform/src/learner.ts:5–7,31–45,126–134,157–162` · `packages/platform/src/integrations/learner-merge.js:166–185,229–256` · `supabase/migrations/20261130000100_learner_state.sql:55–64,77–91,211–262,274–296`

Two devices restoring the same run and submitting different answers at the same block and ordinal derive the same ID. Immutability correctly rejects replacement locally. The older RPC accepts a different version/records envelope with a 2 MiB limit. No sync is active. This is a design constraint inferred from the contracts.

Before enablement define a versioned adapter, replay-safe submission identities preserving old tuples, explicit cursor and first-credit reconciliation, preference edits and a project/user-scoped pending journal. Test two users, divergent devices, replays, oversized histories, logout and interrupted import on disposable infrastructure. This preserves both attempts and prevents implicit account mixing.

### F20 · P3 · Unchanged highlights rewrite the instrument

**UI performance, next instrument work** · Small effort · Medium stale-label risk

`apps/web/src/playground.tsx:119–124,176–178` · `packages/ui-kit/src/instruments/Instrument.tsx:75–77` · `packages/ui-kit/src/elements/kit-elements.js:188–208`

Opening Preferences in free play generated 61 piano or 156 guitar subtree mutation records. New arrays trigger full label and ARIA synchronization. Repeated identical highlights cost a median 0.275/0.722 ms synchronously in isolated batches excluding layout and paint. Skip equivalent normalized highlight sets and match modes if revisiting this path. Test genuine locale, disabled and selection changes. This avoids redundant work. No perceptible delay was established.

### F21 · P3 · A host voice can be mistaken for a preview

**Audio contract, next transport change** · Small effort · Low risk

`packages/platform/src/audio.ts:14–25` · `packages/platform/src/kit-audio.js:141–149,216–221` · `packages/ui-kit/src/elements/kit-elements.js:12,213`

A mock held voice named `preview-owner` lost all connected oscillators on `stopPreview()`. The public ID is an unrestricted string and the engine checks a prefix. Current kit IDs begin with `nk-`. Separate internal preview ownership and test arbitrary external IDs to keep future hosts' held voices alive.

### F22 · P3 · Preview tempo can disagree with the active round

**RhythmPad, next Rhythm change** · Small effort · Low risk

`packages/ui-kit/src/elements/kit-learning.js:7–9,18,34–38,61` · `packages/ui-kit/src/instruments/RhythmPad.tsx:43–45` · `packages/ui-kit/src/instruments/RhythmPad.stories.tsx:29–40,60–69`

Changing the running Practice Round tempo attribute from 90 to 120 displayed 120 while the active period stayed 666.67 ms. Keep the active BPM visible until restart, and test mid-round prop changes. This keeps the readout consistent with the existing fixed-tempo round.

### F23 · P3 · Exhausted draft exercises leave Hint enabled

**Authoring, next draft editor change** · Small effort · Low risk

`packages/ui-kit/src/learning/LearningBlock.tsx:118–128` · `packages/core/src/exercise-engine.js:11,29–30,45–47` · `packages/core/src/release-schema.js:65–71`

A one-attempt draft of lesson 02 accepted a blank submission. Hint remained enabled by the view predicate while the engine rejected the action. Include the existing lock in Hint availability and test exhaustion and restart. This removes a no-op without changing the Pilot's unlimited retries.

### F24 · P3 · Documentation and a test-only helper misstate live behavior

**Repository guidance and QA, next maintenance pass** · Small effort · Low risk

`docs/design-system/VERCEL_STORYBOOK.md:34` · `.storybook/main.ts:1–7` · `.storybook/preview.tsx:4–5,21–39` · `docs/architecture/DATA_MODEL.md:23` · `apps/web/src/main.tsx:149–156,197–204` · `packages/ui-kit/src/elements/kit-model.js:23–26` · `packages/ui-kit/test/kit-model.test.mjs:42–47` · `packages/ui-kit/src/theme/instrument-viewport.css:1–16`

Deployment guidance still describes removed localization and storage redirects. Preview uses explicit providers. Resume means the first started, uncredited revision in course order. In-progress repeats retain completed status and reopen via their own link. The `hitSize` helper has only test callers while CSS owns geometry. Correct these descriptions, add rendered target checks in both pointer modes and retire the helper if still unconsumed. This prevents reintroducing a bridge or mistaking formula tests for rendered evidence.
