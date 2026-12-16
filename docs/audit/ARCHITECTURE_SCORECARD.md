# Nota architecture scorecard

**Ready after targeted remediation** at `48dac9d48d47464e0245fb860b9ad0eeb4083f04`. The decision rests on three demonstrated failures. No aggregate score can offset a learner blocked from opening lessons or entering notes.

[Audit](TECHNICAL_AUDIT.md) · [Measured baseline](BASELINE.md) · [Finding IDs and source lines](FINDINGS.md) · [Plan](REMEDIATION_PLAN.md)

**Retain** means the current owner and design are justified. **Repair** marks a current failure. **Strengthen** marks bounded follow-up. **Conditional** means readiness depends on a future product or deployment decision. Confidence is high for reproduced behavior and aligned source, medium for partial or simulated coverage and low where the target environment was unavailable.

| Area | Judgment | Strongest evidence | Constraint or weakness | Confidence |
| --- | --- | --- | --- | --- |
| Modular monolith | Retain | Four workspaces, one learner entry, 153 files checked, no cycles detected | Relative cross-package paths bypass some exports, F10 | High |
| Runtime ownership and code quality | Strengthen | Pure core, service ports, one state owner per run and one canonical instrument set | Unchecked JS and shallow storage casts make some TypeScript guarantees conditional, F01 | High |
| UI composition and materials | Retain | Both hosts use the same kit, 12 tags rendered, reference drag, fader and motion checks passed | Mid-drag disabling and redundant highlights, F16/F20 | High for Chromium |
| Instrument accessibility | Repair | Named native buttons, roving focus, matched Space and touch pairs, measured coarse targets | Click-only input yields no note, modified punctuation can strand a key, F03/F06 | High for events, medium for assistive impact |
| Music and grading | Retain | 1,016,775 note arrays, 1,330 voicings, all fret positions and all Pilot choices agreed | Contextual spelling and localized comparison geometry, F13/F14 | High within tested domain |
| Sound generation and cleanup | Retain | Identical synthesis source, pinned graph fixtures, shared lazy context and stable listener counts | Prefix-based preview ownership, F21. Listening remains open | High for graph, low for perception |
| Audio activation and timing | Repair | First direct touch silently dropped on both instruments, pending resume and timing stress reproduced | F02/F05 now, F17 before time-sensitive sequencing, F22 in the preview | High for emulated behavior, medium for devices |
| Content and releases | Retain | Deep equality with original export, 10 ledger matches, 94 blocks, 35 exercises | History across future releases needs a base comparison, F12 | High |
| Sessions and policy | Strengthen | Two independent full-course runs, per-revision evidence and sticky first credit | Backtracking validation gap F07, draft-only Hint F23. Cross-course policy unapproved | High for Pilot |
| Local persistence | Repair | Atomic transaction and two-tab contention work correctly | One malformed cursor blocks startup, false credit, failed-save visibility and growing writes, F01/F04/F18 | High for correctness, medium for scale |
| Account readiness | Conditional | Dormant SDK, scoped journals, identity guards, own-row SQL and revision checks | Different document model, offline ID collisions and old RPC size cap, F19 | High for incompatibility, low for hosted state |
| Research recovery | Retain | Separate local-key reader, raw fallback and unchanged stores after export | Original origin and profile required. One broader preservation test can mask deletions, F08 | High for local fixtures |
| Initial load and runtime | Strengthen | Measured byte composition, route probes and 100 transitions with stable DOM counts | Eager routes, modest heap increase, no representative field latency, F18/F20 | Medium |
| Localization | Strengthen | Independent language and spelling contexts, explicit course overlays, measured glyph fallback | Shared UI copy varies by host, F15. Solfege can distort the quality scene, F14 | High for sampled states |
| Security and dependencies | Strengthen | No known production npm reports, no account startup or SDK in learner map | Two moderate dev packages, F11. No provider configuration attestation | Medium |
| Delivery and isolation | Conditional | Separate builds, local publish refusal, archived bookmark and same-origin resume | Live asset protection and account continuity require release confirmation | High locally, low remotely |
| Test quality | Strengthen | 125 cases, 11 application and 15 focused story scenarios, 86 indexed stories | Only 29 custom play entries. Browser failures and cross-engine behavior underrepresented, F04/F08/F09 | High for suite scope |
| Repository hygiene | Retain | Single lockfile, archived tag verified, two tracked HTML inputs, no retired host dependency | Superseded deployment explanation and test-only sizing helper, F24 | High |
| Desktop | Conditional | Source exports, local assets and injectable service contracts | Packaged origins, reload, storage, authentication and sound untested in native WebViews | Medium for portability, low for runtime acceptance |

## Decision boundaries

Proceed with Student Workspace once storage recovery, first-touch readiness and click-only input pass their acceptance checks. Run the adjacent reliability fixes in the same areas where practical. Independent approvals for deployment protection, data continuity and physical sound and touch still apply. Desktop, account sync and advanced learning policy can remain deferred.
