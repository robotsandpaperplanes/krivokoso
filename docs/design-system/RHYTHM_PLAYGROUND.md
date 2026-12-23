# Rhythm Playground

Open **Musical Instruments → Rhythm Playground** in Storybook or **Playground → Rhythm** in the Student Workspace. Both use Nota’s controls, dark and light materials, typography and optional tactile cues.

## Composition

Three layouts were considered using the checked-in Student Workspace and Workshop captures. The brief’s conceptual image was absent from the uploaded files.

| Composition | Desktop structure | Narrow-screen behavior | Decision |
| --- | --- | --- | --- |
| Tempo sidecar | Settings on the left. Faders, bridges and notation share a rail on the right. Transport runs beneath it. | Settings become a short two-column row. The sequence scrolls internally. | Selected for direct alignment of edits and notation, with the tempo dial visible alongside the entire measure. |
| Full-width settings row | Meter, dial, reference and modes occupy a broad top row above the measure. | Controls reflow into additional rows. | The full-width rail helps with eight columns. The large dial pushes the measure and transport farther down. |
| Practice beside score | Sequencer and notation sit on the left. Transport, pad and comparison occupy a separate right column. | The practice section follows the entire editor. | Useful when replaying practice results. It splits the transport from the measure and narrows the primary editor. |

```text
Tempo sidecar           Full-width settings row   Practice beside score
┌──────┬────────────┐   ┌─────────────────────┐   ┌────────────┬────────┐
│ Dial │ Faders     │   │ Meter    Dial Guide │   │ Faders     │ Pad    │
│Meter │ Bridges    │   ├─────────────────────┤   │ Bridges    │ Compare│
│Guide │ Notation   │   │ Faders              │   │ Notation   │        │
├──────┴────────────┤   │ Bridges · Notation  │   ├────────────┴────────┤
│ Transport · Pad  │   ├─────────────────────┤   │ Transport           │
└───────────────────┘   │ Transport · Pad     │   └─────────────────────┘
                        └─────────────────────┘
```

The ivory fader caps, physical throws and amber accents carry the hardware treatment. The focus outline identifies the control being edited. The lamp above each step identifies playback, with a brighter lamp on an attack. The rail preserves usable fader and bridge targets when it scrolls. A separate Storybook example uses the Student Workspace’s Playground Details navigation to switch between Piano, Guitar and Rhythm inside a single mounted Instrument Viewport.

## Musical interaction

| Meter | Editable units | Default accent groups | BPM reference |
| --- | --- | --- | --- |
| 4/4 | Four quarters | 1 + 1 + 1 + 1 | Quarter |
| 3/4 | Three quarters | 1 + 1 + 1 | Quarter |
| 2/4 | Two quarters | 1 + 1 | Quarter |
| 6/8 | Six eighths | 3 + 3 | Dotted quarter, two pulses per bar |
| 5/4 | Five quarters | 3 + 2 | Quarter |
| 6/4 | Six quarters | 3 + 3 | Quarter |
| 8/8 | Eight eighths | 3 + 3 + 2 | Eighth |

The Beat grouping selector changes the metric subdivisions and notation boundaries while keeping the tempo reference for the meter. In 8/8 the equal eighth-note clock supports uneven felt groups. In 6/8 the cursor advances every third of a dotted-quarter pulse. Metronome gives every grid unit an independent click accent and bypasses joins. Its optional tempo pulse light marks the tempo unit. Sequencer and Tap-along sound the edited pattern and offer an independent metronome guide.

- Accent detents are **0 mute**, **1 soft**, **2 medium** and **3 strong**, from bottom to top. Up/Down, Home/End and direct pointer position use the same four stops.
- A bridge joins two adjacent cells. A connected span takes its attack or rest from its first cell. Continuation faders retain editable stored values, which resume their own attack behavior on splitting. Meter changes preserve each edited pattern for the mounted instance.
- In 4/4, unjoined sounding cells spell four quarters. Joining the first pair spells a half plus two quarters, joining both pairs spells two halves, and joining the full bar spells a whole. A dotted symbol represents a single longer duration where convention permits. A tie across a metric division connects two symbols representing one sounded span. A rest may be split for clarity but is never tied. A full-measure rest uses the standard whole-rest symbol.
- The canonical tempo knob supports drag, Shift for fine movement and Page keys for larger increments. Edits stop the active run. Play starts or restarts at the first cell. The cursor follows the audio transport through each measure.
- The practice pad accepts a pointer press and release, Enter or Space. Tap-along gives a one-bar count-in and measures two bars of taps against the sounding pattern. The comparison shows expected onsets, signed offsets, misses and extra taps. Storybook shows a labeled 4/4 timing example before practice starts.

## Component contracts

Import the Rhythm Playground and its views from `@nota/ui-kit/instruments/rhythm`. Place it inside a host-supplied Instrument Viewport using `withinViewport`, or let the standalone component supply the viewport. The host provides an AudioService, language via `NotaLocaleProvider`, theme on the frame and an optional `InteractionSoundScope`. English, Russian and Spanish use the same stable meter and mode IDs.

| Component | State received | Events or behavior |
| --- | --- | --- |
| `TimeSignatureSelector` | `value: MeterId`, `disabled?` | `onValueChange(meter)`. Canonical Select manages popup and focus. |
| `BeatGroupingSelector` | Meter and current grouping | `onGroupsChange(groups)`. Canonical Select lists available groupings for the meter. |
| `TempoControl` | `bpm`, `unit`, `disabled?` | `onBpmChange(bpm)`. Canonical RotaryKnob handles 40–200 BPM and detents. |
| `AccentFader` | One-based `step`, `accent`, `continuation?`, `disabled?` | `onAccentChange(accent)`. SteppedFader’s accent face labels all four positions. |
| `RhythmStep` | One-based step, stored accent, continuation, playhead and attack flags | `onAccentChange(accent)`. The attack indicator is independent of focus. |
| `StepGroupingConnector` | One-based left step, `joined`, `disabled?` | `onJoinedChange(joined)`. The native toggle exposes `aria-pressed`. |
| `RhythmSequencer` | `meter`, `pattern`, optional zero-based `playhead`, `guidePulse`, `disabled` and `bridgeDisabled` | `onAccentChange(index, accent)` and `onBridgeChange(index, joined)` use zero-based indices. |
| `RhythmicNotationPreview` | `marks` and number of grid `units` | Renders readable symbols and their accessible note, rest and tie descriptions. |
| `TransportControls` | Transport status, count-in and disabled state | `onPlay()`, `onStop()`. Reports audio playback status. |
| `PracticePad` | `count`, `disabled?` | `onTap({ timestampMs, source })`. Keyboard activation is scoped to the focused pad. |
| `TimingComparison` | `result` with provenance, meter, BPM, duration, expected/tap pairs and extras in milliseconds | Renders signed offsets and event positions from supplied data. |
| `RhythmPlayground` | `audio`, initial meter, BPM, mode and pattern, fixture and viewport options | Composes the views with local editor state and the audio-clock cursor. Initial properties seed the mounted instance. |

See the [integration plan and audit gates](RHYTHM_ENGINE_INTEGRATION.md) and [verification report](RHYTHM_VERIFICATION.md).
