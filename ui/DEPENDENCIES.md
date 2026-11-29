# Dependencies and resource export

## Included

- Exact original `package.json` (`nota` 0.1.0), `.gitignore`, all scripts, ES modules and tests.
- No npm dependencies or devDependencies are declared. No lockfile or node_modules existed to export. There is no framework, bundler, package-based icon set or CSS library.
- Node built-ins: `node:http`, `node:fs/promises`, `node:path`, `node:child_process`; tests use Node's built-in test/assert facilities. Node/npm themselves are installed separately, not redistributable project dependencies in this archive.
- Browser-native custom elements, ES modules, Pointer Events, ResizeObserver, Web Audio, localStorage, SVG and CSS. Modern browser required; no polyfills were present.
- `favicon.svg`; procedural inline SVG grain, diagram SVG, CSS wood/metal/keyboard/fretboard materials, glyph icons and synthesized audio code are all preserved in their source files.
- All nine locally available generated concept PNGs and eight available screenshot JPGs from this conversation, under labeled `references/` folders. None are runtime dependencies.

## Bundled UI Kit fonts

- Lora variable upright (400–700) supplies Latin and Cyrillic display type. The bundled binary comes from the [Google Fonts release of Cyreal's Lora](https://github.com/google/fonts/tree/main/ofl/lora).
- Noto Music supplies the five notation characters used by the UI Kit: ♩ ♪ ♫ ♭ ♯. The bundled binary comes from the [Google Fonts release of Noto Music](https://github.com/google/fonts/tree/main/ofl/notomusic).
- Both families use the SIL Open Font License 1.1. Their original license and copyright notices are in [`src/fonts/`](src/fonts/). Static builds copy the font files and notices, and standalone UI Kit pages embed both fonts and notices in their CSS.

## Remote fonts

`src/kit.css` imports:

```
https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;600;650;700&family=DM+Mono:wght@400;500&display=swap
```

`src/styles.css` imports:

```
https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Manrope:wght@400;500;600;650;700;750;800&display=swap
```

The browser fetches these fonts from Google Fonts when online. The audited DM Sans and DM Mono families lack Russian glyphs, so their Cyrillic text uses the existing system fallback chains. Offline, their Latin text and the legacy Manrope face also depend on system fallbacks.

## Not present

No audio recordings, sample library, editable Figma design file, backend, database schema/data, deployment credentials, hosting manifest or account integration exists in the source tree. No additional dependency is needed to run the preserved frontend. See `UNRESOLVED_ISSUES.md` for data/history exclusions.
