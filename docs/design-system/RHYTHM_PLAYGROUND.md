# Rhythm Playground

Open **Musical Instruments → Rhythm Playground** in Storybook. The prototype uses Nota’s controls, dark and light materials, typography and optional tactile cues. The learner route keeps the existing Rhythm preview.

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

The groupings in additive and long meters are prototype choices. In 8/8 the equal eighth-note clock supports uneven felt groups. In 6/8 the cursor advances every third of a dotted-quarter pulse. The guide lamp flashes briefly on each tempo pulse. The Metronome mode gives every grid unit an independent accent for visualizing subdivisions and bypasses joins. The Sequencer and Tap-along modes show the edited pattern, with an independent metronome guide.

- Accent detents are **0 mute**, **1 soft**, **2 medium** and **3 strong**, from bottom to top. Up/Down, Home/End and direct pointer position use the same four stops.
- A bridge joins two adjacent cells. A connected span takes its attack or rest from its first cell. Continuation faders retain editable stored values, which resume their own attack behavior on splitting. Meter changes preserve each edited pattern for the mounted instance.
- In 4/4, unjoined sounding cells spell four quarters. Joining the first pair spells a half plus two quarters, joining both pairs spells two halves, and joining the full bar spells a whole. A dotted symbol represents a single longer duration where convention permits. A tie across a metric division connects two symbols representing one sounded span. A rest may be split for clarity but is never tied. A full-measure rest uses the standard whole-rest symbol.
- The canonical tempo knob supports drag, Shift for fine movement and Page keys for larger increments. Changing tempo, meter or mode stops the cursor so the readout and running preview share the same tempo. Play starts or restarts at the first cell. Stop, backgrounding and unmount end the preview.
- The practice pad accepts one native activation per tap, Enter or Space. The live counter reflects local input only. Timing Comparison shows a fixed 4/4 example at 96 BPM and identifies it as sample data. Its lanes and result list show expected onsets, taps, early and late offsets, a miss and an extra tap. The signed difference is tap time minus expected time. The fixture carries no velocity score and remains independent of the current tempo, pattern and taps.

## Component contracts

Import the rhythm prototype and its views from `@nota/ui-kit/instruments/rhythm`. Place a single Rhythm Playground inside a host-supplied Instrument Viewport using `withinViewport`, or let the standalone component supply the viewport. The host provides language via `NotaLocaleProvider`, theme on the frame and an optional `InteractionSoundScope`. English, Russian and Spanish use the same stable meter and mode IDs.

| Component | State received | Events or behavior |
| --- | --- | --- |
| `TimeSignatureSelector` | `value: MeterId`, `disabled?` | `onValueChange(meter)`. Canonical Select manages popup and focus. |
| `TempoControl` | `bpm`, `unit`, `disabled?` | `onBpmChange(bpm)`. Canonical RotaryKnob handles 40–200 BPM and detents. |
| `AccentFader` | One-based `step`, `accent`, `continuation?`, `disabled?` | `onAccentChange(accent)`. SteppedFader’s accent face labels all four positions. |
| `RhythmStep` | One-based step, stored accent, continuation, playhead and attack flags | `onAccentChange(accent)`. The attack indicator is independent of focus. |
| `StepGroupingConnector` | One-based left step, `joined`, `disabled?` | `onJoinedChange(joined)`. The native toggle exposes `aria-pressed`. |
| `RhythmSequencer` | `meter`, `pattern`, optional zero-based `playhead`, `guidePulse`, `disabled` and `bridgeDisabled` | `onAccentChange(index, accent)` and `onBridgeChange(index, joined)` use zero-based indices. |
| `RhythmicNotationPreview` | `marks` and number of grid `units` | Renders readable symbols and their accessible note, rest and tie descriptions. |
| `TransportControls` | `playing`, `disabled?` | `onPlay()`, `onStop()`. The prototype reports visual playback status. |
| `PracticePad` | `count`, `disabled?` | `onTap()`. Native momentary activation, scoped to the focused pad. |
| `TimingComparison` | `example` with meter, BPM, positive duration, expected/tap pairs and extras in milliseconds | Renders signed offsets and event positions from supplied data. |
| `RhythmPlayground` | `initialMeter`, `initialBpm`, `initialMode`, `initialPattern`, `timingExample`, `showTimingInitially`, `disabled`, `withinViewport` | Composes the above with local state and a paint-clock cursor. Initial properties seed the mounted instance. |

See the [integration plan and audit gates](RHYTHM_ENGINE_INTEGRATION.md) and [verification report](RHYTHM_VERIFICATION.md).
