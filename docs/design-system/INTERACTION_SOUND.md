# Tactile feedback and the shared Audio Engine

Storybook's **Interaction Sound** example compares the original Workshop controls with the canonical Nota adapters. Both use the same registered Nota custom elements and the same KitAudio instance inside the example. The example uses explicit audio opt-in, independent mute and interface-feedback controls, and 0–100 output volume. A piano shares the opt-in, volume and mute. Settings live in the example and the application continues using its own current settings store. [Interactive comparison](../../packages/ui-kit/src/sound/InteractionSound.stories.tsx) · [Reference Workshop](../../ui/src/kit-app.js)

## Existing control and sound contracts

| Control | Reference behavior | Cue |
| --- | --- | --- |
| Button | Inner native button activates by click, Enter or Space. Optional toggle flips selected and aria-pressed. Pressed travel is 2 px with shadow and filter transitions; disabled suppresses activation. | Press on activate. |
| Switch | Native button exposes switch semantics. The input event is followed by change. Slide arm eases between positions; rocker is a structural variant. | Switch on change. |
| Segmented control | 2–4 stable values, one selected with roving focus. Arrow keys navigate and wrap, Home/End jump. Re-selecting the active value emits no change. | Switch on change. |
| Rotary knob | Pointer capture with fine Shift drag. The shared range math snaps and clamps. Rotary sweep spans −135° to 135°. Arrow keys move a step or continuous increment; Page keys multiply by five and Home/End select endpoints. Pointer edits emit input and one final change. The Workshop tone knob groups detents by four value units; pitch detents use the discrete positions. | Detent on changed bucket or discrete value. |
| Stepped fader | The same range contract and vertical thumb. Click or drag maps the slot coordinate to a snapped value. Keyboard supports arrows, PageUp/Down, Home/End and fine Shift. | Detent on actual input changes. The Workshop's standalone level fader also changes output gain. |

[Control markup and gesture handling](../../ui/src/kit-elements.js) · [Range normalization](../../ui/src/kit-model.js) · [Materials and motion](../../ui/src/kit.css)

KitAudio synthesizes control cues from existing noise through a bandpass into the shared master gain. Press, detent and switch frequencies are 1300, 2300 and 750 Hz. Press and detent peak at 0.1 and decay over about 25 ms. Switch peaks at 0.18 and decays over about 50 ms. Sources stop after 65 ms. The engine allows one cue every 35 ms per instance. The master gain follows output level × 0.55 and mute ramps to zero. Notes use the existing piano and guitar partials, level, voice bookkeeping and release envelopes. The shared scene therefore tests the actual audible implementation and rate limiting on both sides. [KitAudio source](../../ui/src/kit-audio.js)

## Provider and ownership

InteractionSoundProvider accepts controlled enabled, muted, volume, and feedback preferences. Enabled defaults to false. A host should change it after explicit opt-in. The provider creates its scoped engine lazily on the first permitted user interaction. Controls use useInteractionSound().play with press, switch, or detent. Hosts connect instrument noteOn/noteOff to the same service when they share sound settings. Outside a provider the sound requests are silent. No sound is emitted from hover, focus, initial state, prop synchronization, or disabled/reselected requests.

On blur, page hide and visibility change the scope stops held voices. Unmount closes the AudioContext and eliminates remaining scheduled playback. The prototype's original event wiring and engine stay available as references. The example's prototype column follows its original cue mapping and compares feedback under a common output volume. Its Level specimen controls its own value. The shared Volume input owns master gain for both columns and the piano. Changing Interface feedback leaves the piano eligible for playback. [Provider](../../packages/ui-kit/src/sound/InteractionSound.tsx) · [Scoped engine owner](../../packages/ui-kit/src/sound/scopedAudio.ts)

Actual sound depends on browser support and device output. Browser verification can observe context activation, source creation, filter values and gain automation. Listening quality, touch timing and physical device latency require separate validation.

## Motion and synthesis reference values

The knob computes the change as ((0.45 × horizontal travel − vertical travel) ÷ 240) × the configured range. Fine adjustment uses 2400 as the denominator, giving a tenth of normal drag sensitivity. The range snaps from its minimum to the nearest step, clamps to bounds, and rounds floating-point noise. Detents divide the range by positions minus one. The fader maps the vertical slot top to maximum and bottom to minimum, then applies the same snap and clamp. [Interaction math](../../ui/src/kit-model.js)

Button hover changes brightness over 120 ms. The 2 px press changes position and shadow over 80 ms. The sliding switch moves its arm over 130 ms. These reference transitions use the CSS default ease. Range and instrument value changes follow the pointer or key event directly. The preview removes the transition under reduced motion while preserving the discrete visual state and sound preference. [Control CSS](../../ui/src/kit.css) · [Reduced-motion bridge](../../packages/ui-kit/src/theme/components.css)

There are no recorded cues or samples. The Kit synthesizes piano from sine partial weights 1, 0.30, 0.09 and 0.025, and guitar from 1, 0.45, 0.24, 0.12 and 0.05. Their common attack reaches 0.21 in 8 ms. Guitar falls to 0.065 after 240 ms and piano after 450 ms. The note tails to silence over 7 s unless released earlier. Release ramps for 160 ms, and a 32-voice limit evicts the oldest held voice. Notes pass through low-pass tone shaping and compression before master gain. The 20 ms level and 15 ms mute time constants smooth the gain. Control feedback uses the independent noise envelopes described above. [Shared synthesis](../../ui/src/kit-audio.js)
