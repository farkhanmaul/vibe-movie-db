import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
let errors = 0;

function fail(msg) {
  console.error('FAIL:', msg);
  errors++;
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const requiredFiles = [
  'index.html',
  'movies/index.html',
  'tv/index.html',
  'top-rated/index.html',
  'genres/index.html',
  'people/index.html',
  'providers/index.html',
  'search/index.html',
  'wrapped/index.html',
  'js/wrapped.js',
  'data/farkhan-watched.json',
  'images/archetypes/petualang.webp',
  'images/archetypes/petualang-sm.webp',
  'images/archetypes/visioner.webp',
  'images/archetypes/visioner-sm.webp',
  'images/archetypes/adrenalin.webp',
  'images/archetypes/adrenalin-sm.webp',
  'og-default.png',
  'images/archetypes/penyelam.webp',
  'images/archetypes/penghibur.webp',
  'images/archetypes/misteri.webp',
  'fonts/bebas-neue-400.woff2',
  'fonts/plus-jakarta-400.woff2',
  'fonts/plus-jakarta-600.woff2',
  'fonts/plus-jakarta-800.woff2',
  'movie/shell/index.html',
  'tv/shell/index.html',
  'person/shell/index.html',
  'genre/shell/index.html',
  'collection/shell/index.html',
  'company/shell/index.html',
  'network/shell/index.html',
  'keyword/shell/index.html',
  'list/shell/index.html',
  'credit/shell/index.html',
  '404.html',
  '_headers',
  'robots.txt',
  'sitemap-index.xml',
  'favicon.svg',
  'icon-192.png',
  'icon-512.png',
  'js/app.js',
  'js/pages.js',
  'js/detail.js',
  'js/theme-init.js',
];

for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(distDir, rel))) {
    fail(`Missing required output: ${rel}`);
  }
}

const allFiles = walk(distDir);
let totalJsBytes = 0;
let totalCssBytes = 0;

for (const file of allFiles) {
  const rel = path.relative(distDir, file);
  const content = fs.readFileSync(file, 'utf8');

  // Ensure NO secrets leaked into dist/
  if (/eyJhbGciOiJIUzI1NiJ9\.[A-Za-z0-9_-]+\./.test(content) || /api_key=[0-9a-f]{32}/i.test(content)) {
    fail(`Secret token/key leaked into build output: ${rel}`);
  }

  if (file.endsWith('.js')) totalJsBytes += fs.statSync(file).size;
  if (file.endsWith('.css')) totalCssBytes += fs.statSync(file).size;

  if (file.endsWith('.html')) {
    // Check strict CSP: no inline executable <script> tags and no inline style="..."
    const inlineScripts = [...content.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>/gi)];
    if (inlineScripts.length > 0) {
      fail(`Inline script violates strict CSP in ${rel}: ${inlineScripts[0][0]}`);
    }
    if (/\sstyle="/i.test(content)) {
      fail(`Inline style attribute violates strict CSP in ${rel}`);
    }
  }
}

console.log(`Budget check: total JS (all routes combined) = ${(totalJsBytes / 1024).toFixed(1)} KB, total CSS = ${(totalCssBytes / 1024).toFixed(1)} KB`);
if (totalJsBytes > 180 * 1024) fail(`Total JS budget exceeded: ${totalJsBytes} bytes`);
if (totalCssBytes > 64 * 1024) fail(`CSS budget exceeded: ${totalCssBytes} bytes`);

if (errors > 0) {
  console.error(`\nVerification failed with ${errors} error(s).`);
  process.exit(1);
}
console.log('All verification checks passed!');
