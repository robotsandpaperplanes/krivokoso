# Migration boundaries and provenance

Export date: 2026-11-27 (Europe/Moscow).
Source: `/Users/js/Projects/nota`.
Latest implemented milestone available: composed lesson room, 2026-10-25.

## What changed in the export

Only documentation and packaging were added. The root README supplies current setup instructions; the original is at `docs/original/README.original.md`. All existing implementation, styling, content, scripts, tests, package.json, favicon and .gitignore bytes are retained. `SOURCE_MANIFEST.json` maps every original source file to its export location and hash. New docs and reference images do not load into the app.

The generated `dist/` was freshly reproduced from the copied source. It is a convenience artifact, not a new implementation. No dependency installation, redesign, refactor, runtime fix, new component or feature implementation was performed.

## Working versus conceptual material

`references/implemented/current/` contains the existing room explanation/practice screenshots and standalone explanation screenshot. These are historical QA captures of implemented views, not freshly recaptured in this export.

`references/implemented/historical/` preserves earlier kit and lesson screenshots. They provide context only; CSS/source and current room captures take precedence for migration.

`references/conceptual/dashboard/` contains:

- `exec-bf153f69-1c07-489f-98e2-a49bbdfd1fcd.png`: initial analog lesson-dashboard concept with text actions.
- `exec-c5b7200b-d66a-4b89-8c82-316543545d22.png`: later dashboard concept with keyboard/guitar completion pictograms and icon-based recap/replay actions. This is the latest dashboard image discussed, not implemented code.

`references/conceptual/historical-explorations/` contains the seven other available generated PNGs from this conversation. Their original filenames are retained; these are style explorations, not current runtime assets or approved additional components.

## Planned lesson, not implemented

The latest textual curriculum proposal is “12 steps to the next octave,” approximately 7–10 minutes: (1) hear lower/higher; (2) move one semitone using adjacent piano keys or neighboring frets on one string; (3) measure intervals as transitions, starting at zero; (4) climb 12 semitone steps; (5) observe repeating note names at a higher pitch; (6) find an octave from another starting note. The proposed recap is one octave-finding task. Chord construction follows in the next lesson. This summary records planning context only; it does not modify the first-chord room or its existing three-step data.

## Destination handoff

Extract the entire top-level folder and open it as the new project. Keep the three entry points and CSS cascade. Run the documented checks before future edits. Preserve the baseline first; subsequent redesigns or feature work should be explicitly separate changes. Do not use concept screenshots as evidence that course locking, recap or auth already exists.
