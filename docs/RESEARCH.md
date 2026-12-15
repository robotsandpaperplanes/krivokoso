# Original Pilot research recovery

Use `/research.html` on the **same origin and browser profile** that ran the original Pilot. The study record lives in localStorage. A preview deployment, another subdomain, another port, or a downloaded file cannot see a different origin's storage.

1. Choose **Download Pilot data**. The browser reads only `nota-pilot-course-v1` and creates a local file. No account or network transfer is involved.
2. Keep `nota-pilot-data.json` private. The study collected no participant identifier, but optional text can include personal details. Review it before sharing.
3. If the record is damaged or its format is unsupported, keep `nota-pilot-raw.txt`. It contains the stored string for offline recovery. Do not treat it as a valid research export. A missing record or blocked storage yields a message and no download.

The [reader](../packages/platform/src/integrations/research.js) cannot update, reset or migrate the source. It neither reads nor includes the canonical IndexedDB repository, experimental courses, preferences, or account caches. No new research data is collected. Ordinary learning progress and course completion remain independent. Existing study participants should export on their original device before changing origins or clearing site data.

## Export contract

Version 1 of the JSON export carries `exportVersion`, `exportedAt` (ISO timestamp), the original `version` and `catalogVersion` (both 1), creation and update timestamps, `lastLessonId`, `courseCompletedAt`, `lessons`, `learningSessions`, `feedback`, and `questionnaire`. Existing study fields are retained, including any earlier content revisions. The reader marks an open session with `endedAt: null` as interrupted, leaving its end time unknown. It omits the two current-lesson bookkeeping fields `lastSessionAttempts` and `lastSessionHintUsage` in the downloadable copy.

Lesson records include the content version, session state, snapshot, visit and completion timestamps. `firstAttempts` is keyed by block ID. `attemptHistory` contains submissions with timestamps, including retries. Compare first responses on the diagnostic and final tasks separately from eventual success. `retryCounts`, `hintUsage` and `hintHistory` record additional attempts and hints across visits. Replaying a restored attempt does not create a new submission. See the [original research design](../curriculum/PILOT_COURSE_PROPOSAL.md) and [approval scope](../curriculum/DECISIONS.md#pilot-course-implementation--2026-11-28).

## Optional responses

Both forms stored trimmed strings and a `submittedAt` timestamp. Empty answers are allowed. A skipped form can be absent or null. A later submission replaces the earlier answers for that form.

| Field in `feedback[lessonId]` | Original question | Values |
| --- | --- | --- |
| `difficulty` | How difficult was this lesson? | 1 (Very easy) to 5 (Very hard) |
| `confusing` | What was confusing? | Free text |
| `continue` | Would you continue? | yes, maybe, no |

| Field in `questionnaire` | Original question | Values |
| --- | --- | --- |
| `explain` | Which idea can you now explain to someone else? | Free text |
| `hearingRating` | How useful was hearing examples compared with seeing keys? | 1 (Not useful) to 5 (Very useful) |
| `hearingWhy` | Why did you choose that rating? | Free text |
| `hardest` | Which lesson or exercise was hardest, and why? | Free text |
| `gaps` | Did the gaps between sessions help you remember, make return harder, or neither? | helped, harder, neither, no-gaps |
| `confidence` | How confident are you building a major and a minor triad on a new root? | 1 (Not confident) to 5 (Very confident) |
| `another` | Would you continue with another short course? | yes, maybe, no |
| `anotherWhy` | Why? | Free text |

[Regression tests](../packages/platform/test/pilot-course.test.mjs) compare recovery against an [archival test fixture](../packages/platform/test/pilot-course-fixture.js) generated from the original study adapter at `archive/nota-v1-final`. Only the test fixture exercises study recording and reset on injected memory storage. The production recovery entry has no such actions.
