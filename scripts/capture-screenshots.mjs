// Captures Play Store screenshots from the web build of Remindo.
//
// Usage:
//   npm i -D playwright-core          # once
//   node scripts/capture-screenshots.mjs
//
// Requires Google Chrome or Edge installed (uses it via playwright-core channel).
// Output: store-assets/screenshots/*.png at 1080x2400.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'store-assets', 'screenshots');
const PORT = 4173;

const SHOTS = [
  { name: '01-home', url: '/?demo=1&shot=home' },
  { name: '02-new-task', url: '/?demo=1&shot=editor' },
  { name: '03-settings', url: '/?demo=1&shot=settings' },
  { name: '04-lock', url: '/?shot=lock' },
];

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.map': 'application/json',
};

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: 'inherit', shell: true, cwd: ROOT, ...opts });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

async function exportWeb() {
  if (!existsSync(join(DIST, 'index.html'))) {
    console.log('→ expo export --platform web');
    await run('npx', ['expo', 'export', '--platform', 'web']);
  } else {
    console.log('→ dist/ exists, skipping export (delete dist/ to rebuild)');
  }
}

function serve() {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path === '/') path = '/index.html';
      const file = normalize(join(DIST, path));
      if (!file.startsWith(DIST)) {
        res.writeHead(403).end();
        return;
      }
      const data = await readFile(file).catch(() => readFile(join(DIST, 'index.html')));
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => {
    server.listen(PORT, () => resolve(server));
  });
}

async function main() {
  await exportWeb();

  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    console.error('playwright-core not installed. Run: npm i -D playwright-core');
    process.exit(1);
  }

  const server = await serve();
  const browser = await chromium
    .launch({ channel: 'chrome' })
    .catch(() => chromium.launch({ channel: 'msedge' }));

  // 540x1200 CSS px @2x => 1080x2400 PNG
  const context = await browser.newContext({
    viewport: { width: 540, height: 1200 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const { mkdir } = await import('node:fs/promises');
  await mkdir(OUT, { recursive: true });

  for (const shot of SHOTS) {
    await page.goto(`http://localhost:${PORT}${shot.url}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500); // fonts + sqlite wasm + seed
    await page.screenshot({ path: join(OUT, `${shot.name}.png`) });
    console.log(`✓ store-assets/screenshots/${shot.name}.png`);
  }

  await browser.close();
  server.close();
  console.log('Done. Review the PNGs, then upload to Play Console.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
