#!/usr/bin/env node
// Après `expo export -p web` : transforme dist/ en PWA installable et hors ligne.
// - ajoute manifest, icône iPhone et métadonnées « app » dans index.html
// - écrit un service worker qui met en cache tous les fichiers (audio compris)
// - copie index.html en 404.html (GitHub Pages : les liens profonds retombent sur l'appli)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8')).expo;
const BASE = (app.experiments?.baseUrl ?? '').replace(/\/$/, '');

const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else files.push(path.relative(DIST, p).split(path.sep).join('/'));
  }
})(DIST);

const precache = files.filter((f) => !['sw.js', '404.html', 'metadata.json'].includes(f)).map((f) => `${BASE}/${f}`);
const hash = crypto.createHash('sha1');
for (const f of files) hash.update(f);
const version = hash.digest('hex').slice(0, 10);

fs.writeFileSync(
  path.join(DIST, 'sw.js'),
  `// Généré par scripts/postexport.mjs
const CACHE = 'appli-arabe-${version}';
const FILES = ${JSON.stringify([`${BASE}/`, ...precache])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Navigation : toujours l'appli (index.html), même hors ligne
  if (e.request.mode === 'navigate') {
    const shell = () => caches.match('${BASE}/index.html');
    e.respondWith(fetch(e.request).then((res) => (res.ok ? res : shell().then((s) => s || res))).catch(shell));
    return;
  }
  // Fichiers : cache d'abord (les noms contiennent un hash, ils ne changent pas)
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok && (res.type === 'basic' || res.type === 'default')) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    })),
  );
});
`,
);

const head = `
    <link rel="manifest" href="${BASE}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png" />
    <meta name="theme-color" content="#5B6B2F" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Arabe" />
    <script>if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('${BASE}/sw.js', { scope: '${BASE}/' }));</script>
`;
const indexPath = path.join(DIST, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}</head>`);
// Plein écran sur iPhone (encoche) :
html = html.replace(/<meta name="viewport" content="[^"]*"\s*\/?>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
fs.writeFileSync(indexPath, html);
fs.writeFileSync(path.join(DIST, '404.html'), html);
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
console.log(`✓ PWA : ${precache.length} fichiers en cache (version ${version}), base « ${BASE || '/'} »`);
