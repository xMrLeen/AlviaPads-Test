// Hilfe für start.bat. «pruefen»: Ist der Port frei (0), läuft der Shop schon (2, öffnet ihn) oder sitzt dort etwas anderes (3)?
// «warten»: Browser öffnen, sobald der Shop antwortet.
import net from 'node:net'; import { spawn } from 'node:child_process';
const PORT = Number(process.env.ALVIA_PORT) || 3300, U = `http://localhost:${PORT}`, warte = ms => new Promise(r => setTimeout(r, ms));
const belegt = () => new Promise(r => { const s = net.connect({ port: PORT, host: '127.0.0.1', timeout: 1500 }); s.once('connect', () => { s.destroy(); r(true); }); for (const e of ['error', 'timeout']) s.once(e, () => { s.destroy(); r(false); }); });
const unser = async () => { try { const j = await (await fetch(U + '/api/katalog', { signal: AbortSignal.timeout(3000) })).json(); return Array.isArray(j.produkte) && j.produkte.some(p => p.art === 'pad'); } catch { return false; } };
const auf = () => { if (process.env.ALVIA_KEIN_BROWSER) return console.log(`Browser: ${U}`); const [b, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', U]] : process.platform === 'darwin' ? ['open', [U]] : ['xdg-open', [U]]; spawn(b, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); };
if (process.argv[2] === 'pruefen') { if (!await belegt()) process.exitCode = 0; else if (await unser()) { console.log(`Der Shop läuft schon: ${U}`); auf(); process.exitCode = 2; } else process.exitCode = 3; }
else for (let i = 0; i < 120; i++) { if (await unser()) { auf(); break; } await warte(400); }
