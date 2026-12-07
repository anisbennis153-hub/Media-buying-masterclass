/**
 * Turns dist/ into a ready-to-host folder:
 *   1. 404.html = index.html            — SPA routing on hosts without rewrites
 *   2. content/ slimmed                 — only what the browser actually fetches
 *   3. hosting config files copied in   — Netlify, Vercel, Apache, static hosts
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const SRC = 'deploy';

// 1. SPA fallback
fs.copyFileSync(path.join(DIST, 'index.html'), path.join(DIST, '404.html'));

// the admin page is served from a real folder so Apache can require a password
// (the administration is created further down, per language, inside protected folders)

// 2. drop payloads the app never requests
// gallery.json carries the figure → chapter/lesson mapping, so the raw
// figures.json catalogue is no longer fetched by the browser
const UNUSED = ['content.json', 'figures.json', 'mapping.json'];
for (const f of UNUSED) {
  const p = path.join(DIST, 'content', f);
  if (fs.existsSync(p)) { fs.rmSync(p); console.log('  removed unused', f); }
}

// 2b. protection kit (generator page + .htaccess for the admin folder)
const HOSTINGER = path.join('deploy-hostinger');
const PROT = path.join(HOSTINGER, 'protection');
if (fs.existsSync(PROT)) {
  fs.mkdirSync(path.join(DIST, 'protection'), { recursive: true });
  for (const entry of fs.readdirSync(PROT)) {
    // only the server rule needs to be online; the generator page and the
    // instructions stay in the release folder, on the owner's computer
    if (entry === 'htpasswd-generator.html' || entry.endsWith('.txt')) continue;
    fs.cpSync(path.join(PROT, entry), path.join(DIST, 'protection', entry), { recursive: true });
    console.log('  added protection/' + entry);
  }
}
// The administration lives in real folders (/fr/admin/ and /ar/admin/) so that
// Apache can require a password BEFORE serving anything: mod_dir then redirects
// /fr/admin to /fr/admin/, which is protected. Without this, the SPA fallback
// would hand index.html to anyone who knows the address.
const ADMIN_HT = path.join(HOSTINGER, 'admin', '.htaccess');
for (const lang of ['fr', 'ar']) {
  // the language folder now exists on disk: give it the app shell, otherwise
  // Apache would answer /fr with an empty directory
  fs.mkdirSync(path.join(DIST, lang), { recursive: true });
  fs.copyFileSync(path.join(DIST, 'index.html'), path.join(DIST, lang, 'index.html'));
  const dir = path.join(DIST, lang, 'admin');
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(path.join(DIST, 'index.html'), path.join(dir, 'index.html'));
  if (fs.existsSync(ADMIN_HT)) fs.copyFileSync(ADMIN_HT, path.join(dir, '.htaccess'));
  console.log(`  added ${lang}/admin/ (page + .htaccess)`);
}

// 3. hosting config
if (fs.existsSync(SRC)) {
  for (const entry of fs.readdirSync(SRC)) {
    fs.copyFileSync(path.join(SRC, entry), path.join(DIST, entry));
    console.log('  added', entry);
  }
}

const walk = (dir, acc = 0) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) acc = walk(p, acc);
    else acc += fs.statSync(p).size;
  }
  return acc;
};
const bytes = walk(DIST);
const lessons = fs.readdirSync(path.join(DIST, 'content/lessons')).length;
console.log(`dist ready · ${(bytes / 1024 / 1024).toFixed(1)} MB · ${lessons} lesson files`);
