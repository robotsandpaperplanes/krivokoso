# Nota Music Theory

Nota is a browser workspace for learning music theory. The [Pilot](curriculum/content/pilot.json) has ten lessons on hearing and building major and minor triads. The same instruments are available for free exploration. See the [Student Workspace design, screenshots and verification](docs/student-workspace/README.md).

## Run locally

Use Node.js 22.12+ and npm from the repository root.

```sh
npm ci
npm run dev
```

| Page | Purpose |
| --- | --- |
| [Courses](http://localhost:5173/) | Open the course and resume an individual lesson |
| [Pilot](http://localhost:5173/courses/major-minor-triads-pilot) | All ten approved lessons with progress by content revision |
| [Playground](http://localhost:5173/student/playground) | Piano, fretboard, scales, intervals, chords and rhythm practice |
| [Rhythm](http://localhost:5173/student/playground/rhythm) | Metronome, looping sequences and tap-along timing |
| [About](http://localhost:5173/about) | The author's note |
| [Earlier Pilot export](http://localhost:5173/research.html) | Recover the original study record on its original origin and browser profile |

Learning and preferences use local IndexedDB. Optional learner accounts can sync canonical progress and preferences when enabled for a deployment. See [account setup and data continuity](docs/ACCOUNT_PERSISTENCE.md) and [research recovery](docs/RESEARCH.md).

## Develop and verify

```sh
npm run check
npm test
npm run build:vercel
npm run test:browser
npm run build:storybook
npm run test:storybook
npm run test:storybook -- --all
```

The browser suites serve their production builds locally. Use Playwright Chromium, system Chromium at `/usr/bin/chromium`, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. See [browser evidence and build comparison](docs/architecture/VERIFICATION.md).

Run `npm run storybook` for the [component catalog](http://localhost:6006) and [Lesson Playground](http://localhost:6006/?path=/story/06-learning-blocks-lesson-playground--editor). Validate JSON with `npm run validate:lesson -- docs/lesson-examples/*.json`. See [authoring](docs/CONTENT_AUTHORING.md), [curriculum decisions](curriculum/DECISIONS.md) and [component contributions](docs/design-system/CONTRIBUTING.md).

## Ownership and deployment

Read the [architecture](docs/ARCHITECTURE.md), [module contracts](docs/architecture/MODULE_CONTRACTS.md), [retirement inventory and rollback](docs/architecture/MIGRATION_PLAN.md) and [remaining decisions](docs/IMPLEMENTATION_PLAN.md).

Vercel builds the application from repository root with the Other preset, Node 22.x or later, `npm ci --include=dev`, `npm run build:vercel` and `apps/web/dist`. Storybook has its [own protected project](docs/design-system/VERCEL_STORYBOOK.md). Review the branch previews before approving the production cutover. Production tracks `main`.
