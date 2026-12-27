// Cloudflare Pages Function: /sitemap-popular.xml
// Zero-maintenance dynamic XML sitemap auto-refreshed from TMDB every 24 hours at the Edge.

const SITE = 'https://movie.farkhanmaul.id';
const TMDB = 'https://api.themoviedb.org/3';

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function tmdbGet(path, token) {
  const res = await fetch(`${TMDB}/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function onRequestGet(context) {
  const { env, waitUntil } = context;
  const cache = caches.default;
  const cacheKey = new Request(`${SITE}/sitemap-popular.xml?v=1`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hit = new Response(cached.body, cached);
    hit.headers.set('X-Sitemap-Cache', 'HIT');
    return hit;
  }

  const today = new Date().toISOString().slice(0, 10);
  const urls = new Map();

  if (env.TMDB_READ_TOKEN) {
    const [tMov, pMov, topMov, tTv, pTv, pPeople] = await Promise.all([
      tmdbGet('trending/movie/week?language=en-US', env.TMDB_READ_TOKEN).catch(() => null),
      tmdbGet('movie/popular?language=en-US&page=1', env.TMDB_READ_TOKEN).catch(() => null),
      tmdbGet('discover/movie?language=en-US&sort_by=vote_average.desc&vote_count.gte=5000&page=1', env.TMDB_READ_TOKEN).catch(() => null),
      tmdbGet('trending/tv/week?language=en-US', env.TMDB_READ_TOKEN).catch(() => null),
      tmdbGet('tv/popular?language=en-US&page=1', env.TMDB_READ_TOKEN).catch(() => null),
      tmdbGet('person/popular?language=en-US&page=1', env.TMDB_READ_TOKEN).catch(() => null),
    ]);

    for (const m of [...(tMov?.results || []), ...(pMov?.results || []), ...(topMov?.results || [])]) {
      if (m?.id) urls.set(`${SITE}/movie/${m.id}`, { lastmod: today, priority: '0.8' });
    }
    for (const t of [...(tTv?.results || []), ...(pTv?.results || [])]) {
      if (t?.id) urls.set(`${SITE}/tv/${t.id}`, { lastmod: today, priority: '0.8' });
    }
    for (const p of (pPeople?.results || []).slice(0, 20)) {
      if (p?.id) urls.set(`${SITE}/person/${p.id}`, { lastmod: today, priority: '0.6' });
    }
  }

  // Flagship franchise collections
  for (const cid of [86311, 119, 10, 726871, 263, 87359, 645, 295, 131296]) {
    urls.set(`${SITE}/collection/${cid}`, { lastmod: today, priority: '0.7' });
  }

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...urls.entries()]
      .map(
        ([loc, meta]) =>
          `  <url><loc>${escXml(loc)}</loc><lastmod>${meta.lastmod}</lastmod><changefreq>weekly</changefreq><priority>${meta.priority}</priority></url>`
      )
      .join('\n') +
    '\n</urlset>\n';

  const res = new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
      'X-Sitemap-Cache': 'MISS',
    },
  });

  waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
