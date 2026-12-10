import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4185);
if (PORT === 4180) {
  console.error('Refusing to bind port 4180 (reserved for Unfoldia V4 server).');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    let p = decodeURIComponent(u.pathname);
    if (p === '/rooftop-escape/v2') {
      res.writeHead(302, { Location: '/rooftop-escape/v2/' + u.search });
      res.end();
      return;
    }
    if (p.startsWith('/rooftop-escape/v2/')) {
      p = p.slice('/rooftop-escape/v2'.length);
    }
    if (p === '/' || p === '') p = '/index.html';
    const filePath = path.resolve(ROOT, '.' + p);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let st = null;
    try { st = fs.statSync(filePath); } catch (_) {}
    if (st && st.isDirectory()) {
      const idx = path.join(filePath, 'index.html');
      try { st = fs.statSync(idx); } catch (_) { st = null; }
      if (st) return serveFile(idx, st, req, res);
    }
    if (!st || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found: ' + u.pathname);
      return;
    }
    serveFile(filePath, st, req, res);
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

function serveFile(filePath, st, req, res) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (m) {
      const start = m[1] ? parseInt(m[1], 10) : 0;
      const end = m[2] ? parseInt(m[2], 10) : st.size - 1;
      if (start <= end && end < st.size) {
        res.writeHead(206, {
          'Content-Type': type,
          'Content-Range': `bytes ${start}-${end}/${st.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': st.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Rooftop Escape V2 Dev Server ready at http://127.0.0.1:${PORT}/rooftop-escape/v2/`);
});
