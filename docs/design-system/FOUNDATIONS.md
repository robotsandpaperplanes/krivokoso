# Nota visual foundations

Use the [Storybook design tokens](../../packages/ui-kit/src/theme/index.css) and the existing [design system](../../ui/DESIGN_SYSTEM.md) together during migration. The existing app still uses its own build and theme behavior. The Storybook canvas defaults to Nota dark, the manager is always dark, and Docs use a dark presentation with the selected theme applied to story examples.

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
| Body / labels / caption | Existing local Nota DM Sans, body 16px at 1.65 line height, labels 14px at 1.35, captions 13px at 1.45. | The bundled DM Sans and Fraunces files cover Latin and lack Cyrillic; the existing Cyrillic body fallback remains system-dependent. Fraunces is a historical asset outside the current Kit heading stack. |
| Numerical values | Existing DM Mono family name followed by the platform monospace stack, tabular figures at 20px/1.3. | DM Mono is from the production remote font request. Storybook relies on the existing fallback unless the font is locally installed, for reproducible offline use. Confirm any bundling or Cyrillic font replacement with the product owner. |
| Music | Existing Noto Music face with a restricted Unicode range, followed by the text role's font. | Bundled face covers ♩ ♪ ♫ ♭ ♯. Notes and accidentals remain text and are accompanied by accessible names where meaning would otherwise be ambiguous. |

Font coverage was checked with `fc-scan`/`fc-query` against the bundled binaries. The Typography story includes individually inspectable body/heading specimens for Latin and Cyrillic and a separate notation sample. Keep the existing OFL notices with any future redistributed font binaries. [Lora notice](../../ui/src/fonts/lora-OFL.txt) · [Noto Music notice](../../ui/src/fonts/noto-music-OFL.txt) · [Course fonts notice](../../ui/src/course-fonts-LICENSE.txt)

## Layout and motion

Use 4/8/12/16/24/32/48px semantic spacing and 5/8/15px radius roles. Use a single 1px keyline and named, restrained raised/popup elevation. The 37.5rem compact reference follows existing lesson and workshop spacing. Existing course layout uses container thresholds at 42rem and 74rem. Mirror these expressions in CSS when those exact layouts need querying. Custom properties expose the token values for runtime/inspection and cannot substitute for a media-query condition in native CSS.

The shared `instrument-viewport.css` reserves the larger of six fret rows plus 40px of trim and the 191px nominal piano scaled by `--nk-scale` plus 39px of trim. Padding and the separate scroll rail are then reserved. Exposed viewport component tokens reference the resulting surface and rows rather than introducing a second sizing formula. Internal ranges, touch targets, and scroll geometry remain properties of the actual instrument implementation.

Motion uses 120/180/300ms and an ease-out timing role for new canvas transitions. Reduced-motion mode resolves all three duration variables to zero and preserves the resulting state change. Legacy element transitions and route-level animation timing are still defined by the prototype. Include the hover/focus/active sequence and reduced-motion behavior in interaction review.

## Cascade and component ownership

1. Root preview and app shells own the outer canvas, theme and locale. Component surfaces consume semantic tokens. A dialog or other portal inherits tokens from a container inside the theme root.
2. Components own internal selectors, physical materials and states. Use CSS Modules for new React components. Composite layout may wrap or position a component and use its public size API. Extend the component API when a genuine variant needs new internal style.
3. [The legacy CSS entry](../../packages/ui-kit/src/theme/legacy.css) must be paired with `scopeLegacyCss(<repo>/ui/src)` in the consumer's PostCSS/Vite configuration. It imports the existing CSS from source and admits Kit element/class selectors under `.nota-legacy`. Page resets, header and typography rules, production remote font imports, and room/Pilot/authoring overrides stay outside the integration. Course view variables are initialized at the same scope. Token aliases provide shared type, focus, density and feedback. Keep fixed gradients and wood/metal key materials in the original component source.
4. Generic resets occur within `.nota-theme`. The scoped hidden rule preserves native `hidden` semantics when a legacy element declares its own display. For any conflict, narrow the source style or pass explicit component state. Avoid blanket rules targeting button, input, or SVG descendants of a feature page.
5. The Storybook legacy locale uses the actual translation functions with a Vite-only in-memory preferences port. Toolbar switches affect one preview document. It has no production learner persistence. Desktop packaging, combined locales in one iframe and a platform-independent Cyrillic body face require separate validation.

New primitives should prefer built-in semantics when they meet the interaction contract. Wrap any headless Base UI primitive in the Nota package, with application-independent values, labels and callbacks. Keep musical and educational behavior in existing framework-independent modules. Document disabled, focus, error and empty behavior where meaningful; use visible copy and accessible names as well as color for decisions.

The [component audit](COMPONENT_AUDIT.md) lists the earlier ownership collisions and pending migrations. Keep reference routes available for behavior comparison, and register V2 components and their tested states in Storybook before integrating them into a product host.

The final browser audit raised muted engraving colors for switch state, range readouts and the instrument scroll hint in the V2 scope. This uses the existing theme text token and preserves hardware geometry and material colors.
