// Chaos Office demo server. Zero dependencies: `node server.js`
// - Serves the stage (index.html) and the phone remote (remote.html)
// - Relays audience "chaos" taps to the stage with Server-Sent Events
//
// Open the STAGE at http://localhost:3000 (WebMCP needs a secure context;
// localhost counts, a LAN IP does not). Phones use the LAN URL printed below.

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const CHAOS_TYPES = ['break'];

let locked = true;           // audience remote starts locked until Act 1
let tapCount = 0;
const clients = new Set();   // open SSE responses
const lastTapByIp = new Map();

function lanAddress() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal) return a.address;
    }
  }
  return 'localhost';
}
const REMOTE_URL = `http://${lanAddress()}:${PORT}/remote`;

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}

// Optional "Ask Gemini" box on the stage. The key stays here on the server.
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

async function askGemini({ contents, tools, system }) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
    body: JSON.stringify({
      systemInstruction: system ? { parts: [{ text: String(system) }] } : undefined,
      contents,
      tools: tools && tools.length ? [{ functionDeclarations: tools }] : undefined,
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.message || `Gemini returned HTTP ${r.status}`);
  return data.candidates?.[0]?.content || { role: 'model', parts: [] };
}

function readJson(req, max = 1e4) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > max) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch { resolve({}); } });
  });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: state\ndata: ${JSON.stringify({ locked, tapCount })}\n\n`);
    clients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(ping); clients.delete(res); });
    return;
  }

  if (url.pathname === '/info') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ remoteUrl: REMOTE_URL, locked, tapCount }));
  }

  if (url.pathname === '/chaos' && req.method === 'POST') {
    const { type } = await readJson(req);
    if (!CHAOS_TYPES.includes(type)) { res.writeHead(400); return res.end('unknown chaos type'); }
    if (locked) { res.writeHead(423); return res.end('locked'); }
    const ip = req.socket.remoteAddress;
    const now = Date.now();
    if (now - (lastTapByIp.get(ip) || 0) < 1500) { res.writeHead(429); return res.end('slow down'); }
    lastTapByIp.set(ip, now);
    tapCount++;
    broadcast('chaos', { type, tapCount });
    res.writeHead(204); return res.end();
  }

  if (url.pathname === '/gemini') {
    // Only the stage laptop may spend the key, never audience phones on the LAN.
    if (!isLocal(req)) { res.writeHead(403); return res.end('stage only'); }
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET') return res.end(JSON.stringify({ configured: !!GEMINI_KEY, model: GEMINI_MODEL }));
    if (req.method !== 'POST') { res.writeHead(405); return res.end('{}'); }
    if (!GEMINI_KEY) { res.writeHead(503); return res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not set. Restart with: GEMINI_API_KEY=... node server.js' })); }
    try {
      const content = await askGemini(await readJson(req, 2e6));
      return res.end(JSON.stringify({ content }));
    } catch (e) {
      res.writeHead(502); return res.end(JSON.stringify({ error: e.message }));
    }
  }

  if (url.pathname === '/lock' && req.method === 'POST') {
    const body = await readJson(req);
    locked = !!body.locked;
    broadcast('state', { locked, tapCount });
    res.writeHead(204); return res.end();
  }

  let file = url.pathname === '/' ? '/index.html' : url.pathname === '/remote' ? '/remote.html' : url.pathname;
  file = path.normalize(path.join(ROOT, file));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nChaos Office is running\n');
  console.log(`  Stage (open in Chrome with WebMCP enabled):  http://localhost:${PORT}`);
  console.log(`  Audience remote (phones, same Wi-Fi):        ${REMOTE_URL}`);
  console.log(`  Ask Gemini box:  ${GEMINI_KEY ? `on (${GEMINI_MODEL})` : 'off (start with GEMINI_API_KEY=... to turn it on)'}\n`);
});
