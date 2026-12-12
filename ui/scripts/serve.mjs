import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { accountBuildConfig, accountConfigModule, accountSDKPath } from './account-config.mjs';

const root = resolve(import.meta.dirname, '..');
const { values } = parseArgs({ options: { host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' } } });
const port = Number(values.port ?? process.env.PORT ?? 5173);
const host = values.host ?? '127.0.0.1';
const accountConfig = accountBuildConfig();
const pages = new Set(['index', 'about', 'library', 'kit', 'playground', 'student', 'pilot', 'lesson', 'courses', 'experimental-courses']);
const types = { '.json': 'application/json', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

function resolvePage(pathname) {
  if (pathname === '/curriculum/content/pilot.json' || pathname === '/curriculum/content/locales.json') return pathname;
  if (pathname === '/') return '/index.html';
  if (/^\/courses\/[a-z0-9-]+\/?$/.test(pathname)) return '/courses.html';
  if (/^\/student\/playground(?:\/[a-z0-9-]+)?\/?$/.test(pathname)) return '/courses.html';
  const page = pathname.replace(/^\//, '').replace(/\/?$/, '').replace(/\.html$/, '');
  if (pages.has(page)) return `/${page}.html`;
  if (/^\/packages\/(core|platform)\/src\/[a-z-]+\.js$/.test(pathname)) return pathname;
  if (pathname === '/favicon.svg' || /^\/src\/[^/]+\.(js|css|webp|woff2)$/.test(pathname)) return pathname;
  if (/^\/src\/fonts\/[a-z-]+\.ttf$/.test(pathname)) return pathname;
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const route = resolvePage(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!route) { res.writeHead(404).end('Not found'); return; }
    if (route === '/src/nota-account-config.js') {
      res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store' }).end(accountConfigModule(accountConfig));
      return;
    }
    if (route === '/src/nota-supabase-sdk.js' && accountConfig.url) {
      res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store' }).end(await readFile(accountSDKPath()));
      return;
    }
    const base = route.startsWith('/packages/') || route.startsWith('/curriculum/') ? resolve(root, '..') : root;
    const path = resolve(base, `.${route}`);
    if (!path.startsWith(base + sep)) { res.writeHead(403).end(); return; }
    if (!(await stat(path)).isFile()) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(await readFile(path));
  } catch { res.writeHead(404).end('Not found'); }
});
server.listen(port, host, () => console.log(`Nota is ready at http://${host}:${port}`));
server.on('error', error => { console.error(error.message); process.exit(1); });
