# Reproduction baseline

[Technical audit](TECHNICAL_AUDIT.md) · [Scorecard](ARCHITECTURE_SCORECARD.md) · [Findings](FINDINGS.md) · [Remediation](REMEDIATION_PLAN.md)

## Revision and environment

Audited 2026-12-16 on `robotsandpaperplanes/krivokoso`. The clean checkout, remote HEAD and main were [48dac9d48d47464e0245fb860b9ad0eeb4083f04](https://github.com/robotsandpaperplanes/krivokoso/commit/48dac9d48d47464e0245fb860b9ad0eeb4083f04), the merge of [PR #16](https://github.com/robotsandpaperplanes/krivokoso/pull/16). This is the deployed-code candidate under review. No claim about the live deployment is implied.

- PR head and second parent were `8683c0a80673243c516cab010fa2f1be9dc261c9`.
- The annotated tag `archive/nota-v1-final`, object `1404dd9b595b5d1a61c272183318e3d18f234990`, peeled to the first parent `60f1ef61534b6f8c4270804c85b1eca6a5b2a030`. Verified using remote refs. Built a separate local export of that commit. The tag was untouched.
- The report branch is `audit/post-consolidation-architecture`. Builds and probes used the merge tree. Only the five reports belong in the diff.
- Debian 13 Linux, two CPU equivalents by cgroup quota, Node 24.22.3, npm 11.19.1, system Chromium 156.0.8078.79 headless, Playwright 1.65.2. Local static builds, fresh browser profiles, synthetic test data. A writable scratch npm cache replaced the unavailable default cache. Telemetry disabled for Storybook.
- Existing ignored `ui/dist` files were outside Git and the current build graph. They were neither evidence nor the source for comparison. No real learner data, hosted services or deployment settings were used.

## What ships

305 tracked files at the audit SHA. One root lockfile v3 with 289 external package entries excluding workspace links. Four private 0.1.0 workspaces. Entry points are source exports consumed by the bundler.

| Area | Runtime contract |
| --- | --- |
| `apps/web` | `index.html` → `src/main.tsx` → catalog, browser services, route shell and views. `research.html` is a separate Vite input. See `apps/web/vite.config.ts:5–13`. |
| `@nota/core` | No external dependencies. Exports `content`, `lesson`, `learning`, `music`, `contracts` (types), `interval-layout` and `patterns`. |
| `@nota/platform` | Core plus declared `@supabase/supabase-js@2.108.0` for inactive accounts. Exports `audio`, `learner` and `research`. |
| `@nota/ui-kit` | Core, platform audio, `@base-ui/react@1.9.0` and React/DOM 19 peers. Exports `primitives`, `instruments`, `learning`, `theory`, `patterns`, `sound`, `locale` and `theme.css`. |
| `@nota/web` | All three internal packages, React and React DOM 19.3.1, published JSON and illustration via relative imports. No server required for guest learning beyond static hosting and route fallback. |
| `curriculum` | Publication inputs, documentation, separate unpublished material and tests. Fixtures can use core. The learner imports only approved inputs. |
| `.storybook` and kit stories | Separate React/Vite host using kit, core, audio and bundled fixtures. No learner repository. The two deploy projects use `vercel.json` and `deploy/storybook/vercel.json`. |
| `scripts`, `docs`, `.codex`, `supabase` | Checks, test harnesses, parity data, authoring examples, references, six role files and dormant database contracts. No additional application host. |

The manifests are [root](../../package.json), [web](../../apps/web/package.json), [core](../../packages/core/package.json), [platform](../../packages/platform/package.json) and [kit](../../packages/ui-kit/package.json). Root dev pins are Storybook, React Vite framework, docs and a11y addons 10.6.10, React/DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.1, Playwright 1.65.2, axe-core 4.14.1 and Node/React/React DOM types 22.20.7/19.3.3/19.3.0. There are 15 distinct direct external names across the manifests. Shared React versions resolved together.

The web routes are `/`, `/courses`, `/courses/major-minor-triads-pilot`, its `/lessons/<id>` children, `/student/playground` and its instrument children, plus `/about`. `/research.html` reads local study storage separately. The CLI and protected story editor are authoring tools.

## Verification log

Run from the repository root. For the archived comparison, set `BEFORE` to a separate directory containing the export of the verified first parent. Build there with `npm ci --include=dev` and `npm run build:vercel`. The [rollback guide](../architecture/MIGRATION_PLAN.md) also documents a detached worktree option.

| Command | Observed result |
| --- | --- |
| `npm ci --include=dev` | 195 packages added. npm warned about esbuild 0.28.2 install-script policy. Builds succeeded. |
| `npm run check` | Passed. 153 files checked for dependency boundaries and cycles, release 1.0.0 validated and both TypeScript projects passed. |
| `npm test` | 125 passed in 22 test files, none failed, skipped or cancelled. |
| `npm run validate:lesson -- docs/lesson-examples/*.json` | All eight validated. |
| `npm run build:vercel` | Passed. 278 modules transformed. See warnings below. |
| `npm run test:browser -- --previous-dist "$BEFORE/ui/dist/v2" --screenshots-dir "$CAPTURES"` | All 11 passed with a scratch capture directory. Includes archived same-origin resume, research recovery, two-lesson fixture and two full Pilot runs. |
| `npm run build:storybook` | Passed with chunk-size and directive warnings. |
| `npm run test:storybook` | All 15 passed. All six sampled axe result arrays empty. Only three are asserted in this path, F09. |
| `npm run test:storybook -- --all` | 86 stories rendered successfully, covering 12 registered tags. Index metadata has 29 `play-fn` entries and 57 without custom play. |
| `env -u NOTA_STORYBOOK_PUBLISH node deploy/storybook/build.mjs` | Expected refusal before staging. No authenticated deployment check. |
| `npm ls --omit=dev` and `npm ls glob minimatch` | Workspace and development dependency chains resolved. |
| `npm audit --json` and `npm audit --omit=dev --json` | Full audit returned two moderate packages. Production-only returned zero. No updates applied. |

Extra static checks ran `node_modules/.bin/tsc` with `--noUnusedLocals --noUnusedParameters` against `-p apps/web` and `-p tsconfig.storybook.json` without diagnostics. Both inherit `checkJs: false`. Parsed all six project role TOMLs and checked required fields and filename agreement. No external lint or exhaustive unused-export guarantee is implied.

**Node coverage sample.** Reran the root test glob with `node --experimental-strip-types --experimental-test-coverage --test-coverage-include='packages/*/src/**' --test packages/*/test/*.test.mjs curriculum/test/*.test.mjs scripts/*.test.mjs`. All 125 passed. Node reported 85.20% lines, 88.77% branches and 86.88% functions **only among reported loaded package files**. This excludes the web app, most UI rendering and browser execution. Session lines reached 98.03%, audio service 100%, synthesis 91.29%, learner repository 65.44% and dormant account runtime 19.59%. The browser repository at `packages/platform/src/learner.ts:158–217` was entirely outside this Node run.

**Advisory snapshot.** `@storybook/react-vite` → `@joshwooding/vite-plugin-react-docgen-typescript@0.7.0` → `glob@13.0.7` → `minimatch@10.2.6`. npm reported fixes available. The four advisory records are [glob resource handling](https://github.com/advisories/GHSA-qxr8-q827-836c), [glob ignores](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), [minimatch resource handling](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [minimatch escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4). Advisory data changes over time.

## Build output and composition

Sums are actual file lengths. Gzip estimates come from Vite. No source maps are included in the normal learner output.

| Output | Files | Bytes |
| --- | ---: | ---: |
| Archived entire `ui/dist` including older hosts | 109 | 7,969,130 |
| Current `apps/web/dist` including recovery | 15 | 1,115,731 |
| Current `storybook-static`, separate deployment | 94 | 9,770,153 |

| Web output | Bytes | Vite gzip kB |
| --- | ---: | ---: |
| Learner JS | 549,337 | 176.93 |
| Shared shell JS | 670 | 0.38 |
| Recovery JS | 1,490 | 0.81 |
| Shared shell CSS | 79,682 | 16.38 |
| Application CSS | 6,850 | 1.63 |
| Lora / Noto Music / DM Sans | 212,196 / 124,336 / 62,724 | |
| Course illustration | 58,324 | |
| Two HTML files, favicon and three license files | 20,122 | |

The reduction from the archived whole deployment reflects retired outputs. It says little about a single page. Vite's 500 kB warning refers to the minified learner chunk. The 90 application build directive warnings concern Base UI `use client` directives in a client-only bundle. No server component boundary relies on them here.

A scratch rebuild with `vite build --sourcemap hidden --outDir <scratch>` from `apps/web` produced a byte-identical learner script, checked with `cmp`. Decode generated mappings, attribute each column span to its preceding source until the next segment, and count UTF-8 bytes. Approximate attribution follows. Unmapped output includes generated literals. Do not assign it wholesale to the course.

| Source group | Bytes |
| --- | ---: |
| React, React DOM and scheduler | 218,335 |
| UI Kit | 102,003 |
| Base UI | 92,779 |
| Core | 26,508 |
| Web source | 25,837 |
| Other external modules including Floating UI | 21,307 |
| Platform | 11,198 |
| Mapped curriculum assets | 41 |
| Unmapped spans plus line breaks | 51,329 |

Large individual contributors include React DOM client (202,788 bytes), kit localization (31,277), tactile elements (18,478) and explainer renderer/data (14,617/12,926). Rhythm registration contributes about 6,519 bytes via the instrument barrel. The learner map contains no Supabase, deferred integration or unpublished source. A separate build scan found no account cache/session identifiers or Supabase SDK package marker in either host. Storybook lacked learner and study storage markers. This is bounded build evidence.

The archived learner subtree alone measured 1,093,154 bytes in seven files. The entire new output adds 22,577 bytes relative to that narrower baseline. JS plus CSS moved from 635,168 to 638,029 bytes. This independently reproduces the size comparison in [consolidation verification](../architecture/VERIFICATION.md).

## Rendered measurements

These diagnostic samples describe this machine. We served the production files over uncompressed loopback HTTP, using an HTML fallback for the measured routes. For each URL created five fresh 1440 × 900 Chromium contexts after the suites finished. Read the Paint Timing entries and observed the first `h1` insertion with a document-start MutationObserver. Summed navigation and resource decoded body sizes after fonts were ready plus 150 ms.

| Entry | Median first contentful paint | First heading median (range) | Decoded bytes |
| --- | ---: | ---: | ---: |
| `/` | 264 ms | 314.5 (294.7–376.1) ms | 970,851 |
| `/student/playground/piano-roll` | 212 ms | 324.5 (296.2–399.6) ms | 1,036,863 |
| `/courses/major-minor-triads-pilot/lessons/pilot-04-major-triad` | 196 ms | 266.1 (252.0–340.9) ms | 912,527 |

The loading message can paint before the heading. All three requested the same two JS and two CSS files. The catalog requested the illustration and the piano requested Noto Music. Under concurrent test load those heading medians rose to 605.6, 797.7 and 686.7 ms respectively. Network, machine load, WebView, real phone and audio device latency are uncontrolled outside this environment.

**Initial utilization.** In a separate fresh Courses visit, Playwright Chromium coverage through fonts ready plus 300 ms marked approximately 211,661 of 538,902 learner script UTF-16 units executed. This uses V8 function ranges with narrower ranges overriding parents. Matched CSS ranges were 11,357/79,682 shared and 413/6,850 app units. Unused states on one visit are expected. Coverage does not measure removable bytes.

**Navigation and rendering.** In one profile, repeat Playground → piano → catalog → guitar → catalog 25 times using in-page link clicks and two animation frames per transition. Here catalog means the Playground list. Median / nearest-rank p95 spans were 73.2/118.8 ms for piano, 35.0/89.6 for guitar and 80.9/108.5 for the return links pooled. These include frame waiting. The first visits focused H1 and mounted 25 or 78 note buttons. A minimal React DevTools commit hook counted two root commits for each first route transition, no additional commit for a free Space strike on each instrument and ten for ten root arrows in scale mode. Counts do not attribute component CPU time. F20 records the separate DOM mutation probe.

**Retention.** On the Playground list after cycles 2, 10 and 25, CDP collection followed by DOM counters and heap usage gave 188 nodes, 208 listeners and two documents at every checkpoint. Used JS heap grew from 4,717,280 to 4,978,472 to 5,166,616 bytes. The increase merits a longer trace if symptoms emerge. There is insufficient evidence of an unbounded leak. This excludes native audio allocation, GPU memory and disk.

**Activation.** A constructor wrapper observed zero contexts before playing and one across both instruments and all transitions. On the first Space strike the synchronous constructor occupied 71.7 ms and reported 10 ms base latency. Under concurrent load it took 190.7 ms. Neither is end-to-end note latency. For F02 use passive pre-navigation logging of activation, context creation and oscillator starts in new 1280 × 720 touch contexts. On the two direct routes tap piano at (275,690) or guitar at (244,603) twice about 200 ms apart. Avoid pre-tap evaluation or gestures that confer activation. F05 and F17 separate pending-resume simulation from deliberate event-loop stress.

**Storage.** A real two-page context opened the same lesson 04 before either saved. Concurrent Next clicks produced one saved status and one conflict. Both reloaded step 2 of 10. Separate isolated Chromium probes used actual repository functions with synthetic records. After two warmups at each point, time 11 serial `saveLesson` commits with a minimal active cursor and UUID-keyed historical attempts. At 0/1,000/10,000 records (roughly 335 B/348 kB/3.48 MB compact JSON), two runs produced the F18 medians. JSON size approximates payload. IndexedDB disk use was not measured. Contention varied substantially. These measurements do not predict the size of a typical profile.

**Visual and interaction checks.** Compared all 21 fresh application captures to the committed PR #16 evidence. Twenty matched byte-for-byte. Side-by-side review of `11-mobile-instrument.jpg` found no obvious layout difference. Reviewed catalog, retry, keyboard, Russian preferences and interval states. At 390 × 900 emulated touch, piano and guitar scroll/client widths were 1449/265 and 728/265 px, while the document stayed 390 px. White and black keys measured 91 × 337 and 57 × 206, frets 56 × 56 and rails 151 × 56. A fine-pointer fixture measured a 49.5 px black key width and 44 px fret height. Spanish guitar scale mode kept document width equal to 320, 390, 768 and 1280 px in a separate fine-pointer sweep.

## Limits and provenance

Six independent reviews covered UI, music, audio, learning, persistence and QA. Integration rechecked evidence against the merge, builds and rendered behavior. Additional probes were temporary observations, outside the committed test suite. The reports include methods and inputs for regression tests. No production metrics, remote access-control verification, hosted account tests, OS assistive technology, Firefox, WebKit, native WebViews, physical touch or listening acceptance are claimed. Existing Vercel redirects were exercised through the project's local rule interpreter.
