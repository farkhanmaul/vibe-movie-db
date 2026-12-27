const TMDB_BASE = 'https://api.themoviedb.org/3';

const ALLOWED_PATTERNS = [
  /^trending\/(all|movie|tv|person)\/(day|week)$/,
  /^movie\/(popular|now_playing|upcoming|top_rated)$/,
  /^movie\/\d+(\/(credits|videos|similar|recommendations|watch\/providers|release_dates|keywords|reviews|images|external_ids))?$/,
  /^tv\/(popular|airing_today|on_the_air|top_rated)$/,
  /^tv\/\d+(\/(credits|videos|similar|recommendations|watch\/providers|content_ratings|keywords|images|external_ids))?$/,
  /^tv\/\d+\/season\/\d+$/,
  /^person\/popular$/,
  /^person\/\d+(\/(combined_credits|movie_credits|tv_credits|images|external_ids))?$/,
  /^genre\/(movie|tv)\/list$/,
  /^discover\/(movie|tv)$/,
  /^search\/(multi|movie|tv|person|collection|company|keyword)$/,
  /^collection\/\d+$/,
  /^company\/\d+$/,
  /^network\/\d+$/,
  /^configuration$/,
];

const ALLOWED_QUERY_KEYS = new Set([
  'page',
  'query',
  'language',
  'region',
  'sort_by',
  'with_genres',
  'with_cast',
  'with_crew',
  'with_companies',
  'with_networks',
  'with_keywords',
  'with_watch_providers',
  'watch_region',
  'primary_release_year',
  'first_air_date_year',
  'primary_release_date.gte',
  'primary_release_date.lte',
  'vote_average.gte',
  'vote_average.lte',
  'vote_count.gte',
  'append_to_response',
  'include_adult',
]);

function getCacheTtl(path) {
  if (path.startsWith('genre/') || path === 'configuration') return 86400;
  if (path.startsWith('search/')) return 300;
  if (path.startsWith('trending/') || path.startsWith('discover/')) return 1800;
  return 3600;
}

export async function onRequestGet(context) {
  const { request, env, params } = context;

  if (!env.TMDB_READ_TOKEN) {
    return Response.json({ error: 'Server TMDB token not configured' }, { status: 500 });
  }

  const segments = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const tmdbPath = segments.join('/').replace(/^\/+|\/+$/g, '');

  if (!tmdbPath || !ALLOWED_PATTERNS.some((rx) => rx.test(tmdbPath))) {
    return Response.json({ error: 'Endpoint not allowed' }, { status: 400 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(`${TMDB_BASE}/${tmdbPath}`);

  for (const [key, value] of incomingUrl.searchParams.entries()) {
    if (ALLOWED_QUERY_KEYS.has(key) && value !== '') {
      upstreamUrl.searchParams.set(key, value);
    }
  }
  if (!upstreamUrl.searchParams.has('language')) {
    upstreamUrl.searchParams.set('language', 'en-US');
  }
  upstreamUrl.searchParams.set('include_adult', 'false');

  const ttl = getCacheTtl(tmdbPath);
  const cache = caches.default;
  const cacheKey = new Request(upstreamUrl.toString(), { method: 'GET' });

  const cached = await cache.match(cacheKey);
  if (cached) {
    const hit = new Response(cached.body, cached);
    hit.headers.set('X-Cache', 'HIT');
    return hit;
  }

  const upstreamRes = await fetch(upstreamUrl.toString(), {
    headers: {
      Authorization: `Bearer ${env.TMDB_READ_TOKEN}`,
      Accept: 'application/json',
    },
  });

  const body = await upstreamRes.text();
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Cache': 'MISS',
    'Cache-Control': upstreamRes.ok
      ? `public, max-age=${Math.min(ttl, 600)}, s-maxage=${ttl}, stale-while-revalidate=86400`
      : 'no-store',
  });

  const response = new Response(body, { status: upstreamRes.status, headers });

  if (upstreamRes.ok) {
    context.waitUntil(cache.put(cacheKey, response.clone()));
  }

  return response;
}
