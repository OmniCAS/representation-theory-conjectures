// Local preview: builds dist/, serves it, and rebuilds when content/, assets/ or scripts/ change.
//   npm run dev                 http://127.0.0.1:10371/
//   PORT=10400 npm run dev      another port
//   HOST=0.0.0.0 npm run dev    listen on all interfaces
//   npm run preview             serve without watching
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { join, extname, normalize, dirname, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 10371);
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

function rebuild() {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], { stdio: 'inherit' });
  return r.status === 0;
}

if (!rebuild()) process.exit(1);

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let p = decodeURIComponent(url.pathname);
    const file = normalize(join(DIST, p));
    const inside = relative(DIST, file);
    if (inside === '..' || inside.startsWith('..' + sep) || isAbsolute(inside)) { res.writeHead(403).end(); return; }
    let s = await stat(file).catch(() => null);
    if (s && s.isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' + url.search }).end(); return; }
      const index = join(file, 'index.html');
      s = await stat(index).catch(() => null);
      if (s) return send(res, index);
    } else if (s) return send(res, file);
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(await readFile(join(DIST, '404.html')));
  } catch (e) {
    res.writeHead(500).end(String(e));
  }
});

async function send(res, file) {
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(await readFile(file));
}

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is in use. Try: PORT=<free port> npm run dev`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`Preview: http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}/  (Chinese: /zh/)`);
  if (process.argv.includes('--no-watch')) return;
  let timer = null;
  for (const dir of ['content', 'assets', 'scripts']) {
    watch(join(ROOT, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => { console.log('Change detected, rebuilding…'); rebuild(); }, 120);
    });
  }
  console.log('Watching content/, assets/, scripts/ for changes.');
});
