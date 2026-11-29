# Nota UI Kit — migration export

This is a source-preserving export of the local Nota prototype, prepared on 2026-11-27. Start with `/library` for component documentation and `/kit` for the original workshop and `/lesson` for the latest composed lesson room. The original application at `/` is included for completeness; it has an earlier visual system and its own progress storage.

The baseline is the existing working tree at `/Users/js/Projects/nota`, including the implemented lesson-room iteration of 2026-10-25. No source redesign, refactoring, dependency upgrade, new component, or curriculum change was made for migration. There is no commit/tag approval record: this archive preserves the latest available implementation from this conversation, not a newly invented release. Concept images are labeled separately and are not runnable features.

## Setup and launch

Use Node.js **20.11 or newer** (a current LTS is suitable) and npm. The original `package.json` declares `>=20`; build/check scripts use `import.meta.dirname`, which requires Node 20.11+. There are **no npm runtime or development dependencies** and no installation step, API key, `.env`, account, or database setup.

1. Extract the archive into a new project folder.
2. Open that extracted folder as the new Codex project. Keep the relative paths intact.
3. Run from its root:

```sh
npm run dev
```

Open:

- <http://localhost:5173/playground> — structured lesson JSON, five templates and three prototype validation slices.
- <http://localhost:5173/student> — learner preview of the new three-lesson catalog, with visit-local progress and prerequisites.
- <http://localhost:5173/library#block-introduction> — Learning Blocks documentation and reusable previews.
- <http://localhost:5173/library> — consolidated interactive component reference, one page per element.
- <http://localhost:5173/kit> — interactive component workshop.
- <http://localhost:5173/kit#explanation-screen> — information display with eight topics.
- <http://localhost:5173/lesson> — explanation → practice room, piano/guitar, chord checking.
- <http://localhost:5173/> — original four-lesson prototype and practice studio.

Alternative port on macOS/Linux: `PORT=5174 npm run dev`. PowerShell: `$env:PORT=5174; npm run dev`. Stop with Ctrl+C. The development server binds to `127.0.0.1`, not the local network. Source edits require a browser reload; there is no hot reload. Use HTTP for the source pages rather than opening source HTML through `file://`.

## Validation and build

```sh
npm run check
npm test
npm run build
```

The build recreates `dist/`. It includes normal pages (`index.html`, `kit.html`, `library.html`, `lesson.html`, `playground.html`, `student.html`, `src/`, `favicon.svg`) plus standalone `nota.html`, `nota-kit.html`, `nota-lesson.html`, `nota-library.html`, `nota-playground.html` and `nota-student.html`. Keep `nota-lesson.html` adjacent to the library bundle for the canonical room preview. The standalone UI Kit files inline application code, styles, Lora, Noto Music, and their license notices. DM Sans and DM Mono still load from Google Fonts when available. Static hosts can use the corresponding `.html` pages; extensionless routes are development-server aliases and require host rewrite configuration in deployment. The original absolute navigation links in normal pages are preserved.

A freshly regenerated `dist/` is included in this export. Edit the source, not `dist/`. The original project's prior generated build was not copied; it was reproduced with the unchanged build script. See `VALIDATION.md` for results and verification limits.

## Contents

| Location | Purpose |
| --- | --- |
| `src/kit-elements.js`, `kit-model.js` | Basic custom elements, interaction math, instrument layout/pitch helpers |
| `src/kit-learning.js` | Rhythm pad, chord builder, interval meter |
| `src/kit-display.js` | Digital lesson/live-feedback display |
| `src/kit-explainer.js`, `kit-explainer-data.js` | Teaching display, eight localized topics, SVG diagrams and playback timelines |
| `src/kit-audio.js`, `kit-i18n.js`, `kit-app.js` | Web Audio, independent language/notation preferences, workshop wiring |
| `src/kit.css`, `kit-explainer.css` | Shared analog appearance and teaching screen styles |
| `src/lesson-room.js`, `lesson-room.css`, `lesson-app.js`, `lesson.css` | Lesson stages, transitions, task evaluation, composed desktop layout |
| `src/app.js`, `audio.js`, `music.js`, `styles.css` | Original application, retained unchanged |
| `index.html`, `kit.html`, `lesson.html`, `favicon.svg` | Entry points and local favicon |
| `scripts/`, `test/`, `package.json`, `.gitignore` | Dependency-free server/build/check scripts, tests, configuration |
| `DESIGN_SYSTEM.md` | Actual visual principles, tokens, typography, spacing and layouts |
| `COMPONENT_LIBRARY.md` | Implemented components, API, behavior and concept status |
| `INTERFACE-KIT.md` | Existing detailed integration notes, unchanged |
| `UNRESOLVED_ISSUES.md` | Known limits, unimplemented requests and unavailable exports |
| `references/` | Current/historical screenshots and conceptual images, never runtime assets |
| `docs/original/README.original.md` | Original README preserved byte-for-byte |
| `SOURCE_MANIFEST.json` | Original-to-export file mapping and SHA-256 source hashes |
| `DEPENDENCIES.md`, `VALIDATION.md`, `MIGRATION_NOTES.md` | Runtime/resources, validation, migration boundaries |
| `CHECKSUMS.sha256` | Integrity hashes for all payload files except itself |

## Preserved behavior

The kit supports English, Russian and Spanish, independent letter/solfège note naming, PC/touch sizing, held instrument notes, synthesized sound, accessible focus, feedback states and reduced motion. The room initially shows a three-step explanation; its last action reveals the practice display and full-width instrument. Returning keeps selected notes and the explanation step. Changing instruments clears the current attempt. Room completion lasts only for the page session; root-app progress and preference persistence are separate.

Audio starts after a user gesture. Enable the sound control and check device volume if silent. Synthesized voices are included as code; there are no recorded samples. Lora headings and Noto Music notation are available offline. For details on the remaining remote fonts and system fallbacks, see [Dependencies](DEPENDENCIES.md).

Dashboard lesson locks, per-instrument completion icons and recap actions exist as image concepts only. The later proposed first lesson about twelve semitones and octave repetition is a text plan, not implemented curriculum. Migration does not implement these ideas.

## Consolidation update

The original export description above is historical provenance. The current working tree adds the component library and shared token/action primitives; original export hashes are not current build checksums. Reusable controls register via `src/kit.js`; tokens live in `src/kit-tokens.css`. Documentation is isolated in `library-catalog.js`, `library-app.js` and `library.css`. Existing source routes are retained. See [COMPONENT_AUDIT.md](COMPONENT_AUDIT.md) for the full inventory and [VALIDATION.md](VALIDATION.md) for verification.

The extensionless `/playground` route also requires a static-host rewrite to `playground.html`. See [lesson authoring](../docs/CONTENT_AUTHORING.md) for schema validation and reference configuration use.

Student Preview uses `/student` (static rewrite to `student.html`) and standalone `nota-student.html`. Its catalog is structured data in `src/student-content.js`; the host reuses the generic lesson renderer. Progress, prerequisite credit and Sound settings last for the visit; reload clears them. Source topic groups and prerequisite fixtures do not establish production course policy. See the [implementation plan](../docs/IMPLEMENTATION_PLAN.md#curriculum-integration-vertical-slice--2026-11-28) and [validation record](../docs/LESSON_FRAMEWORK_VALIDATION.md).
