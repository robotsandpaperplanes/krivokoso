# Nota design system — implementation snapshot

This documents the existing analog UI kit and composed room. CSS is authoritative. Values below describe the shipped code; they do not impose a new token system or redesign. `src/styles.css` belongs to the earlier root application and intentionally remains separate.

## Visual principles

- Dark ash-blue instrument housing, recessed blue-black display glass and raised tactile controls.
- Ivory primary surfaces, amber lamps/active edges, quiet blue-gray labels, restrained warm timber.
- A real white/black piano keyboard with walnut-style side cheeks; a mahogany fretboard with six metal strings, fret dividers and inlays.
- Material depth comes from layered gradients, fine procedural grain, inset highlights and shadows. Screws, engravings, dial knurling and seven-segment digits are CSS/inline SVG/DOM details, not external textures.
- State is conveyed with position, border, symbol, readable feedback and light. Hover is silent. Focus is distinct from selected/pressed states.
- Short teaching copy plus a large diagram; the live display has separate interval and sounding-chord areas. Content is allowed to grow vertically rather than being clipped in short windows.

## Named CSS tokens

Canonical values live in `src/kit-tokens.css :root`, imported by `kit.css`. The consolidation preserves all original values:

| Variable | Value | Role |
| --- | --- | --- |
| `--ink` | `#f0e6d4` | Main warm text |
| `--muted` | `#9da9b1` | Secondary copy |
| `--faint` | `#6e818f` | Quiet labels |
| `--ash` | `#26333e` | Ash-blue surface |
| `--amber` | `#e5ad55` | Accent and state lamps |
| `--ivory` | `#eddfc5` | Light control material |
| `--nk-scale` | `1` | Visual scale |
| `--nk-hit` | `44px` | Minimum target dimension used by controls |
| `--music` | `'Noto Music'` | Musical note glyphs and accidentals |
| `--sans` | `var(--music), 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif` | Body and controls |
| `--mono` | `var(--music), 'DM Mono', ui-monospace, monospace` | Readouts, labels, diagram text |
| `--serif` | `var(--music), 'Lora', Georgia, serif` | Titles and instrument-like editorial headings |
| `--grain` | Inline SVG data URI with fractal noise | Fine material texture, included in CSS |

Teaching monitor aliases on `nota-explainer` in `kit-explainer.css`: `--nx-ink`, `--nx-muted`, `--nx-amber` reference canonical `--nk-display-ink:#c2dde1`, `--nk-display-muted:#88abb8`, `--nk-display-amber:#edc58e`. Dial dimensions use `--nk-dial-size`; pointer positions are driven by `--nk-angle` and `--nk-interval-angle`. These are existing runtime styling hooks.

## Material colors and layers

Many materials use literal CSS values rather than named tokens. Preserve the complete layered declarations.

| Surface | Representative existing values |
| --- | --- |
| Page | Radial `#26333e` → `#1a242d`, plus grain |
| Specimen panel | Gradient `#2d3c48` → `#263540`, border `#53616a`, inset top highlight |
| Ivory button | `#f6eddb` → `#e8d9bc` → `#d4c2a0`; ink `#27323a` |
| Dark button | `#46525b` → `#2e3b46`; ink `#e3e1d6` |
| Amber button | `#f4c179` → `#d7a45e` → `#bc8246` |
| Explanation glass | Radial `#1b3340` → `#0b1b25`, scanline overlay, dark 7px rim |
| Diagram nodes | `#152e3a`; revealed `#203b43`; amber playback fill `#6b5b3a` |
| Mahogany fretboard | `#5d3425`, `#824e33`, `#74422c`, `#563021`, layered wood lines |
| Wood casing | `#422719`, `#985e3c`, `#75432a`, `#3c251b` with procedural grain |
| Focus | Global 2px `#efbe73` outline, offset 5px; monitor/room have scoped variants |

These representative colors are documentation, not replacement CSS recipes. State colors and transparency differ by control; use existing selectors as the source of truth.

## Typography

The UI Kit bundles upright Lora at weights 400–700 for both Latin and Cyrillic headings. It also bundles Noto Music for `♩ ♪ ♫ ♭ ♯`, including the note glyphs drawn as text in the rhythm diagram. The shared stacks give it priority for those five characters through a `unicode-range` in `kit.css`. Both fonts are included in standalone builds with their OFL notices.

Google Fonts imports request DM Sans (400/450/500/600/650/700) and DM Mono (400/500). Cyrillic text in those roles uses their platform fallback stacks. The legacy root application requests Manrope and a slightly different DM Sans weight set.

Existing scale examples:

- The kit page title uses Lora at 46px with line-height 1.2, weight 500 and letter spacing -1.7px.
- Panel titles use Lora at 21px, weight 500 and letter spacing -0.5px.
- The explainer title uses Lora at 23–33px with line-height 1.2. The room has a 25–34px range and a 24px mobile value.
- The explainer prose uses the mono stack at 15–19px with line-height 1.65. The room adjusts the responsive sizing.
- Base body: DM Sans 14px. Scalable control labels are typically `11px × --nk-scale`.
- Readouts: DM Mono, tabular numerals; value output commonly `20px × --nk-scale`.
- Engraved labels: approximately 6–10px, often uppercase with 1–2px tracking.

Some small labels retain the prototype sizing. See [known legibility limitations](UNRESOLVED_ISSUES.md).

## Spacing and shape

The project does not impose a new spacing ladder. Shared existing values are now named in `kit-tokens.css`: `--nk-gap-controls:10px`, `--nk-gap-specimens:14px`, `--nk-gap-learning:16px`, `--nk-panel-padding:23px 22px 18px`, and `--nk-panel-radius:8px`. Existing patterns are gaps of 8/10/12/14/16/20/24px and panel padding around 18–25px, with layout-specific exceptions. Preserve literal CSS rather than replacing it with a new grid.

- Kit main: max width 1540px, desktop padding 39px 48px 20px.
- Workshop housing: padding 19px 24px 21px; radius 15px, 11px wood side rails.
- Specimen: radius 8px; padding 23px 22px 18px; 1px border.
- Buttons: radius 5px, raised lower shadow; pressed translation 2px.
- Segments: 6px outer well, 3px inner controls; 3px gaps and 4px well padding.
- Explainer glass: radius 11px; rim 7px; default padding 22px 30px 0.
- Knob: circular, default visual diameter `126px × --nk-scale`; 270-degree travel.

## Sizing and responsive rules

`hitSize(mode, scale)` uses 44px for PC and 56px for touch, multiplied by scale and rounded, with the base as a floor. Workshop scale is 85–140%. `--nk-scale` controls visuals; `--nk-hit` controls minimum interactive dimensions. Auto detects a coarse primary pointer; workshop manual override is available. The room uses pointer detection at scale 1.

Do not squeeze instruments to fit: piano and fretboard scroll within their panel when needed. Each instrument has a separate scroll rail because pointer gestures on notes are used for playing/sliding. Piano is C4–C6 (25 notes); guitar is six standard-tuned strings, frets 0–12.

The kit uses a three-column specimen grid (`1fr 1fr 1.24fr`) with 14px gaps. Explanation topics use 8 columns, 4 at ≤1100px and 2 at ≤760px. Three step buttons become a column at ≤480px. Diagrams have a 1000×300 viewBox and 620px minimum internal width.

The latest room (`lesson-room.css`) has max-width 1720px and desktop padding 16px 28px 0. The explanation area is centered at max-width 1340px. Practice has a fluid display plus a 240px control column and a full-width instrument below. Below 1000px, controls stack/reflow; ≤600px provides further compact layout. Short desktop windows at ≤850px height use denser spacing. Older `lesson.css` also contains width/height queries (including 900/1100/1600px and 1080px height). Cascade order matters: `kit.css`, `lesson.css`, `kit-explainer.css`, then `lesson-room.css` on the room page.

## Motion, state and accessibility

Room practice enters with a 0.65s upward 70px fade/translation; the explanation fades over 0.3s. Buttons use short brightness/press transitions. Reduced-motion media queries remove room entrances and applicable component transitions. Explanations and instruments never autoplay on page load.

Maintain radio/switch/slider semantics, roving instrument focus, descriptive note names, aria-current step markers, visible focus and textual live feedback. Disabled means noninteractive, including hidden room instruments and their shortcuts. Retain touch-action and pointer-capture rules. These are implemented accessibility affordances, not a claim of a completed standards audit.

## Consolidated documentation shell

`library.css` defines documentation navigation and presentation only. It consumes the same warm text, ash housing, material grain and typography. Previews retain production styles; the shell does not restyle their controls. Shared panel colors are `--nk-panel-top:#2d3c48`, `--nk-panel-bottom:#263540`, `--nk-panel-border:#53616a`; shared focus remains `--nk-focus:#efbe73`.

The sidebar is independently scrollable with collapsible inventory-derived groups, search and an active border. At 760px and below it is exposed with the Components button. Property panels stack below wide previews, while instruments preserve their internal scrolling and target sizes. No Material UI styles or components are imported. See [COMPONENT_AUDIT.md](COMPONENT_AUDIT.md) for unresolved visual/state boundaries.
