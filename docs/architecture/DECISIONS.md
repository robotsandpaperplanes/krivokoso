# Nota V2 technical decisions

| Area | Decision and trade-off |
| --- | --- |
| Composition | Use the Storybook baseline's React and Vite in an npm workspace. Native history and anchor navigation meet the current route needs. There is no new framework dependency. |
| Course and lesson presentation | Reuse canonical course patterns and replace the canonical Learning Block's prototype renderer bridge with typed composition of the same Nota controls. Storybook and the V2 page exercise the same implementation. Legacy DOM lesson hosts continue to work against the extracted rules. |
| Tactile controls | Keep the established Web Components and their scoped material styles. Their cables to legacy kit primitives, localizer and CSS remain documented. The canonical wrapper owns the temporary integration surface. |
| Audio | Move KitAudio into the platform workspace while preserving its synthesis, gain, timing, and feedback cues. Use one lazy browser audio service per V2 runtime and per interactive Storybook specimen. The service owns preview scheduling and lifecycle cleanup. |
| Music and lessons | Move the existing musical rules, schema validator and lesson session to core. Reuse grader and version checks. V2 adds command dispatch, typed serialized identities and validation for attempt history. Compatibility exports and the existing standalone builder retain legacy entry points. |
| Persistence | Choose IndexedDB for atomic multi-record writes, conflict detection and an explicit desktop/remote replacement seam. The first slice keeps data within the preview origin. The memory repository provides the same port for tests. |
| Hosting | Ship the V2 bundle at `/v2/` using static Vercel rewrites. The existing Vercel project remains the production app lane and builds the bundle alongside the legacy pages. Storybook keeps its independent Vercel project and watches its new shared code inputs. |
| Learning policy | Course progress counts committed V2 outcomes for published lesson revisions. Existing Pilot research, its suggested schedule, prerequisites and future progression policies retain their separate ownership. |
