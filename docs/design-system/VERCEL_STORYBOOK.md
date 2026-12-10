# Deploy Nota Storybook on Vercel

Create a second Vercel project for the component library from the same GitHub repository. The Nota app uses the repository root and its existing Vercel configuration. The Storybook project uses [deploy/storybook](../../deploy/storybook) and stages the output of the existing root `npm run build:storybook` command inside that directory.

| Vercel project setting | Storybook value |
| --- | --- |
| Git repository | `robotsandpaperplanes/krivokoso` |
| Project name | `nota-storybook` or another available name |
| Root Directory | `deploy/storybook` |
| Include source files outside of the Root Directory in the Build Step | Enabled |
| Skip deployments when there are no changes to the root directory or its dependencies | Disabled, because Storybook imports shared source outside the project root and its own Ignored Build Step checks those paths |
| Framework Preset | Other |
| Node.js Version | 22.x |
| Production Branch | `main` |
| Install Command | `cd ../.. && npm ci --include=dev` |
| Build Command | `node build.mjs` |
| Output Directory | `storybook-static` |
| Ignored Build Step | `node ignore-build.mjs` |

The commands and output directory are defined in the Storybook project's [vercel.json](../../deploy/storybook/vercel.json). The root [vercel.json](../../vercel.json) still builds and serves the Nota app.

## Dashboard setup

1. Merge the Storybook deployment configuration into `main`. In the Vercel dashboard select the team connected to the repository, choose **Add New → Project**, and import **robotsandpaperplanes/krivokoso** again as a **new project**. Enter the Storybook project name and select **deploy/storybook** under **Root Directory**. Choose **Other** for the framework. The nested configuration supplies the commands and output directory in the table.
2. Choose **Deploy** to create the project. Leave environment variables empty on the first attempt. The build stops before generating or publishing the catalog until this project has its publish flag. This allows you to configure protection before the first successful deployment.
3. In the new project's **Settings → Build and Deployment**, confirm **Node.js 22.x** and both Root Directory options from the table. Use the nested configuration for the Ignored Build Step. In **Settings → Environments → Production**, confirm branch tracking is set to **main**. Keep **Automatically expose System Environment Variables** enabled so Vercel supplies the Git commit IDs used by the build filter.
4. Go to **Settings → Deployment Protection**. Enable **Vercel Authentication** for **All Deployments** before making the first successful build. This mode also covers production domains. Standard Protection leaves production domains accessible, so keep the publish flag unset if the team only offers Standard Protection and the catalog must stay internal. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)
5. In **Settings → Environment Variables** for the Storybook project, add `NOTA_STORYBOOK_PUBLISH` with the value `1` for **Production**. Add it to **Preview** only if you also want protected branch previews. The setting is a non-secret publish flag. Leave the app's Supabase settings, credentials, and shared environment variables unlinked.
6. In **Deployments**, open the initial failed deployment from `main` and choose **Redeploy**. After the build is ready, open the second project's production domain shown in the dashboard. Use an incognito window to check that the root and a static file such as `/index.json` require authentication.
7. In an authorized session, open **Primitives → Button → Variants**, switch the theme, and try **Integration Examples → Interaction Sound → Workshop Comparison** with **Enable sound**. Confirm that the story's direct URL can be reloaded and that the browser loads `/iframe.html`, `/index.json`, and the CSS, fonts, and images from the Storybook hostname.

## Build and data behavior

The build wrapper calls the root Storybook command and copies its static files into the Storybook project's own output directory. Storybook uses fixture data and in-memory preferences. The build redirects both the localization module and the legacy lesson fixture's storage import to the preview adapter, keeping the production learner store outside the catalog. The build strips client-exposed Vite and Storybook variables and Supabase variables from the Storybook process. The second project needs no production access or credentials.

The Vercel Git integration builds the Storybook production deployment after changes land on `main`. Its Ignored Build Step compares Vercel's current and previous commit SHAs and skips unchanged inputs. Storybook configuration, its workspace package, shared UI and curriculum sources, lesson examples, deployment files, and dependency/toolchain settings are inputs. When Git metadata or history is unavailable, the build proceeds so a change can still deploy.
