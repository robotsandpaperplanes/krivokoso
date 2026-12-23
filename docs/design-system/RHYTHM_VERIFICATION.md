# Rhythm Playground verification

The prototype was compared with the Workshop controls during design. The feature branch includes the Student Workspace merge on `main` at `1bed25d6297cfdcaeddb9467918bb556a50d58fa`. Browser verification uses system Chromium and the built Storybook. Touch checks use Playwright emulation.

## Responsive captures

| Frame | Story and evidence |
| --- | --- |
| [Desktop](screenshots/rhythm/desktop.png) · 1440 × 900 viewport | Dark English, 4/4. The joined half note, quarter note, and quarter rest align with the physical controls. |
| [Tablet](screenshots/rhythm/tablet.png) · 834 × 1194 viewport | Light Russian, 6/8. The 3 + 3 brackets, dotted-quarter tempo beat, and fixed timing example fit side by side or below the instrument as appropriate. |
| [Mobile](screenshots/rhythm/mobile.png) · 390 × 844 viewport | Dark English, 8/8. The offset rail supports scrolling to the last group without page-level horizontal overflow. |

The screenshots are full page, so their saved heights may exceed the viewport heights. The reference composition and musical decisions are in the [design specification](RHYTHM_PLAYGROUND.md).

## Interaction and architecture checks

- The ordered meter list produces the expected grid lengths and compound/additive groups. Bridge changes preserve stored detents, mute produces rest notation, and changes of mode preserve the sequence.
- Cursor state moves independently of focus. A continuation has no attack. Play and Stop drive the status and cursor. The tempo edit stops playback.
- The tap pad accepts pointer and Space input. Example offsets remain unchanged by both input and tempo changes.
- The accent fader accepts the top and bottom stops on emulated touch. Mid-drag disable preserves the final enabled value. Disabled controls announce their state.
- The switching story uses the current Student Workspace's instrument links. It maintains the viewport's width and position, and the active link keeps focus when navigating among Piano, Guitar and Rhythm. The browser does not need the learner repository to render the prototype.
- The project music reviewer exercised 37,544 combinations of bridge masks and muted/sounded heads across the seven meters. Each projection filled its measure. Sounded ties stayed within one segment, and rests carried no ties.

## Build and regression results

- Root type, dependency and content checks passed. All 148 unit tests passed.
- The Vercel learner build and learner browser suite passed, including Pilot completion, mobile touch, practice inputs and persistence.
- The static Storybook build and all nine focused Rhythm browser scenarios passed.
- The focused Storybook browser suite and full 106-story catalog passed against the built site. An isolated rerun cleared the concurrent run's manager startup timeout and Select keyboard assertion.
- WCAG A/AA axe scans found no violations in the four sampled Rhythm layouts, including Russian at 320 px. Desktop, tablet and phone captures matched after the Student Workspace update.
- The canonical dark knob, fader, unified viewport and Workshop comparison screenshots matched the initial reference build pixel for pixel.

## Reproduce

From the repository root:

```sh
npm run check
npm test
npm run build:vercel
npm run test:browser
npm run build:storybook
npm run test:storybook
npm run test:storybook -- --all
```

With a built Storybook served locally, run `node scripts/test-rhythm-design.mjs http://127.0.0.1:6006`. The focused script covers edited meter changes, keyboard, touch, practice, disabling during a pointer gesture, light Russian and switching instruments.

Physical feel, acoustic parity and assistive technology on real hardware require a device review. The [integration plan](RHYTHM_ENGINE_INTEGRATION.md) records clock, voice-ownership and assessment gates.
