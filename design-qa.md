# Student Workspace design QA at archive/nota-v1-final

Historical comparisons only. See [current verification](docs/architecture/VERIFICATION.md) for the consolidated app.

final result: passed

## Browser screenshots

Chromium captures use 1× device scale, so the image dimensions match the CSS viewport. The desktop viewport matches the four wireframes in the brief. Tablet and mobile captures use touch emulation. An isolated browser profile shows two completed Pilot lessons and one in progress. The desktop Piano Roll shows a selected chord.

| State | Desktop 1996 × 1248, English | Tablet 768 × 1024, English | Mobile 390 × 844, Russian |
| --- | --- | --- | --- |
| Courses catalog | [Courses](docs/design-system/references/implemented/student-workspace/desktop-courses.webp) | [Courses](docs/design-system/references/implemented/student-workspace/tablet-courses.webp) | [Курсы](docs/design-system/references/implemented/student-workspace/mobile-courses.webp) |
| Expanded course | [Triads course](docs/design-system/references/implemented/student-workspace/desktop-course-detail.webp) | [Triads course](docs/design-system/references/implemented/student-workspace/tablet-course-detail.webp) | [Курс о трезвучиях](docs/design-system/references/implemented/student-workspace/mobile-course-detail.webp) |
| Playground catalog | [Playground](docs/design-system/references/implemented/student-workspace/desktop-playground.webp) | [Playground](docs/design-system/references/implemented/student-workspace/tablet-playground.webp) | [Практика](docs/design-system/references/implemented/student-workspace/mobile-playground.webp) |
| Expanded instrument | [Piano Roll](docs/design-system/references/implemented/student-workspace/desktop-piano-roll.webp) | [Piano Roll](docs/design-system/references/implemented/student-workspace/tablet-piano-roll.webp) | [Пианоролл](docs/design-system/references/implemented/student-workspace/mobile-piano-roll.webp) |

## Comparison and fixes

The four wireframes in the brief are the layout and navigation reference. The Course Catalog and UI Kit on main at `992c986` are the styling reference. The review compared the wireframes' region bounds with the four Chromium captures at 1996 × 1248, then inspected the header, lesson states, and instrument controls at their rendered sizes. The browser matrix covered 1920, 1440, 1280, 1024, 768, and 390 CSS px.

| Finding | Final evidence |
| --- | --- |
| P2. The right destination sat too close to the edge in both header sizes. | At the source viewport, the large label ends at x1816 and the compact label ends at x1883. The source ends at approximately x1815 and x1886. The left alignment and keyboard targets remain intact. |
| P2. The first course row was taller than the second at the source viewport. | Refined illustration spacing and progress margins. The first row now starts at y263 and ends at y683, near the wireframe's y263 and y678. The three tiles share one row height and touch edge to edge. |
| P2. White-key names omitted visible keyboard shortcuts. The two Russian back links also omitted the exact visible word. | The keys expose their shortcut and visible label. The back links include «Курсы» and «Практика» verbatim. Axe passed on English desktop and Russian touch, including instrument modes and hidden note labels. |

- **Spacing and hierarchy.** Both catalogs use a continuous 3/3/3/2/2/1 grid at the six checked widths. At the reference size the expanded surface begins 40 px from the edge at y120, within 2 px of the wireframe. The lesson list starts at x1192, close to the wireframe's x1180, and stacks below the introduction on narrow screens. The Playground fills most of the desktop view with three equal instrument tiles.
- **Typography and colors.** Lora headings and Nota DM Sans body follow existing course typography, with the current Cyrillic body fallback. Slate, ash, wood, ivory and amber come from the UI Kit and existing course materials. Item IDs determine tile identity through expansion. Focus colors account for the light Notes and Piano Roll surfaces.
- **Imagery and content.** The two existing course illustrations retain their aspect ratios, transparency and visual role. Solid and tonal materials distinguish the additional legacy courses and Playground tools. Course titles and lesson order come from their existing hosts. The catalog displays five real course entries.
- **Controls and states.** The expanded instrument shows a short introduction, canonical controls and the Unified Instrument Viewport. Piano Roll and Fretboard match viewport dimensions and position in the same mode at every tested width. Rhythm reserves that viewport for its localized preview message. Native progress elements and lesson states expose localized text to assistive technology.

## Functional verification

- Playwright exercised both tile types, destination changes, browser Back and Forward, scroll and keyboard focus restoration, direct URLs, refresh, reduced motion, and a browser without the View Transition API.
- The homepage preference persisted across both destinations. English and Russian passed the browser matrix including keyboard, pointer, and emulated touch. The workspace had no observed uncaught JavaScript or application request errors.
- Instrument verification covered individual and simultaneous notes, localized labels, root selection, major and natural minor scales, four triad qualities, intervals from unison through octave, highlights, listening, reset, and stopping audio on route changes. Piano letter shortcuts work when focus is inside the instrument.
- A real Intervals lesson went through a retry to completion and refreshed its course indicator. A Pilot lesson resumed the saved step with attempts, hint use, and retry count intact. Cross-tab progress updates refreshed the catalog and course details.
- The Lesson Room, Student Preview, JSON Playground, Component Library, UI Kit, Pilot, About, and experimental course routes rendered in smoke tests. The production static pages, route rewrites and standalone bundles passed smoke checks.
- `npm run check`, `npm test` (60 passed), `npm run build`, and `git diff --check` passed.

## Product decisions still open

Rhythm metronome controls, meter, subdivisions, accents, percussion pads and pattern editing are deferred. Variable octave and fret ranges, alternate guitar tunings, voicing or fingering overlays, and piano sequencing remain open. The piano uses the existing playable keyboard and fixed register. The guitar uses standard tuning and frets 0–12. Physical-device audio quality and browsers other than Chromium were outside this verification.
