# Nota technical decisions

| Area | Decision and rationale |
| --- | --- |
| Hosting | One React and Vite workspace serves learner routes at root. Temporary redirects support rollback. The separate protected Storybook project has no learner startup or account configuration. |
| Controls | Native custom elements retain pointer capture, independent voices and material transitions. React owns composition, props, contextual formatting and cleanup. Native fields and Base UI remain behind the UI Kit API. |
| Course presentation | Typed React views replace the imperative DOM renderer. The host supplies links, evidence and localized metadata. |
| Styling | Static component selectors under one theme entry replace build plugins. Loading rules in one order prevents competing chunks from overriding focus and contrast tokens. |
| Sound | A shared platform service lazily activates the original Workshop synthesis. Timed examples carry explicit duration, optional spacing and timbre. |
| Evidence | The immutable archive, independent motion and audio fixtures and rendered comparisons preserve behavior without a parallel implementation. |
| Persistence | Keep the same IndexedDB keys and transaction model. Identity, account import, study export and progress have different consent and compatibility requirements. |
| Learning policy | Course progress counts committed outcomes for published lesson revisions. Existing Pilot research, its suggested schedule, prerequisites and future progression policies retain their separate ownership. |
| Content publication | The 2026-12-12 Pilot brief authorizes extraction of the ten existing approved lessons. Keep one plain JSON catalog and a separate ordered manifest, locale metadata and revision ledger. Sharing the exact records preserves legacy research identifiers. A release check catches changed data under a published revision. |
| Repetition | Keep the current IndexedDB contract. Start a new run per repeat and retain the first completion for the same lesson revision. Course status derives from committed evidence. A changed revision receives a separate key. |
| Course and control parity | Source existing Russian titles and introductions from presentation-only overlays. Show the real completion count in embedded course details. Reserve mobile layout space for the illustration and the full interval readout without altering instrument geometry, knob behavior, audio or typography. |
