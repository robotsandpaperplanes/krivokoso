# Nota

A frontend prototype for people taking their first steps in music. Built around trying, listening, and discovering instead of watching long lessons.

## Run locally

Node.js 20 or newer is required. There are no package dependencies to install.

```sh
npm run dev
```

Open **http://localhost:5173**. Set `PORT=5174 npm run dev` to use another port.

## Interface workshop

Open **http://localhost:5173/kit** for the playable interface kit: ash-blue panels, ivory buttons, walnut piano sides, and a mahogany fretboard. Try buttons, toggles, 2/3/4-way segmented controls, a continuous knob, a 25-position pitch knob, a fader, the piano, and frets 0–12 on all six guitar strings.

Switch between Auto, PC, and Touch targets, adjust control size from 85–140%, and reveal hit areas. Sound starts with your first interaction. The sound button mutes everything; the UI sounds switch only mutes control clicks. Instrument keys support held notes, chords, and sliding between notes. Narrow screens have a separate scroll rail beneath each instrument.

The controls are reusable custom elements, independent of the lesson application. See [INTERFACE-KIT.md](https://github.com/robotsandpaperplanes/krivokoso/blob/60f1ef61534b6f8c4270804c85b1eca6a5b2a030/ui/INTERFACE-KIT.md) for attributes, events, keyboard controls, and integration examples.

The learning section adds a rhythm pad with a four-beat count-in and an eight-beat exercise, a three-note chord builder, and an interval meter covering unison through octave. A digital lesson display presents one sentence at a time, shows the explored interval, and follows the notes/chord currently sounding. The state gallery documents resting, silent hover, pressed, selected, unavailable, keyboard focus, correct, and retry states.

## Explore the prototype

- **Learn:** playable two-octave piano, standard-tuned mahogany guitar fretboard, and four short lessons.
- **Meet the notes:** find C, D, and E with immediate feedback.
- **Find your rhythm:** a four-beat count-in, eight tapping beats, adjustable tempo, and timing feedback.
- **A little distance:** discover a major second, major third, and perfect fifth.
- **Better together:** build C major one note at a time and hear the result.
- **Practice studio:** freely play either instrument, compare major and minor chords, and use a metronome.
- **Your progress:** lesson completion, XP, and played-note counts stored in this browser.

Piano shortcuts: **A S D F G H J K** play C D E F G A B C; **W E T Y U** play the intervening black keys. Click or tap to play either instrument. Use **Space** during the rhythm exercise. Escape closes a lesson.

## Scope

This is a local interface prototype. No backend, account system, database, analytics, microphone capture, or MIDI integration is included. Sound is synthesized with the Web Audio API, not recorded instrument samples. Rhythm timing is approximate and can be affected by a device's output latency. Progress is saved in localStorage and does not sync between browsers or devices. Google Fonts enhance typography when online; system fonts are the fallback.

On small screens, the instrument scrolls horizontally so keys and frets remain usable. Navigation moves to the bottom of the screen. Guided lessons support keyboard focus, Escape to close, and live feedback.

## Files

- `index.html` — page shell
- `src/app.js` — screens, instrument controls, lesson state, and progress
- `src/music.js` — note helpers, lesson content, and timing score calculation
- `src/audio.js` — synthesized piano/guitar tones and metronome clicks
- `src/styles.css` — responsive dark interface and instrument rendering
- `scripts/serve.mjs` — dependency-free local development server
- `scripts/build.mjs` — static build output

## Validation and build

```sh
npm run check
npm test
npm run build
```

The build writes to `dist/`, suitable for a static host later. `dist/nota.html` contains the lessons and `dist/nota-kit.html` contains the interface kit as self-contained pages. The normal static route for the kit is `/kit.html`; the development server also supports `/kit`. Source files are served directly while developing; reload the browser after an edit.

## Sensible next iterations

1. Refine the interface and lesson pacing with beginner feedback.
2. Add a deeper curriculum, melodies, and guitar-specific finger-position guidance.
3. Improve sound with recorded samples and optionally add MIDI input.
4. Add accounts, a database, and synchronized progress once the experience feels right.
