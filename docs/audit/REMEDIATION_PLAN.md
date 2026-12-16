# Remediation plan

**Decision — Ready after targeted remediation.** Retain the existing architecture. This is a recommended sequence for future review. No repair or configuration change is included in the audit.

[Findings and estimates](FINDINGS.md) · [Baseline commands](BASELINE.md) · [Technical reasoning](TECHNICAL_AUDIT.md) · [Scorecard](ARCHITECTURE_SCORECARD.md)

## 1. Must fix before further product development

Three focused changes address the demonstrated P1 failures. Start with failing tests. Storage can proceed independently of audio and input. Coordinate the latter two at the shared note-event boundary.

| Order and owner | Change | Acceptance evidence |
| --- | --- | --- |
| 1 · Platform and web · F01 | Validate stored evidence, protect unsupported originals and isolate broken records before projecting progress. | A dangling reference leaves healthy routes usable. Null credit and invalid revisions never count or advance. Healthy history survives, including repeat credit from an older run. Unknown versions remain recoverable without automatic reset. Test both repositories and real IndexedDB. |
| 2 · Audio and web · F02 | Make first-use unlock explicit when the browser requires it. Pair pending-resume handling from F05 with this work. | Fresh direct entry to piano and guitar works on the first eligible gesture or communicates that enablement is required. No silent false readiness, stale attack after release or delayed playback after navigation. Running input still attacks immediately. Check mouse, keyboard, touch and feedback-off. |
| 3 · UI Kit and QA · F03 | Handle click-only activation at the canonical instrument boundary. | Each input produces exactly one selection and a matched release. No double note from ordinary click synthesis, no disabled action and no stuck voice on unmount. Verify click-only, Space, Enter, shortcuts, pointer glide, cancel and representative assistive input. |

**Exit decision.** Reproduce each failure on the audit SHA, pass the corresponding regression on the fix, and rerun the root checks, builds and browser suites. Require same-origin archived restore for persistence changes. Preserve event ordering, cue rate, held-note behavior and reference measurements. If those checks fail, isolate the affected fix for further review. No general package reorganization is necessary.

## 2. Worth fixing before Student Workspace

| Sequence | Owner and IDs | Completion criteria |
| --- | --- | --- |
| A | Web and core · F04, F07 | A failed save remains visible across routes. Delayed failures, retry, conflict and Finish have explicit outcomes. Two tabs cannot overwrite one another. Valid Back, optional skips and repeats restore. Impossible histories fail safely. |
| B | Audio and kit · F05, F06 | Pending, rejected, interrupted and recovered contexts have deterministic behavior. A modifier change during a punctuation shortcut releases exactly once and permits retrigger. |
| C | QA · F08, F09 | Seed legacy values once. A deliberately removed fixture fails the check. All six focused axe results are asserted with actionable output. Add error-state and keyboard focus cases to the browser matrix. |
| D | Integration · F10, F11 | Move supported consumers to public imports, test the rule and document narrow exceptions. Review tooling updates independently. Rerun npm audits, clean install, builds, story discovery and interaction checks. |

These changes can be reviewed separately. F05 is most economical alongside F02. Avoid combining lockfile churn with behavioral fixes. Run WebKit and Firefox interaction smoke checks when available. Isolate Chromium-only font instrumentation from that matrix.

## 3. Can be addressed during future feature development

Use the feature trigger to determine when work becomes relevant. An inactive feature does not block current guest development.

| Trigger | Findings | Evidence required before enabling it |
| --- | --- | --- |
| Next published edition | F12 | Base-to-candidate ledger comparison, preservation of all prior hashes and explicit approval of changed flags, version and metadata. |
| Expanded theory and translations | F13–F15 | Approved degree naming for all roots, equal and visible comparison spans, coherent interface IDs and correct fallback metadata in English, Russian and Spanish with both notations. Keep authored translations under separate review. |
| Dynamic controls and instrument performance | F16, F20 | Disable during capture stops edits. Equivalent highlights avoid redundant work without stale language, focus, labels or state. Profile before broad optimization. |
| Rhythm or transport changes | F17, F21, F22 | Stress timed playback, late cancellation, restart and background return. A held host voice survives preview replacement. Round display matches the active period. Compare timbres and cues to the archive. |
| Sustained history growth | F18 | Benchmark realistic learner histories and queue depth. Only migrate if material. Demonstrate rollback, atomic failure recovery and identical historical evidence before changing layout. |
| Account enablement | F19 | Versioned mapping and replay-safe operations. Demonstrate two devices submitting from one cursor, two users in one profile, explicit consent, rejected writes, logout, offline replay and interrupted migration in a disposable environment. Verify actual access policies independently. |
| Draft tooling and maintenance | F23, F24 | A locked draft offers no ineffective hint. Correct deployment and resume descriptions. Replace test-only sizing claims with rendered bounds checks. |

When a second course is approved, settle identifier scope and credit sharing before combining releases. Derive future eligibility consistently for navigation and direct entry. Define evidence for timing, recommendations or mastery only after educational approval. When desktop work starts, verify the packaged origin, offline reload, profile persistence, authentication, downloads and audio on both native WebViews before adding native adapters.

## 4. Not worth changing

- Keep the modular monolith, React composition, private Web Components, shared CSS order, pure core and browser service boundaries. The observed failures have local fixes.
- Keep drag coefficients, detents, switch and fader travel, control animations, sound cues, instrument geometry, synthesis, envelopes, fonts and approved materials. Any proposed product change needs explicit owner approval.
- Keep the Pilot, revision keys, historical attempts, earlier study export, dormant account infrastructure, unpublished examples, research references and `archive/nota-v1-final`. Do not infer learner imports or remove prior evidence.
- Leave Vite's warning visible. A measured experiment around preference loading can follow evidence of startup pain. Avoid replacing Select, splitting time-critical audio or adding global caching solely for a smaller chunk.
- Defer a new router, state framework, general policy engine, native audio backend and filesystem service until a concrete requirement or measurement warrants one.

## Separate production acceptance

Use the [existing rollback guide](../architecture/MIGRATION_PLAN.md) and [release decisions](../IMPLEMENTATION_PLAN.md). Confirm the same learner origin, previous deployment IDs and any pending older account journals or study export needs. Verify provider routes and unauthorized Storybook root, iframe, index and asset requests on production and preview. Obtain product-owner comparisons on physical touch devices and matched listening equipment using the [reference protocol](../design-system/INTERACTION_SOUND.md). Record device and browser, output path, interruptions, first activation and multi-touch observations. Automated evidence is insufficient for those decisions.
