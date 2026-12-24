# Content authoring

Create lessons as JSON, independently of presentation code. Read the [schema](LESSON_SCHEMA.md), [block catalog](LEARNING_BLOCKS.md), and [exercise contracts](EXERCISE_TYPES.md). The original [curriculum decision register](../curriculum/DECISIONS.md) remains the source for curriculum approval status.

1. Copy a file from [lesson-examples](lesson-examples/). Change the lesson ID, content version, English title, description and objectives. Use `null` for unapproved track, chapter or duration. Record real source references and accurate `provenance.status`; a field value does not grant approval.
2. Add, remove, repeat or reorder blocks. Give every instance a unique block ID. No theory/practice sequence is enforced. Text is plain text, never HTML. Use `details` for progressive disclosure, and MIDI numbers for pitches.
3. Define exercises in `exercises` with matching IDs. Choose exact MIDI sequences or octave-independent pitch-class sets intentionally. Supply instructions, hints, explanatory correct/incorrect feedback and an explicit retry limit (or `null`). Reference the same definition from multiple blocks if desired; states remain independent.
4. Set `completion.requiredBlockIds` to all nonoptional block IDs. To make a block skippable, set `optional: true` and leave its ID out. Use only its registered completion mode. Optional exercise assessment configuration reports results independently of completion; no mastery rule is inferred.
5. Open the Storybook Lesson Playground, upload JSON or paste it in the editor, and choose Validate & preview. Diagnostics include field paths. An invalid edit keeps the last valid preview running. Choose Download JSON to save your current configuration. Restart preview resets answers, attempts and completion.
6. Check wrong answers, hints, retries, correct answers, Previous/Next, optional blocks and completion. Inspect Progress and attempts. Verify required content remains reachable, feedback is meaningful, and both instrument range and answer semantics match the prompt.

Run `npm run storybook` and open [Learning Blocks → Lesson Playground](http://localhost:6006/?path=/story/06-learning-blocks-lesson-playground--editor). The editor uses the same Lesson Engine, Learning Block and Audio Service as the app. Only a valid replacement restarts the preview. Progress stays in memory. Download edits before leaving. Each run records block completion, assessment, hints and attempts independently of learner storage.

## Validate or materialize a lesson

```sh
npm run validate:lesson -- docs/lesson-examples/*.json
node scripts/validate-lesson.mjs --example ID --seed review --json > draft.json
node scripts/validate-lesson.mjs --seed review --json input.json > playable.json
```

Replace ID with an ID from the [experimental catalog](../curriculum/unpublished/expansion-content.js) or [recovered catalog](../curriculum/unpublished/student.json). Use a fixed seed for reproducible generated questions. The CLI also accepts standard input with `-`. Open the validated JSON in Storybook. The per-lesson check does not establish catalog membership or prerequisite availability. Keep experimental prerequisites in their [fixture](../curriculum/unpublished/student-session.js). Run `npm test` to verify the unpublished catalogs and generated sets.

## Authoring experimental expansion lessons

Add lessons to the shared [expansion catalog](../curriculum/unpublished/expansion-content.js). Use the [curriculum progression](../curriculum/EXPANSION.md) to choose the roots, structures and inversions a lesson can draw from. Give generated sets stable IDs and reserve fixed exercises for demonstrations and controlled assessment. The [exercise contracts](EXERCISE_TYPES.md) describe the expansion configuration. For Playground testing, provide a concrete fixed lesson or export a materialized seed's lesson definition; the Playground accepts schema-v1 exercises.

Set `component: "explainer"` on interactive demonstrations to show a spelled example at proportional semitone distances. For example, `intervalStructure: {root: 60, intervals: [3, 3], labels: ["C", "E♭", "G♭"]}` shows a C diminished triad. A listening question uses a choice exercise with `audio` to keep its stimulus available while the learner selects an answer. To provide a pitch reference, add `referenceAudio` with a single root pitch in a separate register when appropriate. Keep listening labels focused on the response and leave pitch diagrams for guided demonstrations.

## Maintaining the reference snapshots

Runtime fixture adapters live in `curriculum/unpublished/lesson-content.js` to preserve links to recovered legacy wording. Files in `docs/lesson-examples` are authoring snapshots, not a second runtime catalog. After intentionally changing a fixture, regenerate its snapshots from the root:

```sh
node --input-type=module -e "import {writeFile} from 'node:fs/promises'; import {lessonTemplates,validationLessons} from './curriculum/unpublished/lesson-content.js'; for(const l of [...lessonTemplates,...validationLessons]) await writeFile('docs/lesson-examples/'+l.id+'.json',JSON.stringify(l,null,2)+'\n');"
npm run check
npm test
npm run build
```

Changes introducing a new capability require a typed contract, validator, block implementation/registry entry, documentation and meaningful rule tests. Content authors using existing capabilities need only JSON. Do not mark fixture content approved or expand the curriculum as part of implementation maintenance.

## Reviewing the unpublished candidates

Open **06 Learning Blocks → Curriculum Review → Candidates** in protected Storybook. Select Intervals or Rhythm & Time, then choose any lesson. Use the language toolbar to change between the two authored versions. The preview runs the Learning Engine and canonical blocks in memory. It retains each lesson’s run while the reviewer switches courses. Reloading clears those runs.

Keep the English and Russian candidate JSON arrays in the same lesson order under [unpublished/candidates](../curriculum/unpublished/candidates). Translate prose and choice labels while retaining stable choice IDs, MIDI, rhythm settings and completion rules. Correct spelling is explicit in the authored text and diagram labels when a keyboard cannot disambiguate enharmonic equivalents. See the [candidate map](../curriculum/CANDIDATE_MAP.md) and [Rhythm block contract](LESSON_SCHEMA.md).

## Publishing a content release

Use Node.js 22.12 or newer, run `npm ci` at the repository root, and review the [release contract](architecture/CONTENT_SCHEMA.md). The current ten-lesson Pilot is the approved research sequence. Keep new work in an isolated test catalog until its course membership and publication are approved.

1. Prepare a schema-v1 lesson as above. Pick a stable lowercase hyphenated route ID and a `major.minor.patch` content revision. Keep exercise IDs, block references, MIDI, required blocks, retry and feedback consistent. The Pilot profile uses unlimited retries. Preview the JSON in the Playground. Record the actual source and approval decision.
2. To rehearse with existing approved content, edit only the ID arrays in [pilot-addition.json](../scripts/fixtures/pilot-addition.json). The committed example starts with lesson 04 and adds lesson 02. Run `npm run build:vercel` then `npm run test:browser`. The [test builder](../scripts/build-test-catalog.mjs) validates both memberships, selects the corresponding JSON records in authored order and builds the expanded catalog in a temporary directory. The test opens lesson 02, rejects the wrong octave and order, completes the lesson and verifies one of two credits. Its assertions target this example. The production build has no test-mode routes or fixture imports.
3. For an approved edition, place the reviewed lesson in `curriculum/content/pilot.json` in course order. Include it once on the corresponding advisory day. Add the same ordered ID and revision to `release.json`. Set the new release version and approval sources. Set classification to `approved` and status to `published` only with authorization. Leave the research Pilot fixed at ten lessons unless its protocol changes. A different course requires a separate release and host selection.
4. Update `locales.json` to the same course and release after reviewing compatibility. Include only existing approved metadata. Omit an unavailable Russian lesson title for the English fallback. Grading keys, notes and prose belong in the authored lesson. Keep existing typography and independent notation settings.
5. For any change to an already published lesson, increment its content revision in both files. Run `npm run check:content -- --record-new` and review the new entries in `revisions.json`. The command never replaces an existing digest. Keep historical entries. Run `npm run check:content` without flags to verify the result. Fix the cited source property on any error. Never reuse an earlier version to restore incompatible sessions.
   Compare the edition with its checked-out review base using `npm run check:content -- --against origin/main`. This checks every prior digest and requires an edition increment for changes to published content, overlays or manifest flags. The standard build keeps its independent checks for shallow checkouts.
6. Run `npm run check`, `npm test`, `npm run build:vercel` and `npm run test:browser`. Run the [Storybook checks](design-system/CONTRIBUTING.md) and inspect the deployed preview before requesting publication approval. Review any intentionally changed regression snapshots against their original evidence. Commit the reviewed JSON together and use the normal pull request process. The application loads the built release on the next deployment.

Storybook reads the same Pilot JSON. Use the [study recovery utility](RESEARCH.md) for earlier questionnaires and feedback. The learner app stores independent evidence.
