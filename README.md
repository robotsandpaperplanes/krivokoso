# Nota Music Theory

This workspace brings together the runnable Nota prototype and its curriculum handoff. Start with the lesson room to try the current explanation and practice flow, or open the component library for interactive previews, variants and API documentation.

## Run locally

Use Node.js 20.11 or newer, npm, and a modern browser. From this directory, install dependencies and start the app:

```sh
npm ci
npm run dev
```

| Local page | What opens |
| --- | --- |
| [Courses](http://127.0.0.1:5173/courses) | Student Workspace catalog, course progress and links to existing lessons |
| [Student Playground](http://127.0.0.1:5173/student/playground) | Free exploration on the Piano Roll and Guitar Fretboard, with a preview of planned Rhythm tools |
| [Pilot course](http://127.0.0.1:5173/pilot) | Ten-lesson learner course with saved progress, feedback and JSON export |
| [Lesson Playground](http://127.0.0.1:5173/playground) | Editable JSON lessons, reusable templates and progress events |
| [Experimental courses](http://127.0.0.1:5173/experimental-courses) | Seven short courses from intervals to mixed chord recognition |
| [Student Preview](http://127.0.0.1:5173/student) | Three recovered lessons, learner navigation and temporary prerequisite progress |
| [Learning Blocks](http://127.0.0.1:5173/library#block-introduction) | Interactive block documentation using the generic renderer |
| [Lesson room](http://127.0.0.1:5173/lesson) | Current C-major chord explanation and piano or guitar practice |
| [Component library](http://127.0.0.1:5173/library) | Categorized documentation for all 13 existing UI elements |
| [UI Kit workshop](http://127.0.0.1:5173/kit) | Reusable controls, instruments and teaching displays |
| [Original prototype](http://127.0.0.1:5173/) | Earlier four-lesson experience and practice studio |
| [About Nota](http://127.0.0.1:5173/about) | A short note from the author, linked from the learner sidebar |

The Student Workspace opens in Courses. Course detail URLs use `/courses/:id`, and instrument URLs use `/student/playground/:id`. The workspace reads progress from the Pilot and legacy lesson stores and honors the language selected on the [homepage](http://127.0.0.1:5173/). Legacy progress follows the current guest or account scope. Pilot research and progress remain browser-local. See the [browser screenshots and verification](design-qa.md).

The server binds to `127.0.0.1`. Use `PORT=5174 npm run dev` on macOS or Linux to select a different port. Sound uses browser synthesis and starts after a user interaction. Google Fonts are optional for local operation; the styles include system fallbacks. See [UI dependencies](ui/DEPENDENCIES.md) for browser and asset details.

```sh
npm run check
npm test
npm run build
```

The build writes static pages and the standalone HTML files to `ui/dist/`. The shareable pilot is `ui/dist/pilot.html` (static assets) or `ui/dist/nota-pilot.html` (standalone). The component-library bundle is `ui/dist/nota-library.html`; keep `nota-lesson.html` beside it for the live room preview. Student Preview remains available as `ui/dist/nota-student.html`. Use `/pilot.html`, `/library.html` and `/student.html` on static hosts or configure their extensionless routes as rewrites. The root npm scripts delegate to the original UI Kit scripts and share their routes and output paths.

To verify the imported baseline against the export manifest, run `(cd ui && shasum -a 256 -c CHECKSUMS.sha256)`. The manifest records the original export and will flag later changes to its files.

The hosted homepage has an Account entry. Guests can use the app immediately. To test sign-in and cross-device progress, follow the [account and Supabase setup guide](docs/ACCOUNT_PERSISTENCE.md). The standalone HTML bundles use browser-local learner storage.

## Project documentation

- [Architecture and boundaries](docs/ARCHITECTURE.md) maps the current code and the responsibilities for future integration.
- [Curriculum index](curriculum/README.md) links to the handoff, prototype content inventory and open decisions.
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md) lists scope, sequencing, gaps and acceptance checks.
- [Component inventory and API](ui/COMPONENT_LIBRARY.md) and [consolidation audit](ui/COMPONENT_AUDIT.md) document implementation boundaries and open inconsistencies.
- [UI Kit guide](ui/README.md) describes the exported baseline, supported interactions and build artifacts.

## Nota V2 application

Nota V2 is available at `/v2/` alongside the existing production routes. All ten [approved Pilot lessons](curriculum/content/pilot.json) are directly accessible with independent browser-local progress, resume and repeat. The original `/pilot` retains research feedback and export. See [content publication](docs/CONTENT_AUTHORING.md#publishing-a-v2-content-release) and [browser verification](docs/architecture/VERIFICATION.md). See the [architecture and contracts](docs/ARCHITECTURE.md).

```sh
npm ci
npm run dev:v2
npm run check:v2
npm run test:v2
npm run build:vercel
npm run test:v2:browser
```

Open [V2 Courses](http://localhost:5173/v2/) with the V2 development server running. Use Node.js 22.12 or newer for V2 and Storybook.

The existing Vercel Git project uses repository root, Framework Preset **Other**, Node.js **22.x** or newer, `npm ci --include=dev`, `npm run build:vercel`, and output directory `ui/dist`. For a hosted Preview, deploy the feature branch using that project and append `/v2/` to the deployment URL. The root production branch remains `main`. The independent Storybook project retains [its existing configuration](docs/design-system/VERCEL_STORYBOOK.md).

## Nota V2 UI Kit

Storybook is the component development and review environment for V2. It opens in Nota dark and includes a secondary light preview and an English/Russian toolbar. Use Node.js 22.12+ for the Storybook toolchain.

~~~sh
npm ci
npm run storybook
npm run check:storybook
npm run build:storybook
~~~

Browse [Storybook on port 6006](http://localhost:6006), or serve the static **storybook-static/** directory after building. Open the sound examples to activate audio and compare the workshop’s original controls with the V2 adapters. See the [contribution workflow](docs/design-system/CONTRIBUTING.md), [inventory](docs/design-system/COMPONENT_AUDIT.md), and [verification](docs/design-system/VERIFICATION.md).

## UI library structure

`ui/src/kit.js` registers the reusable custom elements. `kit-tokens.css` owns shared values; `kit.css` and `kit-explainer.css` retain component materials. `kit-primitives.js` supplies shared native action markup. `library-catalog.js` holds documentation metadata, while `library-app.js` and `library.css` compose the documentation interface. `/kit`, `/lesson` and `/` retain their existing behavior. Start with `/library#button`, or select any component from the searchable sidebar.

Create structured lessons using the [authoring guide](docs/CONTENT_AUTHORING.md), [schema](docs/LESSON_SCHEMA.md), [block library](docs/LEARNING_BLOCKS.md), and [templates](docs/LESSON_TEMPLATES.md). Existing course content and progress remain separate from the framework previews.

Student Preview uses the same renderer and blocks with the structured [preview catalog](ui/src/student-content.js). Its three source topic groups are prototype material, not an approved track taxonomy. Completing notes opens intervals, then C-major construction, using a tab-local prerequisite fixture. Switching lessons retains answers and position; restarting a lesson keeps completion credit for prerequisite access. Reload clears preview progress. See the [decision register](curriculum/DECISIONS.md#curriculum-integration-vertical-slice--2026-11-28), [implementation plan](docs/IMPLEMENTATION_PLAN.md#curriculum-integration-vertical-slice--2026-11-28) and [verification record](docs/LESSON_FRAMEWORK_VALIDATION.md).

The separate [pilot course](http://127.0.0.1:5173/pilot) implements the ten-lesson [pilot proposal](curriculum/PILOT_COURSE_PROPOSAL.md). It saves progress and optional research feedback in this browser's localStorage, resumes the last lesson and step, preserves first submissions alongside retries, and offers anonymous JSON export and a confirmed manual reset. Lessons are freely accessible; the suggested 12-day pace is advisory. Clearing browser data or changing devices does not transfer progress. This pilot does not alter Student Preview or the legacy course.

Open **Browse experimental courses** from Student Preview, or serve `ui/dist/experimental-courses.html`. The standalone entry is `ui/dist/nota-courses.html`. Recommended prerequisites appear in each course overview, and every lesson is available for review. Experimental practice and completion use their own browser storage. The [curriculum and concept map](curriculum/EXPANSION.md) describes the sequence, study time and assessment coverage.
