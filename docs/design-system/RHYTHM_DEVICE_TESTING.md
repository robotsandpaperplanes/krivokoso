# Rhythm physical-device testing

Use the candidate app and Storybook on iPhone or iPad Safari, Android Chrome, and desktop Safari, Firefox and Chromium. Record the device, OS, browser version, input method, audio output, sound settings and build commit. Test built-in speakers, wired output and Bluetooth separately.

| Scenario | What to verify on hardware |
| --- | --- |
| Timing and mix | At 40, 96 and 200 BPM, listen for a stable pulse, difference between all three audible accent levels, mute, a joined span and a cross-group tie. Compare 6/8 dotted-quarter pulses and 8/8 groupings. Check count-in, guide balance, pad strike and optional tactile cues. Compare Piano and Guitar against the previous release. |
| Touch and keyboard | Verify taps, scroll gestures starting on the pad, accidental touches, drag cancellation, and tempo and accent detents. At a narrow width, reach every fader and bridge without page overflow. Try Enter, Space, long key holds, mouse and physical touch. Check focus and announcements with VoiceOver and TalkBack. |
| Interruption and recovery | Switch instrument, navigate back, switch browser tabs, lock and unlock the device, disconnect and reconnect audio, and accept a call or other OS audio interruption. Check that outgoing sound ends and a fresh Play resumes from the downbeat. Try mute, rapid tempo edits and repeated Play/Stop during the count-in and while queued sounds are audible. |
| Hearing and display alignment | Observe cursor and audio together in all modes. Inspect the first onset after a restart and the last of a practice round. Repeat with battery saving and under load, with and without Bluetooth. Document plain-language listening observations alongside any recordings. |

## Latency measurement

The timing comparison uses a Web Audio output timestamp when available and a render-clock correlation otherwise. It estimates when the reference reaches the browser-reported output clock. DOM timestamps represent browser input events. Neither browser API measures when sound reaches the listener or when a physical contact begins. The fallback includes unmeasured output lag. Input hardware, browser dispatch, the output stack, Bluetooth buffering, screen refresh and capture equipment can add varying delays. The app does not apply a calibrated per-device correction.

For end-to-end measurements, record the audible click and a sensor or electrical marker for the physical tap on the same independent recorder. Use the same input/output configuration throughout a series. Compare those offsets with the signed browser results. Record the capture sample rate, the audio route, the onset-detection method, the number of trials, median, spread and outliers. A high-frame-rate camera or photocell can separately check screen-to-audio alignment. Repeat after changing audio routes or enabling battery saving.

These checks require physical hardware. The automated [verification report](RHYTHM_ENGINE_VERIFICATION.md) logs scheduling, clock correlation and input behavior in a browser test environment.

## Evidence needed for acceptance

- Record one passing run per supported device and browser combination for touch or keyboard input, meter and accent playback, Stop, route changes and audio interruption recovery. Record failures with the exact audio route and reproduction steps.
- Measure built-in, wired and Bluetooth outputs separately. Compare the signed app result with the independently recorded tap-to-click offset. Report signed bias and the spread of absolute error, including the 95th percentile, alongside cursor-to-audio offset and any audio dropouts.
- Review the observed timing distributions against the agreed limits for each supported audio route before accepting device timing. The automated tests leave these hardware checks and numerical acceptance limits open.
