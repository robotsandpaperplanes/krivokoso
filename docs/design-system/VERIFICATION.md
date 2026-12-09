# Nota UI Kit verification

## Reproduce the checks

```sh
npm ci
npm run check
npm test
npm run build
npm run check:storybook
npm run build:storybook
npm run test:storybook
```

The Playwright runner serves `storybook-static` on a random loopback port by default. It uses Playwright’s installed Chromium or `/usr/bin/chromium`. To select another Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. The `--url` option targets an already running Storybook. Add `--screenshots` to regenerate the rendered evidence in [screenshots](screenshots/).

```sh
npm run test:storybook -- --screenshots
npm run test:storybook -- --all
```

## Prototype baseline

Baseline was commit `0a6cde08854d4c37808fb3d30f4d6ac306a38e6d` on Node 24.22.3 and Chromium 156. The syntax check, all 74 tests, and the production build passed. Chromium rendered 16 guest URL variants with no page errors, including the original prototype, UI Kit, library, lesson room, JSON authoring Playground, Student Preview, Pilot, Experimental Courses, Courses and course details, Student Playground, piano, guitar, and the Rhythm placeholder. Eight standalone HTML artifacts also rendered over loopback HTTP. Managed Chromium blocks direct `file://` navigation.

## Font coverage

Fontconfig verified that bundled Lora covers basic Latin and Cyrillic U+0400–045F, including Ё and ё. The bundled Noto Music covers ♩ ♪ ♫ ♭ ♯. The shipped DM Sans and Fraunces files contain Latin glyphs and lack Cyrillic. The visible Cyrillic body fallback is intentional for this foundation pending an approved font choice. The browser test inspects actual drawn font glyphs per specimen using Chromium’s CSS domain.

## V2 verification

The prototype syntax check, all 74 tests, and its production build passed on the feature branch. Its browser smoke passed again for 16 route variants, the Workspace instrument view and back link, and Pilot reload/resume. Storybook type-check and static production build passed. Its build reports bundle-size and bundled dependency directive notices for generated Storybook assets and Base UI. The runtime prototype remains on its original build lane.

The Playwright suite verifies the dark manager and docs, theme and language changes, CSS scope, real prop controls, accessible popup behavior, keyboard focus, stable piano/guitar dimensions, note-on and note-off events, mobile internal scrolling, the learning retry flow, and course progress. It compares normal and fine rotary drag and fader endpoint response against the original controls. The audio check observes real Web Audio context activation, press/switch/detent filters and rate limiting, master gain, mute, and the difference between interface feedback and piano audio. The representative axe scan covers the dark/light Select and dark Button, Course Tile, Piano and Learning Block.

Cyrillic heading rendered with Lora. Chromium used the existing Noto Sans fallback for Cyrillic body glyphs, DM Sans for Latin text, and Noto Music for the score glyphs. Physical touch latency, actual audio quality, cross-browser accessibility and packaged desktop WebView behavior are outside the Chromium checks. For audible review, enable sound in **Integration Examples → Interaction Sound → Workshop Comparison** and compare the two columns using the same volume.

## Rendered evidence

| Scenario | Screenshot |
| --- | --- |
| Default dark manager and controls | [Dark Storybook](screenshots/storybook-dark.jpg) |
| Secondary theme | [Light Storybook](screenshots/storybook-light.jpg) |
| Latin, Russian and score glyphs | [Typography](screenshots/typography.jpg) |
| Guitar after switching from the piano | [Unified viewport](screenshots/unified-viewport-guitar.jpg) |
| Russian mobile instrument viewport | [Piano at 390 px](screenshots/mobile-piano-russian.jpg) |
| Wrong answer, retry and completion | [Learning Block success](screenshots/learning-block-success.jpg) |
| Russian educational fixture | [Learning Block in Russian](screenshots/learning-block-russian.jpg) |
| Course progress views | [Course tiles](screenshots/course-tile-states.jpg) |
| Original and V2 tactile controls, shared sound and piano | [Workshop comparison](screenshots/interaction-sound-comparison.jpg) |
