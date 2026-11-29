# Nota interface kit

The workshop at `/kit` is the first interactive component collection for Nota. It uses native custom elements, CSS, and Web Audio, without dependencies. It is separate from the existing lesson UI.

## Design and sizing

Ash-blue metal panels, ivory controls, amber state lights, knurled knobs, walnut cheeks around the piano, and a mahogany fretboard. Textures and physical details are CSS/SVG and stay sharp when scaled. Fraunces, DM Sans, and DM Mono have local system fallbacks.

`--nk-scale` scales visual details. `--nk-hit` sets minimum control height, segment width, black-key width, and fret-cell size. The workshop uses `hitSize(mode, scale)` from `kit-model.js`: PC targets never shrink below 44 CSS pixels, touch targets never below 56. Scaling above 100% increases both. Auto uses the primary pointer's coarse/fine media query; a manual override supports hybrid devices. Large keyboards and fretboards scroll inside their panels instead of squeezing targets or overlapping hit areas. A scroll rail remains available because playable surfaces use pointer capture for glissando.

Use [Instrument Viewport](COMPONENT_LIBRARY.md#instrument-viewport) when piano and fretboard share a space. Both controls fill the same responsive slot, with space reserved for the scroll rail.

## Use a control

Load `src/kit.css` and import `src/kit-elements.js`. The stylesheet includes the workshop layout and shared typography; scope or split those global rules when integrating it into another page.

```html
<nota-button label="Play" icon="play" tone="amber"></nota-button>
<nota-toggle label="Metronome" checked></nota-toggle>
<nota-segments label="Voice" value="piano"
  options='[{"value":"piano","label":"Piano"},{"value":"guitar","label":"Guitar"}]'>
</nota-segments>
<nota-knob label="Tone" min="0" max="100" step="0.1" value="60"></nota-knob>
<nota-knob label="Pitch, 25 positions" min="0" max="24" positions="25"
  value="12" format="note" base-note="48"></nota-knob>
<nota-fader label="Level" min="0" max="100" step="1" value="65"></nota-fader>
<nota-piano labels></nota-piano>
<nota-fretboard labels></nota-fretboard>
```

All controls accept `disabled`. Buttons accept `label`, `icon` (`play`, `stop`, `arrow`, `reset`, `sound`), and `tone` (ivory default, `dark`, `amber`). Toggles accept `checked` and `variant="rocker"`. Segments accept up to four `{value, label}` entries in a JSON `options` attribute. Define options and range configuration before attaching a control; runtime updates to these structural attributes are not supported in this first version. `value`, `checked`, `labels`, and `disabled` can be updated through their corresponding properties/attributes.

## Events

Events bubble and cross component boundaries. Programmatic value changes update the display without emitting user input events.

| Control | Event | `event.detail` |
| --- | --- | --- |
| Button | `activate` | `{value}` |
| Toggle | `input`, `change` | `{value: boolean}` |
| Segments | `input`, `change` | `{value: string}` |
| Knob, fader | `input` while changing; `change` on commit | `{value: number, source: 'pointer' or 'keyboard'}` |
| Piano, fretboard | `noteon` | `{midi, voiceId, timbre, source}` |
| Piano, fretboard | `noteoff` | `{midi, voiceId}` plus internal note metadata |

## Sound

Controls emit events independently of sound. The workshop's `kit-app.js` connects them to `KitAudio` from `kit-audio.js`:

```js
import { KitAudio } from './src/kit-audio.js';
const audio = new KitAudio();
document.addEventListener('noteon', ({detail}) => {
  audio.startNote(detail.midi, detail.timbre, detail.voiceId);
});
document.addEventListener('noteoff', ({detail}) => audio.endNote(detail.voiceId));
```

Audio initializes on interaction. `effect('press' | 'switch' | 'detent')` provides synthesized hardware feedback. `note(midi, timbre, durationMs)`, `setLevel(0…100)`, `setTone(0…100)`, `setMuted(boolean)`, `stopAll()`, and `beat(accent)` support previews and exercises. `audio.feedback = false` silences only UI clicks. Tones are synthesized rather than recorded piano/guitar samples. The workshop stops playback when hidden or unfocused; no microphone or audio permissions are needed.

## Input

- Buttons and switches: click/tap, Enter, Space.
- Segments: arrows wrap through positions; Home/End select the endpoints.
- Knobs: drag up/right to increase and down/left to decrease. Shift gives finer continuous movement. Arrows adjust, Shift+arrow fine-tunes continuous values, Page Up/Down moves five increments, Home/End selects endpoints. The pitch knob has exactly 25 values, 0–24, previewing C3–C5.
- Fader: tap or drag vertically. Arrows, Page Up/Down, Home/End also work.
- Piano: C4–C6, 25 notes. Hold a pointer or key to play; release stops the voice. Multiple pointer IDs support chords. A/S/D/F/G/H/J/K/L/;/′ play successive white notes through F5; W/E/T/Y/U/O/P play the corresponding black notes through D♯5. Arrow keys move chromatically, Home/End reach endpoints, Space/Enter plays the focused note.
- Guitar: six strings in standard tuning, high E on top; frets 0–12 inclusive. Fret 0 is the open string, fret 12 is one octave higher. Arrows move across frets/strings; Home/End reach frets 0/12; Space/Enter plucks. Pointer dragging slides across notes.

Range controls have slider roles and accessible values; segments use radiogroup/radio semantics; toggles use switch semantics. Instruments use roving focus, readable note names, pointer cancellation, and visibility/blur cleanup. Reduced-motion preferences are respected.

## Learning components and digital display

Also import `src/kit-learning.js` and `src/kit-display.js` for:

```html
<nota-rhythm-pad tempo="90"></nota-rhythm-pad>
<nota-chord-builder></nota-chord-builder>
<nota-interval-meter value="4"></nota-interval-meter>
<nota-lesson-display interval="4"></nota-lesson-display>
```

- The rhythm pad emits `padstrike`, `audio-unlock`, and `rhythmbeat` (`{accent, delay}` in seconds). It plays freely or scores eight beats after four count-in clicks. Timing uses a monotonic clock and audio lookahead. `stop()` cancels the round; disconnect, focus loss, and hiding the page also cancel it. Use Space/Enter while the pad is focused. Audio-device latency is not calibrated.
- The chord builder supports C major/minor exercises, three independently selectable notes, chord recognition, listening, clearing, and checking. The interval meter covers 0–12 semitones, individual-note/together/sequential listening, and a perfect-fifth exercise. Both emit `audition` (`{notes, pattern}`); checking emits `answer` (`{correct, exercise}`). The meter also emits `input` and `change` with `{value}`.
- The lesson display shows one of five short sentences using Previous/Next, a seven-segment step counter, interval information, and a separate live chord area. `setNotes(midiArray)` updates sounding notes and chord recognition; an empty array clears the current chord. Two sounding notes temporarily show their live interval. The `interval` attribute supplies the explored interval when not playing two notes. `KitAudio` publishes `nota-audio-notes` on `window`, synchronized to its active voices; the showcase connects that event to the display.

## Shared visual states

Mouse hover uses a warm illuminated edge and subtle brightness, with no audio event. Pressed controls depress; selected buttons/notes keep a lamp lit. Keyboard focus has a solid outer outline, distinct from hover. Disabled controls remain dim and do not respond. Hover styles are limited to devices with a fine pointer and hover support; reduced-motion preferences remove transitions.

Every kit custom element supports `feedback="success"` or `feedback="retry"` with `feedback-message="…"`, plus `setFeedback(state, message)` and `clearFeedback()`. Feedback includes a symbol, a text message in a live status region, and a color accent. Child controls reference that message through `aria-describedby`. Runtime feedback does not change the control's value or play a sound. Buttons also support `toggle` and `selected` attributes with `aria-pressed` semantics. The state gallery uses `data-preview-state` only to hold hover/pressed/focus examples for comparison.

## Validation

`npm run check` checks JavaScript syntax. `npm test` checks the 25-position model, continuous/fine dragging, fader mapping, piano layout, octave-correct fret pitches, and target-size floors. `npm run build` creates the static site and self-contained kit page. Responsive layout and controls are checked in the desktop browser; simultaneous physical touches and device-specific audio latency still need testing on actual phones/tablets.

## Language and note naming

The workshop and `/lesson` share two independent preferences: English/Russian/Spanish and letter names/solfège. `kit-i18n.js` keeps MIDI numbers and scoring separate from labels. Solfège uses Cyrillic syllables in Russian and Latin syllables in English/Spanish; accidentals and octave numbers remain intact. Preferences are saved under `nota-kit-preferences-v1` in browser storage, with a session-only fallback when storage is blocked. Controls update text and accessible names in place, keeping focus, current values, lesson step, and exercise answers.

## Lesson room

Open `/lesson` (or standalone `dist/nota-lesson.html`) for the first-chord room, composed from the two shared displays and playable instruments. `<nota-lesson-room>` coordinates the existing child elements; it does not rebuild their DOM when changing stages.

- The explanation stage embeds `<nota-explainer topic="chord">`: three selectable steps, Previous/Next and synchronized listening. The optional `complete-label` attribute changes the last action to “To practice” while preserving the workshop's default “Got it / Start again” behavior.
- Completing the explanation unlocks practice. Its display, controls and full-width piano/fretboard slide up together. The explanation folds into a summary with a return button. Returning preserves the explanation step and collected notes; hidden instruments are disabled, including keyboard shortcuts. Reduced-motion settings remove the entrance animation.
- `<nota-lesson-display mode="practice">` keeps the digital readouts and accepts `setPractice({count, message, status})` for the collected-note count and task feedback. Its teaching navigation is hidden in room CSS. `setNotes()` continues to show sounding notes and intervals.
- Play three different notes to collect a chord, then listen/check/clear. Any octave is accepted on the guitar. A fourth distinct note replaces the oldest. Example playback updates the live display without adding notes to the answer. Successful checking shows completion and a repeat action; incorrect answers retain the notes and show a hint.
- Instrument changes stop all audio and start a fresh attempt on the other instrument. Language/notation changes preserve stage and answer. Completion is session-local; reload starts with the explanation. This prototype does not yet save course progress or unlock other lessons.

The room emits `roomphase` with `{phase: 'explanation' | 'practice'}` and `roomcomplete` on a newly successful check. The app owns audio and task evaluation. Explanation timelines, held notes and previews stop when leaving their stage or losing page focus.

Room composition is in `src/lesson-room.js` and `src/lesson-room.css`; integration is in `lesson.html` and `src/lesson-app.js`. Content determines monitor height: short windows scroll rather than collapsing the display. Narrow windows stack the controls and scroll the instruments internally.

Verified in the browser: explanation step navigation, entering practice, retry/success, returning with retained notes, replay, piano/guitar switching and guitar pitch-class scoring, language and notation changes. Responsive checks include 1280×800, 1600×900 and a 390px narrow window. Physical multi-touch and device-specific audio latency still need real-device testing.


## Explanation monitor

Open `/kit#explanation-screen` for the extended teaching component. It is a separate display from the live interval/chord readout: short copy, a vector diagram, a takeaway and three incremental steps. The monitor grows with its content rather than clipping it to a fixed height.

```html
<link rel="stylesheet" href="/src/kit-explainer.css">
<nota-explainer topic="chord"></nota-explainer>
```

Import `src/kit-explainer.js` alongside the shared kit. Add `catalog` to show the workshop heading and topic selector. Without it, the component displays only its chosen teaching topic and navigation, ready for embedding before practice. The eight topic values are `pitch`, `semitone`, `interval`, `chord`, `quality`, `scale`, `rhythm`, and `tempo`. Changing `topic` starts that fragment at its first step; `changeStep(0…2)` selects a step. `disabled` disables controls. “Got it” shows the completed fragment state; “Start again” reopens it. Completion is a prototype UI state, not stored lesson progress.

Copy and musical timelines are in `kit-explainer-data.js`. Text is authored as small cards in English, Russian and Spanish, with note names supplied by the independent kit notation preference. Current topic/step survive preference changes; playback stops when they change. Diagrams use scalable SVG with accessible descriptions and an internally scrollable, keyboard-accessible viewport on narrow screens. Controls share the kit hit-target variable, hover glow and focus outline. Reduced motion keeps the static highlighting.

Sound is connected by the host: `explainstart` initializes playback, `explainframe` supplies `{at, duration, notes?, percussion?, accent?, beat?, rest?}`, and `explainstop` cancels preview voices. Durations are milliseconds. The workshop uses the shared `KitAudio`, timbre, level and mute controls. Silent rhythm frames have an empty note array; their time is preserved. `explainstep` emits `{topic, step}` and `explaincomplete` emits `{topic}` so a future lesson can transition to its own practice stage. `stop()` cancels pending frames, and disconnect/blur/visibility changes clean up playback. Nothing plays automatically.

Validation includes rhythm-bar duration and silence, BPM spacing, the major/minor third change, scale intervals, browser topic/step navigation, completion, localization, playback highlighting and responsive hit areas. The standalone `dist/nota-kit.html` bundles the new module and its styles.
