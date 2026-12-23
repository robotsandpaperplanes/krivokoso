# Student Workspace verification

The [design review and captures](README.md) compare the consolidated app at `896edfa` with the workspace implementation at `c3da06d`. Checks used Node 24.22.3, Playwright 1.65.2 and Chromium 156.0.8078.79 on Linux. All learner data in the checks came from disposable browser profiles.

## Automated results

| Check | Result |
| --- | --- |
| `npm run check` and `npm test` | Passed dependency boundaries, publication validation, both TypeScript projects and 148 tests. |
| `npm run build:vercel` and `npm run build:storybook` | Both production builds passed. Existing module directive and chunk size warnings remain. |
| `npm run test:browser` | Passed the keyboard, routing, bookmark, lesson, Playground, recovery, storage, audio and input scenarios. |
| Pilot completion | Desktop English and emulated mobile Russian each completed all ten lessons. The journeys include two separately paused sessions, feedback, retry, reload, repeat, first credit and a return to the catalog showing 10/10. Spanish UI and authored English fallback were also exercised. |
| `npm run test:storybook` | All 16 focused checks passed. Eleven axe scans returned no violations, including catalog, compact navigation, Russian light detail and Playground. |
| `npm run test:storybook -- --all` | All 95 indexed stories rendered and passed their play checks. |

### Existing records

Build the earlier consolidated app in a separate checkout with `npm ci` and `npm run build:vercel`. From the candidate checkout, after building the app, run the following command with the path to the earlier output.

```sh
npm run test:browser -- --previous-app ../previous/apps/web/dist --screenshots-dir output/workspace
```

The [test](../../scripts/test-browser.mjs) served the earlier entry and hashed assets on one origin, saved a lesson, and switched to the candidate on the same origin. Both a legacy route and a Pilot query bookmark reopened the saved block. Deep equality of the guest record passed. The separate `--previous-dist` argument still supports the archived /v2 build. A different Vercel hostname has a separate browser storage origin.

### Layout, accessibility and audio

- The six-course Storybook example rendered three, two and one columns at 1440, 820 and 390 CSS pixels. No horizontal page overflow was observed. Production rendered only the validated course.
- The [Playground regression](../../scripts/test-playground.mjs) compares the masthead, instrument links, controls and viewport before and after a switch. It checks focus, selected pattern, URL, Back, Forward, reset, labels and playback cancellation. Tablet screenshots show the same scale on both instruments.
- Independent QA checked the skip link, focus on navigation, keyboard switching and dialog focus return. At 320 px, the team corrected split header labels, the mismatch between visible and accessible Russian back links, and crowded chord names. The light theme now uses dark readouts and switch hover text. The course entry effect was reduced after a transient low-contrast frame. Twelve settled light-theme scans across six screens in Russian and Spanish reported no violations.
- Emulated touch at 320 px retained geometry across all four modes in English, Russian and Spanish. A separate Chromium two-contact probe at 820 px recorded two independent note attacks and two matching releases on each instrument. The MIDI pairs were 60 and 67 on piano and 64 and 68 on guitar. The production synthesis, voice handling and instrument elements are unchanged.

## Hosted previews and manual checks

Vercel reported successful [application](https://vercel.com/green-dog-llc/krivokoso/GKfrv56Vp9znqceK7HBYiXLy8T6t) and [Storybook](https://vercel.com/green-dog-llc/krivokoso-storybook/FBKr8R6QBvBfiPF3khk7Pg75VG6y) deployments for the implementation commit. The [pull request](https://github.com/robotsandpaperplanes/krivokoso/pull/19) tracks branch previews. The Cloud network proxy denied connections to the preview hosts before they could respond. Hosted access and authentication remain unverified.

Before merging, check the following on the intended devices and accounts.

1. Open a course and each instrument directly on a phone and tablet. Test simultaneous touches, glide, interruption, release and the first note after returning.
2. Compare attack, decay, release, feedback, mute and latency with the [listening protocol](../design-system/INTERACTION_SOUND.md). Verify knob travel and fader endpoints.
3. Check keyboard navigation and a physical screen reader. Confirm one activation produces one note.
4. Verify authorized Storybook access and unauthenticated denial for the root, iframe, index and a static asset. Verify the app deep links on the deployed origin.

Cross-browser, physical-device and subjective listening approval remain open. No account activation, schema migration or production cutover was performed.
