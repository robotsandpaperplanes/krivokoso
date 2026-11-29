# Course navigation design QA

final result: passed

## Visual evidence

- Approved source: [Quiet editorial concept](https://chatgpt.com/library?file_id=libfile_8bdfbdea064881918a49826a6e98f5d4&account_id=personal). The 1536 × 1024 image supplies two 768 × 1024 reference panes.
- [Full-view and focused comparison](https://chatgpt.com/library?file_id=libfile_7b72ee15855481919ae986f1455c9141&account_id=personal). Chromium rendered both matching panes at 768 × 1024 CSS px and 1× output density. The focused crops compare title, description, illustration and progress.
- Desktop at 1440 × 1024: [Course Catalog](https://chatgpt.com/library?file_id=libfile_7c365cec474881918a15f6134cdc5326&account_id=personal) · [Course Details](https://chatgpt.com/library?file_id=libfile_f8999c2201a08191ad96ff57d760846c&account_id=personal).
- Mobile at 390 × 844 with touch emulation: [Course Catalog](https://chatgpt.com/library?file_id=libfile_e293c2bfd25481918d963ff85f8ab91a&account_id=personal) · [Course Details](https://chatgpt.com/library?file_id=libfile_2cfa5fb696988191aa9eb2756c62cba6&account_id=personal).
- The comparison used two completed pilot lessons and one started lesson in isolated browser storage so the first four markers match the reference. Fresh browser profiles showed zero completions. The actual screens read saved progress.

## Findings and fixes

| Finding | Fix and final evidence |
| --- | --- |
| P2: The initial capture used fallback fonts and wrapped the pilot title differently. | Bundled the UI Kit’s Fraunces and DM Sans for the course views. Both loaded in Playwright. The approved two-line English title wrap is restored at 768 px. |
| P2: The description wrapped too late and crowded the illustration; the detail illustration sat high. | Tightened the desktop line measure and lowered the hero art. The focused crops show a clear gap and the same first-line break as the reference. Mobile gives the description its own full-width row. |
| P1: Reopening a pilot lesson could record previous submits a second time. | Compared saved attempts by their fields rather than JSON property order. Independent Chromium QA submitted a wrong answer followed by a correct answer, left the lesson, switched language, then reopened it. Step 4, both attempts and the retry count of one were preserved exactly. |

## Fidelity and implementation decisions

- **Layout and spacing**. At the reference viewport the catalog starts at y=200 px and measures 415 px per tile. The source starts at y=199 px and the first tile measures about 413 px. All tested panes use the entire width, one divider, square edges and vertical scrolling. Wide screens cap tile height so the next course remains discoverable. Narrow screens let copy determine height.
- **Typography**. The serif heading and lesson titles, warm sans-serif body and left alignment preserve the editorial hierarchy. Russian uses the kit’s Cyrillic-capable fallback and wraps without horizontal overflow.
- **Color and assets**. Slate and ash backgrounds, ivory and the single amber progress stroke follow the kit. Separate raster ink illustrations preserve the overlapping triad and spaced interval motifs across navigation. The shape placement and grain differ slightly from the source image.
- **Content and affordances**. The pilot title, description and lesson names are from the repository. Intervals uses the legacy subtitle. The compact language selector is the required additional control. The full ordered path scrolls beyond the four reference rows.

## Functional verification

- Chromium exercised native forward and reverse transitions, including the completion of both animation promises. Browser Back and the page Back link restored a scrolled catalog. Deep links and reloads loaded the expected view.
- Playwright verified full-width links, browser navigation, keyboard operation, mobile tap, reduced motion, the fallback with the View Transition API disabled, and English/Russian switching with saved data intact.
- Pilot deep links restored the original lesson step. Legacy Intervals opened in its existing host, accepted all three exercise steps and showed the saved completion on Course Details. Existing Pilot, UI Kit, Library, lesson room, Student Preview and Playground routes were smoke-tested.
- No uncaught page errors were observed in the course journeys. The existing optional Google Fonts request failed in the execution environment. Both bundled course fonts loaded locally.
- `npm run check`, `npm test` (46 passing) and `npm run build` passed. Vercel’s routing utility compiled the rewrites. The route targets, fonts and illustrations were present in the production output.

## Remaining verification

Physical touch devices, non-Chromium browsers and audio quality were outside this pass. The existing lesson hosts retain English lesson content. The cloud relay did not expose the local server, so screenshots and functional checks used local Playwright Chromium. Hosted Vercel behavior requires a preview deployment.
