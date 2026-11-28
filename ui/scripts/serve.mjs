import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT || 5173);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!(pathname === '/' || pathname === '/index.html' || pathname === '/library' || pathname === '/library.html' || pathname === '/kit' || pathname === '/kit.html' || pathname === '/playground' || pathname === '/playground.html' || pathname === '/student' || pathname === '/student.html' || pathname === '/courses' || pathname === '/courses.html' || pathname === '/pilot' || pathname === '/pilot.html' || pathname === '/lesson' || pathname === '/lesson.html' || pathname === '/favicon.svg' || /^\/src\/[^/]+\.(js|css)$/.test(pathname))) { res.writeHead(404).end('Not found'); return; }
    const path = resolve(root, `.${pathname === '/' ? '/index.html' : pathname === '/library' ? '/library.html' : pathname === '/kit' ? '/kit.html' : pathname === '/playground' ? '/playground.html' : pathname === '/student' ? '/student.html' : pathname === '/courses' ? '/courses.html' : pathname === '/pilot' ? '/pilot.html' : pathname === '/lesson' ? '/lesson.html' : pathname}`);
    if (!path.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    if (!(await stat(path)).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(await readFile(path));
  } catch { res.writeHead(404).end('Not found'); }
});
server.listen(port, '127.0.0.1', () => console.log(`Nota is ready at http://localhost:${port}`));
server.on('error', (error) => { console.error(error.message); process.exit(1); });
