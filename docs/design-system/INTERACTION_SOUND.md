# Tactile feedback and the shared Audio Engine

[Workshop Comparison](../../packages/ui-kit/src/sound/InteractionSound.stories.tsx) preserves the Workshop's event wiring as archival test evidence. The first column registers listeners directly on the shared Web Components. The second uses the same elements through the public React controls. Both columns and the piano share one audio service for consistent gain and rate limiting. The specimen keeps opt-in, mute, interface feedback and output volume local to the story.

## Interaction contracts

| Control | Reference behavior | Cue |
| --- | --- | --- |
| Button | Native click, Enter or Space activates. A toggle updates selection and aria-pressed. Disabled suppresses activation. | Press on activate. |
| Switch | Native button exposes switch semantics. Input precedes change. The slide arm eases between positions. The rocker uses a different housing. | Switch on change. |
| Segments | Two to four values with roving focus. Arrow keys wrap, Home and End jump. Selecting the active value again emits no change. | Switch on change. |
| Rotary knob | Pointer capture and Shift for fine drag. Sweep from −135° to 135°. Arrow keys move one increment and Page keys move five. Home and End jump to the endpoints. | The Workshop tone knob groups values into four-unit buckets. Pitch uses a detent per discrete position. |
| Stepped fader | Click or drag maps the top of the slot to maximum and the bottom to minimum. Keyboard movement follows the knob contract. | Detent on changed input. The comparison's separate Volume field owns master gain. |

[Control elements](../../packages/ui-kit/src/elements/kit-elements.js) emit input as a value moves, then a single change when an edited pointer gesture ends. The [range model](../../packages/ui-kit/src/elements/kit-model.js) computes knob travel as ((0.45 × horizontal travel − vertical travel) ÷ 240) × the configured range. Fine adjustment uses 2400 as the denominator. The range snaps from its minimum to the nearest step, clamps to bounds and rounds floating-point noise. Detent step equals range divided by positions minus one.

The [component CSS](../../packages/ui-kit/src/theme/kit.css) preserves the computed Workshop motion. Chromium at the archive commit reported 140 ms for filter and shadow and 80 ms for the 2 px button travel. The later shared hit-target rule supplies the effective filter and shadow durations. The sliding switch moves over 130 ms. Range and instrument value changes follow input directly. Reduced motion removes transitions, including the switch arm that previously kept moving in the isolated Storybook preview.

## Audio ownership

Applications and previews use [createBrowserAudio](../../packages/platform/src/audio.ts). The service owns the browser context, settings, scheduling and cleanup. [KitAudio](../../packages/platform/src/kit-audio.js) is its private synthesis implementation. Controls request cues through [useInteractionSound](../../packages/ui-kit/src/sound/InteractionSound.tsx). Hosts with an existing service pass its operations through InteractionSoundScope. Standalone previews use InteractionSoundProvider with [a scoped service](../../packages/ui-kit/src/sound/scopedAudio.ts). Without a provider, cue requests are silent.

The comparison starts disabled. A user gesture activates the context on the first permitted sound request. Hover, focus, setting a prop, a disabled control or reselecting a segment never triggers a cue. Disabling interface feedback leaves instrument playback available. Mute or zero volume cancels scheduled notes and stops held voices. Blur, page hide and hidden documents also stop playback. Unmount disposes the service and closes its context.

Hosts pass MIDI, timbre and a distinct voice ID for held notes. Release the matching ID on note-off. Preview durations and onset spacing use milliseconds. Sequential playback defaults to one duration between attacks. Simultaneous playback starts all voices together. Replacing a preview leaves held instrument voices alone. Beat look-ahead uses seconds relative to the audio clock. Hosts must prepare the service on the initiating gesture before scheduling beat events.

### Activation and note ownership

The browser service exposes `getState()` and `subscribe()`. A gesture can change `idle` to `requested`. Only `running` makes `prepare()` return true. A direct lesson or instrument link offers **Enable audio** when sound and volume permit playback. A browser may first grant activation on touch release. That release can unlock the next note but cannot replay the released voice. The header offers retry after `interrupted` or `failed` and clears it on recovery.

The service defers preview timers until the context runs. Replacement drops the previous preview. Stop, route exit, mute, page hiding and disposal invalidate outstanding playback. A held key can start on resume only if its owner still holds it. Running instruments still attack synchronously.

Click-only note selection owns a distinct voice with a 120 ms hold and earlier release on cancellation. Pointer and keyboard holds retain their existing duration. Keyboard release uses the physical code when present and falls back to the logical shortcut, including shifted punctuation.

## Protected sound profile

| Cue | Bandpass | Q | Initial gain | Exponential decay |
| --- | ---: | ---: | ---: | ---: |
| Press | 1300 Hz | 0.7 | 0.1 | 25 ms |
| Switch | 750 Hz | 0.7 | 0.18 | 50 ms |
| Detent | 2300 Hz | 1.5 | 0.1 | 25 ms |

All three use generated mono noise and decay to 0.0001. Sources stop after 65 ms. Cue spacing is at least 35 ms per service. The shared master follows output level divided by 100 × 0.55 with a 20 ms time constant for volume and 15 ms for mute.

Piano uses sine partial weights 1, 0.30, 0.09 and 0.025. Guitar uses 1, 0.45, 0.24, 0.12 and 0.05. Both attack from 0.0001 to 0.21 over 8 ms. Guitar falls to 0.065 after 240 ms and piano after 450 ms. The envelope reaches 0.0001 after 7 s unless released earlier. Release ramps for 160 ms, followed by disconnection at 200 ms from note-off. The 33rd held note releases the oldest voice. Notes pass through low-pass tone shaping and compression before master gain.

## Evidence and acceptance

The reference commit is `archive/nota-v1-final` at `60f1ef61534b6f8c4270804c85b1eca6a5b2a030`. Keeping independent observations protects against changing both comparison columns together.

- [Audio reference](../../packages/platform/test/parity.json) records the Workshop settings. [Service tests](../../packages/platform/test/audio.test.mjs) check the actual Web Audio graph requests, envelopes, filtering, cue spacing, percussion, voice limit and cleanup against that data. Run `npm test`.
- [Browser reference](../../scripts/parity/workshop.mjs) uses Chromium measurements at 1440 × 900. With a starting value of 60, a 48 px upward drag reaches 80 and repeating it with Shift reaches 82. Clicks 1 px inside the fader ends produce 99 and 1. Run `npm run build:storybook` and `npm run test:storybook` to compare both columns, motion preferences and browser audio activation.
- [Unpublished prototype settings](../../scripts/parity/prototype.json) preserve the earlier four-lesson demo's different timbres and click profile as archival data alongside Workshop and chord-room timings. The [recovered practice rules](../../packages/core/src/practice.js) retain its 300 ms lead-in, four count-in beats, eight targets and one-to-one tap score. These rules do not change Pilot grading or the Workshop rhythm pad.

Before acceptance, the product owner should compare the reference build and candidate on the same headphones, speakers and touch hardware at matching levels. Check the click balance, piano and guitar decay, release, mute, fine drag, detents, simultaneous touches and perceived latency. Automated graph and browser checks cannot establish listening quality or physical touch acceptance.
