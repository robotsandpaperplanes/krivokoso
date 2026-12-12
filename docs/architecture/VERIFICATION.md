# Nota V2 learner journey verification

Run `npm run build:vercel` and `npm run test:v2:browser -- --screenshots-dir /tmp/nota-v2-screenshots` to repeat the headless Chromium checks from the static production build. Use `npm run test:v2` for core, audio, and persistence unit tests. The browser harness also builds a separate test-only catalog for the second lesson and checks rendered legacy routes and standalone entry points.

| Stage | Capture |
| --- | --- |
| Courses and course path | [Courses](screenshots/01-courses.jpg) · [Course](screenshots/02-course.jpg) |
| Authored lesson and musical example | [Introduction](screenshots/03-lesson-intro.jpg) · [Sequence](screenshots/04-sequence.jpg) |
| Guided answer and retry | [Incorrect triad](screenshots/05-incorrect-triad.jpg) · [Configured hint](screenshots/06-configured-hint.jpg) · [Correct triad](screenshots/07-correct-triad.jpg) |
| Knowledge check and completion | [Knowledge check](screenshots/08-knowledge-check.jpg) · [Completion](screenshots/09-completion.jpg) |
| Course result reload | [Restored progress](screenshots/10-restored-course-progress.jpg) |
| Instrument and language preferences | [Mobile piano](screenshots/11-mobile-instrument.jpg) · [Guitar viewport](screenshots/12-guitar-viewport.jpg) · [Russian UI](screenshots/13-russian-localization.jpg) |

Checks cover direct routes, pointer and keyboard events, pitch-class and exact MIDI selection, authored feedback, lesson resume and completion, immutable attempt records, course progress, localized UI and English authored fallback, theme and preference reload, storage isolation, audio activation, volume, mute and cancellation. The browser verifies viewport alignment and local scrolling on a simulated phone. Axe checks cover the V2 course and guided exercise views. Storybook covers canonical control and sound parity fixtures, including pointer and keyboard event behavior.

Automation measures events and Web Audio behavior. Perceived sound intensity and timbre, touch sensitivity and hardware latency require manual review on physical devices against the Workshop Comparison stories.
