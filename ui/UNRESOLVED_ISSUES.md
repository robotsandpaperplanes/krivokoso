# Unresolved issues and export limitations

This is a migration inventory, not a request to fix these items. The original export preserved runtime code; the later UI consolidation is documented separately in [COMPONENT_AUDIT.md](COMPONENT_AUDIT.md).

## Existing implementation boundaries

1. **Two application generations:** `/` uses the older `app.js`/`styles.css`; `/kit` and `/lesson` use the current ash-blue analog kit. Their layouts, audio classes and progress state are separate. Migration does not unify them.
2. **Curriculum mismatch with later plan:** the current room teaches a first C major chord. The later six-stage plan about pitch, semitone counting, twelve steps and octave repetition has not been implemented. The informal number-based interval vocabulary is also not implemented.
3. **Course dashboard:** sequential course locks, instrument-completion icons, per-lesson recap and full replay exist as concepts. The older root application's progress UI is not the proposed new dashboard. Room unlocking currently gates practice after explanation only; it does not unlock a course's next lesson.
4. **Persistence:** room completion and selected notes are session-local. The root app stores progress under `nota-progress-v1`; kit/room preferences use `nota-kit-preferences-v1`. There are no user accounts, server saves or cross-device synchronization.
5. **Device/audio validation:** synthesized audio, no latency calibration, no real MIDI/microphone. Physical multi-touch, real phone/tablet performance and device-specific latency still require hardware testing. Existing keyboard/focus/reduced-motion features do not constitute a completed accessibility audit; tiny engraved labels and status contrast merit future evaluation.
6. **Responsive height:** short windows may scroll vertically, especially for the six-string fretboard. Instruments may scroll horizontally. This preserves hit areas instead of shrinking/clipping displays. Historical screenshots can show older layouts; only the room screenshots in `references/implemented/current` represent the latest room iteration.
7. **Component configuration:** ranges/options and some cosmetic attributes are configured before connection; not every attribute is observed dynamically. CSS uses global selectors/light DOM and page-specific overrides. The room requires the specific `lesson.html` structure and IDs. These are preserved integration constraints, not framework-independent packaged components.
8. **Static deployment:** extensionless development aliases require host rewrite rules. Existing normal-page navigation remains root-relative. No Vercel/GitHub deployment configuration is supplied by the original source.
9. **Runtime declaration:** package.json says Node >=20, but `import.meta.dirname` used by scripts requires Node >=20.11. README states the effective minimum; package.json remains unchanged.
10. **Approval provenance:** the source repository has no commits. There is no formal approved tag, release or signed-off file manifest. Export uses the latest implemented local working tree, with per-file hashes; earlier image concepts remain labeled concepts.

## Cannot be exported as existing project material

- **Browser-local progress/settings:** live localStorage values are not source files, and no user-data export was requested. A new origin/browser starts with its own storage. Do not expect completion to transfer with this ZIP.
- **Remote fonts:** references and fallbacks are included, but no font binaries were locally bundled. Exact offline font rendering is unavailable in this export.
- **Git commit history:** none exists. `.git` administrative metadata is intentionally excluded; there are no commits to migrate. Initialize the destination repository if wanted.
- **Unbuilt feature code:** no source exists for the dashboard concepts, account screen, backend or planned octave curriculum. Only available concept images and a clearly labeled text-plan summary can be included.
- **Editable design masters:** no Figma/vector source for generated raster concepts was supplied. PNGs are included as images; live diagrams and CSS materials remain editable code.
- **External environment:** Node/npm binaries, browser installation, Codex conversation/session internals and OS configuration are not part of the application archive.

No source files, local runtime assets, tests, dependency declarations or build/server scripts found in the project were omitted. The original README is preserved under `docs/original/` and replaced at archive root with migration instructions. `.DS_Store` and old generated `dist/` were omitted; `dist/` was regenerated using the unchanged build script.

## Consolidation follow-up

The [component audit](COMPONENT_AUDIT.md#remaining-inconsistencies-and-missing-states) separately tracks structural-only configuration, global CSS, room-specific practice display styling, missing approved loading/error states and preview-language boundaries. Consolidation does not silently invent replacements for these states or generalize prototype exercise APIs.
