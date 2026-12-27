// Post-deploy live smoke test for https://movie.farkhanmaul.id/
const BASE = process.env.SMOKE_BASE || 'https://movie.farkhanmaul.id';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; MovieDB-Smoke/1.0)' };

const checks = [
  ['/', (txt) => txt.includes('MovieDB') && txt.includes('application/ld+json')],
  ['/movies/', (txt) => txt.includes('<h1')],
  ['/tv/', (txt) => txt.includes('<h1')],
  ['/top-rated/', (txt) => txt.includes('<h1')],
  ['/genres/', (txt) => txt.includes('<h1')],
  ['/people/', (txt) => txt.includes('<h1')],
  ['/providers/', (txt) => txt.includes('<h1')],
  ['/wrapped/', (txt) => txt.includes('<h1')],
  ['/search/', (txt) => txt.includes('noindex,follow')],
  ['/movie/299534', (txt) => txt.includes('<h1') && txt.includes('Avengers: Endgame') && txt.includes('BreadcrumbList')],
  ['/collection/86311', (txt) => txt.includes('<h1') && txt.includes('Avengers') && txt.includes('BreadcrumbList')],
  ['/person/1190668', (txt) => txt.includes('<h1') && txt.includes('BreadcrumbList')],
  ['/api/tmdb/movie/299534', (txt) => JSON.parse(txt).title === 'Avengers: Endgame'],
  ['/api/fx', (txt) => JSON.parse(txt).ok === true && JSON.parse(txt).rate > 1000],
  ['/sitemap-index.xml', (txt) => txt.includes('sitemap-0.xml')],
  ['/sitemap-popular.xml', (txt) => txt.includes('/movie/') && txt.includes('/collection/')],
  ['/robots.txt', (txt) => txt.includes('sitemap-popular.xml')],
  ['/icon-192.png', () => true],
];

let failed = 0;
await Promise.all(
  checks.map(async ([path, assertFn]) => {
    try {
      const res = await fetch(`${BASE}${path}`, { headers: UA });
      const txt = path.endsWith('.png') ? '' : await res.text();
      const ok = res.status === 200 && assertFn(txt);
      if (!ok) {
        failed++;
        console.error(`FAIL ${path}: status=${res.status}`);
      } else {
        console.log(`PASS ${path} (${res.status})`);
      }
    } catch (e) {
      failed++;
      console.error(`FAIL ${path}: ${e.message}`);
    }
  })
);

if (failed > 0) {
  console.error(`\nSmoke test failed (${failed}/${checks.length})`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} live smoke checks passed!`);
