// Kleiner Webserver für die Warteliste: liefert nur die Dateien aus dem Ordner www auf Port 3000.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), 'www');
const TYP = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.txt': 'text/plain' };

http.createServer((req, res) => {
  let datei;
  try { datei = path.join(WURZEL, decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { res.writeHead(400).end(); return; }
  if (datei !== WURZEL && !datei.startsWith(WURZEL + path.sep)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(datei) && fs.statSync(datei).isDirectory()) datei = path.join(datei, 'index.html');
  let status = 200;
  if (!fs.existsSync(datei)) { datei = path.join(WURZEL, '404.html'); status = 404; }
  res.writeHead(status, { 'Content-Type': TYP[path.extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(datei).pipe(res);
}).listen(3000, '127.0.0.1', () => console.log('Warteliste läuft auf http://localhost:3000'));
