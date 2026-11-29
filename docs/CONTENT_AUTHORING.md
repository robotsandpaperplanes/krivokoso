# Content authoring

Create lessons as JSON, independently of presentation code. Read the [schema](LESSON_SCHEMA.md), [block catalog](LEARNING_BLOCKS.md), and [exercise contracts](EXERCISE_TYPES.md). The original [curriculum decision register](../curriculum/DECISIONS.md) remains the source for curriculum approval status.

1. Copy a file from [lesson-examples](lesson-examples/). Change the lesson ID, content version, English title, description and objectives. Use `null` for unapproved track, chapter or duration. Record real source references and accurate `provenance.status`; a field value does not grant approval.
2. Add, remove, repeat or reorder blocks. Give every instance a unique block ID. No theory/practice sequence is enforced. Text is plain text, never HTML. Use `details` for progressive disclosure, and MIDI numbers for pitches.
3. Define exercises in `exercises` with matching IDs. Choose exact MIDI sequences or octave-independent pitch-class sets intentionally. Supply instructions, hints, explanatory correct/incorrect feedback and an explicit retry limit (or `null`). Reference the same definition from multiple blocks if desired; states remain independent.
4. Set `completion.requiredBlockIds` to all nonoptional block IDs. To make a block skippable, set `optional: true` and leave its ID out. Use only its registered completion mode. Optional exercise assessment configuration reports results independently of completion; no mastery rule is inferred.
5. Open `/playground`, upload JSON or paste it in the editor, and choose Validate & preview. Diagnostics include field paths. An invalid edit keeps the last valid preview running. Choose Download JSON to save your current configuration. Restart preview resets answers, attempts and completion.
6. Check wrong answers, hints, retries, correct answers, Previous/Next, optional blocks and completion. Inspect Learning Engine progress events. Verify required content remains reachable, feedback is meaningful, and both instrument range and answer semantics match the prompt.

A new JSON lesson using supported types needs no renderer or UI Kit code changes. The Playground can load standalone files. A host application can load JSON and call `new LessonRenderer(host, definition, {learningEngine, knownLessonIds})`; dispose the previous renderer with `destroy()` when switching definitions. A production loader must supply its catalog's prerequisite IDs. Rendering does not authorize or enforce prerequisites; the course host must resolve availability before choosing a lesson to display. Student Preview demonstrates a temporary host adapter for this boundary.

Only one generic lesson is mounted per preview. The renderer owns session state and audio lifecycle; it reports snapshots through `reportProgress`. It does not write legacy or shared preferences/progress, grant mastery, migrate storage, or schedule cooldowns. The existing `/lesson` and `/` keep their original controllers and content. UI controls still use their existing saved localization; English fixture copy remains English by design.

## Adding a Student Preview lesson

The new runtime catalog is [student-content.js](../ui/src/student-content.js). Its `studentCatalog` export contains `catalogVersion: 1`, source status, `groups` and `lessons`. Each group has a unique `id`, a `title` and a nonempty `lessonIds` list. Every lesson belongs to exactly one group. Each record in `lessons` uses schema v1; content is independent of the reference adapters and renderer.

Add a lesson definition and its group membership, record real provenance, and reference prerequisite IDs from the same catalog. The preview validates the complete catalog and rejects missing references and prerequisite cycles before mounting. No changes to renderer, blocks or application controller are needed when using supported capabilities. Run the root checks/build and smoke-test the added lesson. The build embeds the catalog in `nota-student.html`.

`StudentPreviewSession` owns temporary availability and retained `LessonSession` instances. The generic renderer accepts `{session, learner: true, onRestart, onFinish, muted}` for this host. Learner presentation uses the same blocks, suppresses developer type labels and uses learner-facing navigation. Default documentation presentation remains unchanged. A supplied session must match the lesson ID and content version. The host destroys the outgoing renderer to cancel playback and retains lesson session data and the visit's Sound setting. Optional `muted` defaults to `false` and applies before the initial controls render.

Completion credit opens the fixture prerequisites during this visit and survives restarting/repeating a lesson. Answers, attempts, hint use and position survive switching lessons; reload resets all preview progress. This catalog and fixture do not settle production course taxonomy, mastery, storage or migration rules.

## Authoring experimental expansion lessons

Add lessons to the shared [expansion catalog](../ui/src/expansion-content.js). Use the [curriculum progression](../curriculum/EXPANSION.md) to choose the roots, structures and inversions a lesson can draw from. Give generated sets stable IDs and reserve fixed exercises for demonstrations and controlled assessment. The [exercise contracts](EXERCISE_TYPES.md) describe the expansion configuration. For Playground testing, provide a concrete fixed lesson or export a materialized seed's lesson definition; the Playground accepts schema-v1 exercises.

Set `component: "explainer"` on interactive demonstrations to show a spelled example at proportional semitone distances. For example, `intervalStructure: {root: 60, intervals: [3, 3], labels: ["C", "E♭", "G♭"]}` shows a C diminished triad. A listening question uses a choice exercise with `audio` to keep its stimulus available while the learner selects an answer. To provide a pitch reference, add `referenceAudio` with a single root pitch in a separate register when appropriate. Keep listening labels focused on the response and leave pitch diagrams for guided demonstrations.

## Maintaining the reference snapshots

Runtime fixture adapters live in `ui/src/lesson-content.js` to preserve links to recovered legacy wording. Files in `docs/lesson-examples` are authoring snapshots, not a second runtime catalog. After intentionally changing a fixture, regenerate its snapshots from the root:

```sh
node --input-type=module -e "import {writeFile} from 'node:fs/promises'; import {lessonTemplates,validationLessons} from './ui/src/lesson-content.js'; for(const l of [...lessonTemplates,...validationLessons]) await writeFile('docs/lesson-examples/'+l.id+'.json',JSON.stringify(l,null,2)+'\n');"
npm run check
npm test
npm run build
```

Changes introducing a new capability require a typed contract, validator, block implementation/registry entry, documentation and meaningful rule tests. Content authors using existing capabilities need only JSON. Do not mark fixture content approved or expand the curriculum as part of implementation maintenance.
