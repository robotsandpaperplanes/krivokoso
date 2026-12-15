# Nota visual foundations

Load the [UI Kit theme](../../packages/ui-kit/src/theme/index.css) in both hosts. The canvas starts dark. Storybook’s manager stays dark while preview examples follow the selected theme.

## Theme layers

| Layer | Responsibility |
| --- | --- |
| [Primitive](../../packages/ui-kit/src/theme/primitives.css) | Ash, ivory, amber, mint and coral scales, spacing, the 44/56px target floor, border width, radii, focus dimensions and motion values. |
| [Semantic](../../packages/ui-kit/src/theme/semantic.css) | Canvas, surface, raised and inset levels. Text hierarchy, interaction, selection, focus and feedback colors. Body, headings, captions and tabular readout type. |
| [Component](../../packages/ui-kit/src/theme/components.css) | Fixed sound/display materials and aliases for the runtime CSS custom properties required by existing light-DOM elements and the shared viewport. |

Apply `.nota-theme` as a root, with `data-nota-theme="dark"` or `data-nota-theme="light"`. Components consume semantic aliases. Add a component token when the contract needs a scoped knob, such as a unit size or a dedicated visualization role. The same component implementation runs under both themes. The Storybook toolbar sets theme and English/Russian context for the canvas.

The dark specification takes body canvas `#1a242d`, `#26333e` ash surface, `#2d3c48` raised surface and `#152631` recessed surface from existing Nota materials. Primary text is `#f0e6d4`. Proposed preview values are muted text `#a9bac5`, subtle text `#99adba`, control border `#718793`, warm feedback amber, and a distinct coral error role. The stronger interaction and copy roles make state perception clearer on the raised panel. Explicit feedback copy and icon shape accompany semantic color. Focus uses a 2px outline with a 3px offset in the new theme surface.

Approximate contrast ratios for opaque swatches on the dark raised surface are 9.17:1 for primary text, 5.68:1 for muted text, 4.88:1 for subtle text, 3.02:1 for the control border, and 6.63:1 for the focus ring. The muted divider is a decorative separator. Translucent material layers, varied photos or color overlays, and legacy tiny text require a rendered check per story.

The light preview is a provisional semantic mapping based on the Workshop ivory buttons and the existing light-tinted Workspace surfaces. It uses warm ivory canvas `#eddfc5`, light panel `#f6eddb`, ash text `#26333e` and dark amber focus `#733f11`. It changes context colors and preserves tactile button fills, piano key identities, wood/fret geometry, and the recessed readout glass. Branded course surfaces also retain their assigned identities in either frame theme. Storybook documents this secondary mapping for review; product theme decisions remain independent.

## Typography and verified glyph coverage

| Role | Type and measures | Coverage and limitation |
| --- | --- | --- |
| Display and headings | Existing Lora, 500 weight, 32–48px display / 22–28px section, line heights 1.2/1.25, optical negative tracking. | Bundled Lora covers Latin and Cyrillic including Ё/ё. |
| Body / labels / caption | Existing local Nota DM Sans, body 16px at 1.65 line height, labels 14px at 1.35, captions 13px at 1.45. | The bundled DM Sans file covers Latin and lacks Cyrillic; the existing Cyrillic body fallback remains system-dependent. Fraunces is a historical asset outside the current Kit heading stack. |
| Numerical values | Existing DM Mono family name followed by the platform monospace stack, tabular figures at 20px/1.3. | DM Mono was previously requested remotely. Storybook relies on the existing fallback unless the font is locally installed, for reproducible offline use. Confirm any bundling or Cyrillic font replacement with the product owner. |
| Music | Existing Noto Music face with a restricted Unicode range, followed by the text role's font. | Bundled face covers ♩ ♪ ♫ ♭ ♯. Notes and accidentals remain text and are accompanied by accessible names where meaning would otherwise be ambiguous. |

Font coverage was checked with `fc-scan`/`fc-query` against the bundled binaries. The Typography story includes individually inspectable body/heading specimens for Latin and Cyrillic and a separate notation sample. Keep the existing OFL notices with any future redistributed font binaries. [Lora notice](../../packages/ui-kit/src/theme/fonts/lora-OFL.txt) · [Noto Music notice](../../packages/ui-kit/src/theme/fonts/noto-music-OFL.txt) · [Course fonts notice](../../packages/ui-kit/src/theme/fonts/course-fonts-LICENSE.txt)

## Layout and motion

Use 4/8/12/16/24/32/48px semantic spacing and 5/8/15px radius roles. Use a single 1px keyline and named, restrained raised/popup elevation. The 37.5rem compact reference follows existing lesson and workshop spacing. Existing course layout uses container thresholds at 42rem and 74rem. Mirror these expressions in CSS when those exact layouts need querying. Custom properties expose the token values for runtime/inspection and cannot substitute for a media-query condition in native CSS.

The shared `instrument-viewport.css` reserves the larger of six fret rows plus 40px of trim and the 191px nominal piano scaled by `--nk-scale` plus 39px of trim. Padding and the separate scroll rail are then reserved. Exposed viewport component tokens reference the resulting surface and rows rather than introducing a second sizing formula. Internal ranges, touch targets, and scroll geometry remain properties of the actual instrument implementation.

Motion uses 120/180/300ms and an ease-out timing role for new canvas transitions. Reduced-motion mode resolves all three duration variables to zero and preserves the resulting state change. The UI Kit defines mechanical transitions and reduced-motion rules. Include the hover/focus/active sequence and reduced-motion behavior in interaction review.

## Cascade and component ownership

1. Root preview and app shells own the outer canvas, theme and locale. Component surfaces consume semantic tokens. A dialog or other portal inherits tokens from a container inside the theme root.
2. Components own internal selectors, physical materials and states. Use CSS Modules for new React components. Composite layout may wrap or position a component and use its public size API. Extend the component API when a genuine variant needs new internal style.
3. The [control styles](../../packages/ui-kit/src/theme/controls.css) use static selectors under `.nota-components`. Their import precedes theme state rules in the same entry to keep contrast and focus styling stable across builds.
4. Generic resets occur within `.nota-theme`. The scoped hidden rule preserves native `hidden` semantics when a custom element declares its own display. For any conflict, narrow the source style or pass explicit component state. Avoid blanket rules targeting button, input, or SVG descendants of a feature page.
5. The Storybook toolbar and learner shell supply an explicit [locale provider](../../packages/ui-kit/src/locale.tsx). Multiple specimens may use different languages and notation in one document.

New primitives should prefer built-in semantics when they meet the interaction contract. Wrap any headless Base UI primitive in the Nota package, with application-independent values, labels and callbacks. Keep musical and educational behavior in existing framework-independent modules. Document disabled, focus, error and empty behavior where meaningful; use visible copy and accessible names as well as color for decisions.

See [the inventory](COMPONENT_AUDIT.md) and [contribution rules](CONTRIBUTING.md) before adding a control.

The final browser audit raised muted engraving colors for switch state, range readouts and the instrument scroll hint in the component scope. This uses the existing theme text token and preserves hardware geometry and material colors.
