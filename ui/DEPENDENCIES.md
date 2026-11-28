# Dependencies and resource export

## Included

- Exact original `package.json` (`nota` 0.1.0), `.gitignore`, all scripts, ES modules and tests.
- No npm dependencies or devDependencies are declared. No lockfile or node_modules existed to export. There is no framework, bundler, package-based icon set or CSS library.
- Node built-ins: `node:http`, `node:fs/promises`, `node:path`, `node:child_process`; tests use Node's built-in test/assert facilities. Node/npm themselves are installed separately, not redistributable project dependencies in this archive.
- Browser-native custom elements, ES modules, Pointer Events, ResizeObserver, Web Audio, localStorage, SVG and CSS. Modern browser required; no polyfills were present.
- `favicon.svg`; procedural inline SVG grain, diagram SVG, CSS wood/metal/keyboard/fretboard materials, glyph icons and synthesized audio code are all preserved in their source files.
- All nine locally available generated concept PNGs and eight available screenshot JPGs from this conversation, under labeled `references/` folders. None are runtime dependencies.

## Remote resource retained as a reference

`src/kit.css` imports:

```
https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;600;650;700&family=DM+Mono:wght@400;500&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap
```

`src/styles.css` imports:

```
https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Manrope:wght@400;500;600;650;700;750;800&display=swap
```

Font CSS and font binaries are fetched by the browser from Google Fonts when online. No local font binaries were found in the source, so they cannot be exported as existing local assets. System fallbacks remain unchanged; exact offline typography is not guaranteed. Standalone HTML includes the original remote font imports and is not a fully offline font bundle.

## Not present

No audio recordings, sample library, editable Figma design file, backend, database schema/data, deployment credentials, hosting manifest or account integration exists in the source tree. No additional dependency is needed to run the preserved frontend. See `UNRESOLVED_ISSUES.md` for data/history exclusions.
