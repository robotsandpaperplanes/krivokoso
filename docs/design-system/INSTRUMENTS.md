# Instruments and Unified Instrument Viewport

[PianoRoll and GuitarFretboard](../../packages/ui-kit/src/instruments/Instrument.tsx) sit directly inside InstrumentViewport with a descriptive group label. The [shared stylesheet](../../packages/ui-kit/src/theme/instrument-viewport.css) reserves the larger surface, padding and scroll rail for either instrument. Hit targets start at 44 px for fine pointers and 56 px for coarse pointers. Narrow screens scroll within the instrument. Keep a single visible child. Host feedback belongs outside the reserved geometry.

- Piano covers MIDI 60–84. Left and Right move chromatically. Home and End reach endpoints. Letter shortcuts default to the focused instrument.
- Guitar covers six strings E4, B3, G3, D3, A2, E2 and frets 0–12. Arrow keys move by string and fret. Home and End move along a string. Equal pitches can belong to distinct held voices.
- Both support pointer glissando, keyboard hold and release, independent labels, disabled mode, feedback and exact or pitch-class highlights. Release by voice ID. A note-on includes MIDI, voice ID, timbre and input source. The host supplies playback and decides whether an input counts toward an answer.
- [Free exploration](../../apps/web/src/playground.tsx) uses [pure patterns](../../packages/core/src/patterns.js) for major and natural minor scales, four triad qualities and 0–12 semitone intervals. Chords sound together for 850 ms. Sequential notes sound for 330 ms with 380 ms spacing. Mute, navigation and backgrounding cancel playback.
- [RhythmPad](../../packages/ui-kit/src/instruments/RhythmPad.tsx) retains free strikes, a four-beat count-in, eight targets, 40–200 BPM and its own single-hit judgment. The [earlier studio exercise](../../packages/core/src/practice.js) uses a separate one-to-one score and instrument reachability rules. Neither defines a general Pilot assessment. The Rhythm page remains a preview.
- [TheoryExplainer](../../packages/ui-kit/src/theory/TheoryExplainer.tsx) renders the eight original scenes or a configured pitch structure. The [layout](../../packages/core/src/kit-interval-layout.js) uses cumulative MIDI distances, independent of enharmonic labels. Hosts receive timed frames and stop requests.

The [Rhythm Playground](RHYTHM_PLAYGROUND.md) prototype extends the viewport with a meter-aware accent rail, notation, visual transport and a host-driven tap pad.
See [browser evidence](VERIFICATION.md), [audio contracts](INTERACTION_SOUND.md) and [archival widgets](COMPONENT_AUDIT.md#archival-evidence).
