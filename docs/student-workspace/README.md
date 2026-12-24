# Student Workspace review

[Courses](desktop-courses.jpg) and [Playground](desktop-playground.jpg) share the masthead. The active link has an underline. In a course, lesson or instrument the header contracts and the active destination becomes a labeled parent link. The other destination stays one click away. The Nota wordmark opens Courses. Preferences stays in one place.

## Layout decision

We compared [three desktop and phone studies](layout-studies.jpg) using the existing app, typography and approved illustration. The brief arrived without separate navigation sketches. The [previous catalog](../architecture/screenshots/01-courses.jpg) placed Playground below the only course. The new primary links give both destinations equal prominence.

1. The first study pairs a centered destination switch with a full-width course, copy on the left and the cover on the right. Independent review preferred this layout for the single published course.
2. Leading with the illustration moved the first reading target away from the left edge.
3. Reserving three columns with a single publication left two empty columns.

On phones the wordmark and preferences share the first row. Both destination links fit below. The course title and action take precedence over a smaller illustration. The catalog uses normal vertical scrolling and one-pixel dividers. Multiple courses use one column below 42rem of available catalog width, two from 42rem and three from 74rem. The course detail pairs the overview and action with a numbered list. On phones the list follows the overview.

## Review screens

Chromium captures use disposable guest profiles. The mobile app uses Russian. Storybook uses six illustrative courses and sample progress. Only the approved Pilot appears in the application.

| Surface | Desktop 1440 × 900 | Tablet 820 × 1180 | Phone 390 × 844 |
| --- | --- | --- | --- |
| Published catalog | [Courses](desktop-courses.jpg) | [Courses](tablet-courses.jpg) | [Курсы](mobile-courses.jpg) |
| Course and lessons | [Overview](desktop-detail.jpg) · [Completed](17-complete-pilot-desktop.jpg) | | [Overview](mobile-detail.jpg) · [Completed](17-complete-pilot-mobile-ru.jpg) |
| Playground | [All tools](desktop-playground.jpg) | [All tools](tablet-playground.jpg) | [Практика](mobile-playground.jpg) |
| Practice | [Interval](desktop-piano.jpg) | [Piano scale](tablet-piano.jpg) · [Same scale on guitar](tablet-guitar.jpg) | [Guitar](mobile-guitar.jpg) |
| Storybook | [Three columns](desktop-storybook.jpg) | [Two columns, light theme](tablet-storybook.jpg) | [One column](mobile-storybook.jpg) |

## Interaction and ownership

- The [publication list](../../apps/web/src/catalog.ts) pairs each validated release with its policy and illustration. [Course models](../../apps/web/src/course-model.ts) and [routes](../../apps/web/src/routes.ts) derive links, content and progress from that list. Future publications must respect the existing global lesson ID and version keys. The reader, schema and storage scope are unchanged.
- Start opens the first available lesson. Resume keeps the existing first-in-course-order rule for unfinished sessions. Continue links to the first available lesson after any completion. Review opens the first lesson after all are complete. Opening it preserves credit. Only an explicit repeat starts another run.
- Direct URLs and browser history identify the current destination. Refreshing a lesson restores its saved state. Back and Forward retain the normal history stack. A new visit to the root opens Courses. No additional navigation record is written.
- The [Playground](../../apps/web/src/playground.tsx) keeps one [InstrumentViewport](../../packages/ui-kit/src/instruments/Instrument.tsx) across Piano, Guitar and Rhythm. Switching stops outgoing playback and keeps focus on the instrument link. Piano and Guitar keep the selected pattern and change its octave. A fresh keyboard or fretboard view opens in Free play. The instrument preference governs eligible lessons. [Rhythm](../design-system/RHYTHM_PLAYGROUND.md) provides metronome, looping sequences and tap-along practice.
- One preferences dialog controls theme, language, notation, lesson instrument and sound. The practice label switch saves to the same guest store. Authored content keeps its original language and approved overlays. The interface defaults to English.
- In Storybook, open **07 Composite Patterns** for Course Catalog, Course Tile, Student Workspace and Playground. **04 Musical Instruments** contains the original viewport switch. The narrow chord control uses the two-row example in **02 Primitives → Segmented Control**.

[Verification and release checks](verification.md)
