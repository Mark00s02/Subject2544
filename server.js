// Small local web server. NO_OPEN=1 stops it opening the browser, PORT changes the port.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };

http.createServer((req, res) => {
  let file;
  try { file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { res.writeHead(400).end(); return; }
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (file.endsWith(path.sep)) file += 'index.html';
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data);
  });
}).on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? 'Port is busy. Close the other game window, or set PORT to another number.' : e.message);
  process.exit(1);
}).listen(process.env.PORT || 8254, '127.0.0.1', function () {
  const url = `http://localhost:${this.address().port}/`;
  console.log(`SUBJECT 2544 is running at ${url}\nClose this window to stop it.`);
  if (process.platform === 'win32' && !process.env.NO_OPEN) spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore' });
});
