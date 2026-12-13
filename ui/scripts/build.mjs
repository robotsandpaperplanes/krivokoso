import { pilotCatalog, pilotRussian, pilotIntroduction } from '../src/pilot-content.js';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { accountBuildConfig, accountConfigModule, accountSDKPath } from './account-config.mjs';
function validateBundle(script) {
  const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:script,encoding:'utf8'});
  if(result.status!==0)throw new Error(result.stderr||'Invalid standalone bundle');
}
const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const coreDirectory = resolve(root, '../packages/core/src');
const platformDirectory = resolve(root, '../packages/platform/src');
const coreModules = new Set(['learning-block-registry.js', 'lesson-schema.js', 'exercise-engine.js', 'lesson-session.js', 'kit-interval-layout.js', 'curriculum-music.js']);
const readModule = file => readFile(resolve(coreModules.has(file) ? coreDirectory : file === 'kit-audio.js' ? platformDirectory : resolve(root, 'src'), file), 'utf8');
const accountConfig = accountBuildConfig();
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const file of ['index.html', 'about.html', 'kit.html', 'library.html', 'lesson.html', 'playground.html', 'student.html', 'pilot.html', 'courses.html', 'experimental-courses.html', 'favicon.svg', 'src']) await cp(resolve(root, file), resolve(dist, file), { recursive: true });
// The legacy browser entry and standalone HTML support browsers without JSON modules.
const pilotModule = `export const pilotCatalog = ${JSON.stringify(pilotCatalog)};
export const pilotLessons = pilotCatalog.lessons;
export const pilotRussian = ${JSON.stringify(pilotRussian)};
export const pilotIntroduction = ${JSON.stringify(pilotIntroduction)};
`;
await writeFile(resolve(dist, 'src/pilot-content.js'), pilotModule);
await mkdir(resolve(dist, 'packages/core/src'), { recursive: true });
for (const name of [...coreModules, 'music.js']) {
  await cp(resolve(coreDirectory, name), resolve(dist, 'packages/core/src', name));
}
await mkdir(resolve(dist, 'packages/platform/src'), { recursive: true });
await cp(resolve(platformDirectory, 'kit-audio.js'), resolve(dist, 'packages/platform/src/kit-audio.js'));
await writeFile(resolve(dist, 'src/nota-account-config.js'), accountConfigModule(accountConfig));
if (accountConfig.url) await cp(accountSDKPath(), resolve(dist, 'src/nota-supabase-sdk.js'));
const standaloneStorageFiles = ['learner-merge.js', 'learner-storage.js'];
const standaloneBase = await Promise.all([...standaloneStorageFiles.map(readModule), readFile(resolve(coreDirectory, 'music.js'), 'utf8')]);
const flattenStandalone = modules => modules.map(code => code.replace(/^(?:import |export \{).*;\n/gm, '').replace(/^export /gm, '')).join('\n');
const viewportImport = "@import url('./instrument-viewport.css');";
const viewportCss = await readFile(resolve(root, 'src/instrument-viewport.css'), 'utf8');
const css = (await readFile(resolve(root, 'src/styles.css'), 'utf8')).replace(viewportImport, viewportCss);
const favicon = await readFile(resolve(root, 'favicon.svg'), 'utf8');
const modules = [...standaloneBase, ...await Promise.all(['music.js', 'audio.js', 'kit-model.js', 'kit-i18n.js', 'app.js'].map(readModule))];
const script = flattenStandalone(modules).replace('href="/about"', 'href="nota-about.html"');
validateBundle(script);
const standalone = (await readFile(resolve(root, 'index.html'), 'utf8'))
  .replace('<link rel="stylesheet" href="/src/styles.css" />', `<style>${css}</style>`)
  .replace('<link rel="stylesheet" href="/src/account.css" />', '')
  .replace('href="/favicon.svg"', `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/app.js"></script>', `<script type="module">${script}</script>`);
await writeFile(resolve(dist, 'nota.html'), standalone);
const aboutStandalone = (await readFile(resolve(root, 'about.html'), 'utf8'))
  .replace('<link rel="stylesheet" href="/src/styles.css">', `<style>${css}</style>`)
  .replace('href="/favicon.svg"', `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('href="/"', 'href="nota.html"');
await writeFile(resolve(dist, 'nota-about.html'), aboutStandalone);
const explainerCss = await readFile(resolve(root, 'src/kit-explainer.css'), 'utf8');
const tokensCss = await readFile(resolve(root, 'src/kit-tokens.css'), 'utf8');
let kitCss = (await readFile(resolve(root, 'src/kit.css'), 'utf8'))
  .replace("@import url('./kit-tokens.css');\n" + viewportImport, tokensCss + '\n' + viewportCss);
for (const [fontFile, licenseFile] of [
  ['lora-variable.ttf', 'lora-OFL.txt'],
  ['noto-music-regular.ttf', 'noto-music-OFL.txt']
]) {
  const fontPath = `./fonts/${fontFile}`;
  if (!kitCss.includes(fontPath)) throw new Error(`Missing UI Kit font reference: ${fontPath}`);
  const [font, license] = await Promise.all([
    readFile(resolve(root, 'src/fonts', fontFile)),
    readFile(resolve(root, 'src/fonts', licenseFile), 'utf8')
  ]);
  kitCss = kitCss.replaceAll(fontPath, `data:font/ttf;base64,${font.toString('base64')}`);
  kitCss += `\n/*\n${license.trim()}\n*/\n`;
}
const kitModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js', 'kit-model.js', 'kit-i18n.js', 'kit-audio.js', 'kit-elements.js', 'kit-learning.js', 'kit-display.js', 'kit-explainer-data.js', 'kit-interval-layout.js', 'kit-explainer.js', 'lesson-room.js', 'kit-app.js'].map(readModule))];
const workshopCss = await readFile(resolve(root, 'src/lesson-workshop.css'), 'utf8');
const kitScript = flattenStandalone(kitModules).replace("link.href='/playground'","link.href='nota-playground.html'");
validateBundle(kitScript);
const kitStandalone = (await readFile(resolve(root, 'kit.html'), 'utf8'))
  .replaceAll('href="/"', 'href="nota.html"')
  .replaceAll('href="/lesson"', 'href="nota-lesson.html"')
  .replaceAll('href="/playground"', 'href="nota-playground.html"')
  .replaceAll('href="/student"', 'href="nota-student.html"')
  .replaceAll('href="/library"', 'href="nota-library.html"').replaceAll('href="/library#block-introduction"', 'href="nota-library.html#block-introduction"')
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">', `<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">', `<style>${workshopCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit.css">', `<style>${kitCss}</style>`)
  .replace('href="/favicon.svg"', `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/kit-app.js"></script>', `<script type="module">${kitScript}</script>`);
await writeFile(resolve(dist, 'nota-kit.html'), kitStandalone);
console.log('Built dist/, standalone dist/nota.html, and standalone dist/nota-kit.html.');

const roomCss = await readFile(resolve(root, 'src/lesson-room.css'), 'utf8');
const lessonCss = await readFile(resolve(root, 'src/lesson.css'), 'utf8');
const lessonModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js', 'kit-model.js', 'kit-i18n.js', 'kit-audio.js', 'kit-elements.js', 'kit-display.js', 'kit-explainer-data.js', 'kit-interval-layout.js', 'kit-explainer.js', 'lesson-room.js', 'lesson-app.js'].map(readModule))];
const lessonScript = flattenStandalone(lessonModules);
validateBundle(lessonScript);
const lessonStandalone = (await readFile(resolve(root, 'lesson.html'), 'utf8'))
  .replaceAll('href="/"', 'href="nota.html"').replaceAll('href="/kit"', 'href="nota-kit.html"')
  .replace('<link rel="stylesheet" href="/src/kit.css">', `<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson.css">', `<style>${lessonCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">', `<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">', `<style>${workshopCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-room.css">', `<style>${roomCss}</style>`)
  .replace('href="/favicon.svg"', `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/lesson-app.js"></script>', `<script type="module">${lessonScript}</script>`);
await writeFile(resolve(dist, 'nota-lesson.html'), lessonStandalone);
console.log('Built standalone dist/nota-lesson.html.');

// The library bundles the same production modules, then documentation metadata/controller.
const libraryCss = await readFile(resolve(root, 'src/library.css'), 'utf8');
const libraryModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js','kit-model.js','kit-i18n.js','kit-audio.js','kit-elements.js','kit-learning.js','kit-display.js','kit-explainer-data.js','kit-interval-layout.js','kit-explainer.js','lesson-room.js','music.js','learning-block-registry.js','lesson-schema.js','exercise-engine.js','lesson-session.js','learning-blocks.js','lesson-renderer.js','lesson-content.js','lesson-workshop.js','library-catalog.js','library-app.js'].map(readModule))];
const libraryScript=flattenStandalone(libraryModules);
validateBundle(libraryScript);
const libraryStandalone=(await readFile(resolve(root,'library.html'),'utf8'))
  .replaceAll('href="/library"','href="nota-library.html"')
  .replaceAll('href="/kit"','href="nota-kit.html"').replaceAll('href="/playground"','href="nota-playground.html"')
  .replaceAll('href="/student"','href="nota-student.html"')
  .replaceAll('href="/lesson"','href="nota-lesson.html"')
  .replace('href="/favicon.svg"',`href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<link rel="stylesheet" href="/src/kit.css">',`<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">',`<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/library.css">',`<style>${libraryCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">',`<style>${workshopCss}</style>`)
  .replace('<script type="module" src="/src/library-app.js"></script>',`<script type="module">${libraryScript.replaceAll('</script', '<\\/script')}</script>`)
  .replaceAll('src="/lesson"','src="nota-lesson.html"')
  .replaceAll('href="/lesson"','href="nota-lesson.html"')
  .replaceAll('href="/kit"','href="nota-kit.html"').replaceAll('href="/playground"','href="nota-playground.html"');
await writeFile(resolve(dist,'nota-library.html'),libraryStandalone);
console.log('Built library.html and bundled nota-library.html (room preview uses adjacent nota-lesson.html).');

const playgroundModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js','kit-model.js','kit-i18n.js','kit-audio.js','kit-elements.js','kit-explainer-data.js','kit-interval-layout.js','kit-explainer.js','music.js','learning-block-registry.js','lesson-schema.js','exercise-engine.js','lesson-session.js','learning-blocks.js','lesson-renderer.js','lesson-content.js','lesson-workshop.js'].map(readModule))];
const playgroundScript=flattenStandalone(playgroundModules);
validateBundle(playgroundScript);
const playgroundStandalone=(await readFile(resolve(root,'playground.html'),'utf8'))
  .replaceAll('href="/kit"','href="nota-kit.html"').replaceAll('href="/playground"','href="nota-playground.html"').replaceAll('href="/library#block-introduction"','href="nota-library.html#block-introduction"')
  .replaceAll('href="/student"','href="nota-student.html"')
  .replace('<link rel="stylesheet" href="/src/kit.css">',`<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">',`<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">',`<style>${workshopCss}</style>`)
  .replace('href="/favicon.svg"',`href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/lesson-workshop.js"></script>',`<script type="module">${playgroundScript}</script>`);
await writeFile(resolve(dist,'nota-playground.html'),playgroundStandalone);
console.log('Built standalone dist/nota-playground.html.');

// Learner host uses the same registry, blocks, exercise engine and renderer.
const studentModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js','kit-model.js','kit-i18n.js','kit-audio.js','kit-elements.js','kit-explainer-data.js','kit-interval-layout.js','kit-explainer.js','learning-block-registry.js','lesson-schema.js','exercise-engine.js','lesson-session.js','learning-blocks.js','lesson-renderer.js','student-content.js','student-session.js','student-preview.js'].map(readModule))];
const studentScript=flattenStandalone(studentModules);
validateBundle(studentScript);
const studentStandalone=(await readFile(resolve(root,'student.html'),'utf8'))
  .replaceAll('href="/experimental-courses"','href="nota-courses.html"')
  .replaceAll('href="/student"','href="nota-student.html"')
  .replaceAll('href="/kit"','href="nota-kit.html"').replaceAll('href="/playground"','href="nota-playground.html"').replaceAll('href="/library"','href="nota-library.html"')
  .replace('<link rel="stylesheet" href="/src/kit.css">',`<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">',`<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">',`<style>${workshopCss}</style>`)
  .replace('href="/favicon.svg"',`href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/student-preview.js"></script>',`<script type="module">${studentScript.replaceAll('</script','<\\/script')}</script>`);
await writeFile(resolve(dist,'nota-student.html'),studentStandalone);
console.log('Built standalone dist/nota-student.html.');

// Pilot delivery uses the same lesson framework with its independent local progress adapter.
const pilotCss = await readFile(resolve(root,'src/pilot.css'),'utf8');
const pilotModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js','kit-model.js','kit-i18n.js','kit-audio.js','kit-elements.js','kit-explainer-data.js','kit-interval-layout.js','kit-explainer.js','learning-block-registry.js','lesson-schema.js','exercise-engine.js','lesson-session.js','learning-blocks.js','lesson-renderer.js','pilot-content.js','pilot-progress.js','pilot-app.js'].map(file => file === 'pilot-content.js' ? pilotModule : readModule(file)))];
const pilotScript=flattenStandalone(pilotModules);
validateBundle(pilotScript);
const pilotStandalone=(await readFile(resolve(root,'pilot.html'),'utf8'))
  .replace('<link rel="stylesheet" href="/src/kit.css">',`<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">',`<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">',`<style>${workshopCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/pilot.css">',`<style>${pilotCss}</style>`)
  .replace('href="/favicon.svg"',`href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/pilot-app.js"></script>',`<script type="module">${pilotScript.replaceAll('</script','<\\/script')}</script>`);
await writeFile(resolve(dist,'nota-pilot.html'),pilotStandalone);
console.log('Built standalone dist/nota-pilot.html.');


// The experimental catalog shares the learner renderer and carries its own seed and progress.
const expansionCss = await readFile(resolve(root, 'src/expansion.css'), 'utf8');
const expansionModules = [...standaloneBase, ...await Promise.all(['kit-primitives.js','kit-model.js','kit-i18n.js','kit-audio.js','kit-elements.js','kit-explainer-data.js','kit-interval-layout.js','kit-explainer.js','learning-block-registry.js','lesson-schema.js','exercise-engine.js','lesson-session.js','learning-blocks.js','lesson-renderer.js','curriculum-music.js','curriculum-exercises.js','expansion-content.js','expansion-progress.js','expansion-app.js'].map(readModule))];
const expansionScript = flattenStandalone(expansionModules);
validateBundle(expansionScript);
const expansionStandalone = (await readFile(resolve(root,'experimental-courses.html'),'utf8'))
  .replaceAll('href="/student.html"','href="nota-student.html"')
  .replace('<link rel="stylesheet" href="/src/kit.css">',`<style>${kitCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/kit-explainer.css">',`<style>${explainerCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/lesson-workshop.css">',`<style>${workshopCss}</style>`)
  .replace('<link rel="stylesheet" href="/src/expansion.css">',`<style>${expansionCss}</style>`)
  .replace('href="/favicon.svg"',`href="data:image/svg+xml,${encodeURIComponent(favicon)}"`)
  .replace('<script type="module" src="/src/expansion-app.js"></script>',`<script type="module">${expansionScript.replaceAll('</script','<\\/script')}</script>`);
await writeFile(resolve(dist,'nota-courses.html'),expansionStandalone);
console.log('Built courses.html, experimental-courses.html, and standalone dist/nota-courses.html.');
