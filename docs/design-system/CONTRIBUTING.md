# Developing the Nota UI Kit

Storybook is the canonical catalog and review surface for V2 UI. The running prototype remains available for behavior, appearance, and audio comparisons during migration. The existing app still builds with its original entry points and deployment settings.

## Run locally

Use Node.js 22.12+ or a supported newer LTS release. At the repository root:

~~~sh
npm ci
npm run storybook
~~~

Open [Storybook](http://localhost:6006). The manager and all stories start dark. Use the theme and language toolbar controls to check the light preview and Russian. Open the **Interaction Sound** stories to enable Web Audio and compare the original workshop controls with the V2 adapters.

~~~sh
npm run check:storybook
npm run build:storybook
npx playwright install chromium
npm run test:storybook
~~~

The static output is **storybook-static/**. The Playwright check serves that directory locally by default. Run **npm run test:storybook -- --url http://localhost:6006** to target the dev server. See the [verification record](VERIFICATION.md) for reproducing screenshots and device limits. Keep running the root application check, test, and build for changes that touch the prototype or sources it shares.

For the separate cloud deployment, follow the [Vercel Storybook setup](VERCEL_STORYBOOK.md).

## Package boundaries

| Public entry | Responsibility | Allowed dependencies |
| --- | --- | --- |
| @nota/ui-kit/theme.css | Theme hosts, semantic tokens, local font faces, focus and sizing | CSS and checked-in font assets |
| @nota/ui-kit/primitives | Nota controls, stable values and public events | React, CSS Modules, the scoped legacy bridge, the interaction-sound port, Base UI only inside wrappers |
| @nota/ui-kit/instruments | Playable geometry, focus, note events, viewport | React, existing instrument and rhythm implementations, theme tokens |
| @nota/ui-kit/theory | Musical diagrams, scene playback events | React bridge and existing framework-independent scene/interval calculations |
| @nota/ui-kit/learning | Typed educational blocks and local events | Existing lesson contracts and reusable renderer, primitives, domain exercise functions |
| @nota/ui-kit/patterns | Course, path, tool, and workspace views | React and the shared presentation factories, caller-supplied links and progress |
| @nota/ui-kit/sound | Gesture-controlled feedback and instrument playback connection | Existing KitAudio via scoped adapter, explicit preferences |

React consumers use a .nota-theme ancestor, set data-nota-theme and lang, and retain a .nota-legacy scope around adopted Web Components and DOM views. Import @nota/ui-kit/legacy.css and configure the Vite adapter exported from @nota/ui-kit/vite/legacy-css to scope the listed production source styles. Storybook is the reference integration in [.storybook](../../.storybook). A future app consumer should use an explicit preference integration at its host. The Storybook fixture preference alias exists for the lab and its isolated data only.

## Component and styling conventions

- Search Storybook and the inventory before adding a component. Extend its existing public API when the behavior belongs to it. A different page layout belongs to a composition.
- Prefer typed data and normal React props with events such as onValueChange(value). Keep choice identifiers independent of label translations. Use controlled values when the host owns state and document native defaults otherwise.
- Keep API surfaces free of Base UI internals. Use native semantics where browser behaviors already fit. Test behavior whenever a headless primitive takes over focus, keyboard, positioning, or form handling.
- Write CSS Modules for new components. Use shared semantic variables and opt-in component hooks. Primitive token values stay in the theme. Components own internal selectors. Pages own layout. Keep portal content inside a theme root. Never style a shared piano, guitar, or lesson control through Pilot or page descendant selectors.
- Reuse the current Music and Audio engines and the domain lesson contract. Domain owners validate changes to musical calculations, exercise feedback or audio timing. Components accept injected events and data, with no learner records, account session, course availability calculation, or network initialization.
- Give every migrated component a canvased story and contract covering purpose, props, events, states, accessibility, responsive behavior and limitations. Add a meaningful interaction test before integrating it into an app. Describe approved behavior and any deliberate deviation in the decision register.
- Verify navigation and activation with keyboard, visible focus, meaningful labels, state announcements, high-contrast feedback, reduced motion, narrow widths, and long Cyrillic copy. Review audio after user activation, and verify stopping on blur, hide and disposal. Hardware-specific materials and tactile sound profiles require parity review when changing internals.

The UI Kit controller owns Storybook, tokens and primitive contracts. The Music Engine owner reviews pitches and audible behavior, the lesson framework owner reviews blocks and exercise presentation, and the Learning Engine owner reviews course policy boundaries. The coordinator owns integration and changes to shared contracts. QA records the effects on shipped routes and browser behavior.

[Inventory](COMPONENT_AUDIT.md) · [Foundations](FOUNDATIONS.md) · [Interaction and sound](INTERACTION_SOUND.md) · [Learning boundaries](LEARNING_BOUNDARIES.md) · [Technical decisions](TECHNICAL_DECISIONS.md)
