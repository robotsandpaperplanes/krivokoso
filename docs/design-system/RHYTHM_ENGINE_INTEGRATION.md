# Rhythm Engine integration

The Storybook prototype has an unscheduled visual cursor and deterministic timing examples. It exercises view and interaction contracts before scheduling and assessment are introduced.

## Ownership and data flow

1. **Music model in core.** Validate meter, grid unit, grouping and tempo unit as separate fields. Keep event positions in integer grid units, or a finer rational tick domain if subdivisions expand. Derive note/rest spans from accents and bridges. Preserve stored values in joined cells. Export notation spelling and an onset projection from the same pure model. The projected attacks and releases for a tied span have one voice lifetime.
2. **Host transport.** Start on a user gesture with an immutable run ID, pattern revision, BPM, tempo unit, mode and metronome configuration. Convert the grid with `secondsPerStep = 60 / bpm × gridDuration / tempoUnitDuration`. Define the first audio-clock epoch after activation and use it for the cursor and capture window. Choose an explicit policy for edits during playback, such as restart or apply at the next bar, with the active value shown until it changes.
3. **Platform audio.** Extend the existing AudioService with bounded lookahead and absolute audio-clock events. Keep onsets, holds, releases, guide clicks and UI cues distinct by request ownership. Return transport snapshots tied to the audio clock. Invalidate the run on Stop, replacement, mute, route exit, suspension or disposal. Cancel sounds already queued inside lookahead as well as future work.
4. **Capture and assessment.** Tap events report input timestamps in a monotonic browser timebase and pointer/keyboard source. Platform provides a clock correlation to the run’s audio epoch and an explicit policy for output/input latency compensation. The pure assessment consumes target onsets and observed input times. It must match at most one tap to each target, preserve misses and extras, expose signed offsets with declared windows, and keep input velocity out of grading unless there is a supported calibrated input contract. Treat scoring rules and adaptation as separate approval decisions.
5. **UI projection.** Provide discrete cursor snapshots, editable or frozen pattern state, transport state and localized results. Update the playhead and pulse indicator when values change. Retain focus and labels when the renderer updates. Call the shared sound scope for tactile cues. Use measured-dataset and fixture provenance as a distinct field at the result boundary.

## Deferred audit findings

| Finding | Subsequent work and exit criteria |
| --- | --- |
| **F16** · Disabled range still edits during capture | The shared range now ends capture on disable and commits the last enabled value once. Carry the regression check into engine-driven state transitions. Test disable during drag, lost capture, pointer cancel, blur, unmount and restore. Avoid overwriting a run snapshot when a last-enabled UI value commits. |
| **F17** · Main-thread stalls can bunch attacks | Production launch gate. Schedule and release on a common audio epoch. Stress with blocked UI, large tempo changes, long and dense rounds, missed wakeups, interruption and stop within lookahead. Assert stable spacing and cancellable scheduled work. |
| **F20** · Equivalent highlights cause redundant DOM updates | Verify unchanged rhythm cursor or pattern projections produce no repeated control mutations. Profile realistic updates before changing the existing piano and guitar rendering. If engine integration reuses their highlight APIs, compare equivalent normalized sets alongside locale, focus and disabled changes. |
| **F21** · Preview stop can release a held host voice | Production launch gate. Identify preview and transport ownership explicitly, independent of external voice IDs. Test concurrent held voices and previews, arbitrary IDs, transport replacement and Stop. |
| **F22** · Display BPM diverges from active period | Production launch gate. Bind BPM readout, tempo unit, cursor, guide and targets to the same active snapshot. Test editing and restart in every meter. Verify the legacy RhythmPad’s fixed round separately if it remains mounted in an integration path. |

Original evidence and reproduction details are in the [technical findings](../audit/FINDINGS.md#f16--p2--disabling-a-range-mid-drag-still-permits-changes) and [remediation plan](../audit/REMEDIATION_PLAN.md#3-can-be-addressed-during-future-feature-development). Clock stress, perceived sound, physical touch and latency need device evidence before production approval.
