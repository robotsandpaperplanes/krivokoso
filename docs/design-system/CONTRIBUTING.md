# Developing the Nota UI Kit

Use Node 22.12+ and run `npm ci` followed by `npm run storybook` from the repository root. [Storybook](http://localhost:6006) hosts canonical examples, reference wiring and draft lesson preview. The toolbar changes preview language, notation and theme. Dark is the default.

1. Check the [inventory](COMPONENT_AUDIT.md). Extend an existing component first. Document the missing behavior before introducing a new primitive. Keep external headless dependencies behind the UI Kit API.
2. Define typed props and events, accessible names, keyboard and pointer behavior. Preserve focus, cleanup and disabled behavior. Pass locale with `NotaLocaleProvider` and cues through `InteractionSoundScope`. Keep persistence and application globals out of components.
3. Load `@nota/ui-kit/theme.css` once. Place `nota-theme nota-components` and `data-nota-theme` on the root. Use semantic variables and CSS Modules for new views. Keep physical geometry and light-DOM styling with their components. Fix a conflicting host selector at its source.
4. Add stories for meaningful variants, constrained widths, keyboard focus and user actions. Use play assertions for state changes and cleanup. Verify Russian and Spanish UI, independent notation, light and dark frames, reduced motion and contrast. Keep comparison evidence independent of the implementation.
5. Run the [root checks](../../README.md#develop-and-verify). Review captures, accessibility and [interaction and sound](INTERACTION_SOUND.md). Record any change to a protected characteristic and obtain product acceptance before release.

[Verification](VERIFICATION.md) · [Foundations](FOUNDATIONS.md) · [Protected deployment](VERCEL_STORYBOOK.md)
