const TMDB_BASE = 'https://api.themoviedb.org/3';
const SITE = 'https://movie.farkhanmaul.id';

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      ...(item ? { item } : {}),
    })),
  };
}

const ROUTE_SPECS = [
  {
    regex: /^\/movie\/(\d+)\/?$/,
    shell: '/movie/shell/',
    tmdb: (id) =>
      `movie/${id}?language=en-US&append_to_response=credits,videos,watch/providers,release_dates,external_ids`,
    meta: (d, id) => {
      const year = d.release_date ? ` (${d.release_date.slice(0, 4)})` : '';
      const rating = d.vote_average ? ` · ★ ${d.vote_average.toFixed(1)}` : '';
      return {
        h1: d.title || 'Movie',
        overview: d.overview || '',
        preloadPoster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : '',
        title: `${d.title || 'Movie'}${year}${rating} | MovieDB`,
        description: (d.overview || `Details, cast, trailer, box office, and streaming providers for ${d.title || 'this movie'}.`).slice(0, 155),
        image: d.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}`
          : d.poster_path
            ? `https://image.tmdb.org/t/p/w500${d.poster_path}`
            : `${SITE}/og-default.png`,
        canonical: `${SITE}/movie/${id}`,
        breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Movies', `${SITE}/movies/`], [d.title || 'Movie', `${SITE}/movie/${id}`]]),
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Movie',
          name: d.title,
          datePublished: d.release_date || undefined,
          description: d.overview || undefined,
          image: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : undefined,
          url: `${SITE}/movie/${id}`,
          aggregateRating:
            d.vote_count > 0
              ? {
                  '@type': 'AggregateRating',
                  ratingValue: Number(d.vote_average?.toFixed(1) || 0),
                  bestRating: 10,
                  ratingCount: d.vote_count,
                }
              : undefined,
        },
      };
    },
  },
  {
    regex: /^\/tv\/(\d+)\/?$/,
    shell: '/tv/shell/',
    tmdb: (id) =>
      `tv/${id}?language=en-US&append_to_response=credits,aggregate_credits,videos,watch/providers,content_ratings,external_ids`,
    meta: (d, id) => {
      const year = d.first_air_date ? ` (${d.first_air_date.slice(0, 4)})` : '';
      const rating = d.vote_average ? ` · ★ ${d.vote_average.toFixed(1)}` : '';
      return {
        h1: d.name || 'TV Series',
        overview: d.overview || '',
        preloadPoster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : '',
        title: `${d.name || 'TV Series'}${year}${rating} | MovieDB`,
        description: (d.overview || `Seasons, episodes, cast, and streaming availability for ${d.name || 'this TV series'}.`).slice(0, 155),
        image: d.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}`
          : d.poster_path
            ? `https://image.tmdb.org/t/p/w500${d.poster_path}`
            : `${SITE}/og-default.png`,
        canonical: `${SITE}/tv/${id}`,
        breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['TV Shows', `${SITE}/tv/`], [d.name || 'TV Series', `${SITE}/tv/${id}`]]),
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'TVSeries',
          name: d.name,
          datePublished: d.first_air_date || undefined,
          numberOfSeasons: d.number_of_seasons || undefined,
          numberOfEpisodes: d.number_of_episodes || undefined,
          description: d.overview || undefined,
          image: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : undefined,
          url: `${SITE}/tv/${id}`,
        },
      };
    },
  },
  {
    regex: /^\/(?:person|cast|crew)\/(\d+)\/?$/,
    shell: '/person/shell/',
    tmdb: (id) => `person/${id}?language=en-US&append_to_response=combined_credits,images,tagged_images,external_ids,translations`,
    meta: (d, id) => ({
      h1: d.name || 'Person',
      overview: (d.biography || '').slice(0, 320),
      preloadPoster: d.profile_path ? `https://image.tmdb.org/t/p/w342${d.profile_path}` : '',
      title: `${d.name || 'Person'} — Filmography & Credits | MovieDB`,
      description: (d.biography || `Explore movies, TV shows, photos, and full credits for ${d.name || 'this person'}.`).slice(0, 155),
      image: d.profile_path ? `https://image.tmdb.org/t/p/w500${d.profile_path}` : `${SITE}/og-default.png`,
      canonical: `${SITE}/person/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['People', `${SITE}/people/`], [d.name || 'Person', `${SITE}/person/${id}`]]),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: d.name,
        jobTitle: d.known_for_department || undefined,
        image: d.profile_path ? `https://image.tmdb.org/t/p/w500${d.profile_path}` : undefined,
        url: `${SITE}/person/${id}`,
      },
    }),
  },
  {
    regex: /^\/collection\/(\d+)\/?$/,
    shell: '/collection/shell/',
    tmdb: (id) => `collection/${id}?language=en-US&include_image_language=en,null&append_to_response=images`,
    meta: (d, id) => ({
      h1: d.name || 'Collection',
      overview: d.overview || '',
      preloadPoster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : '',
      title: `${d.name || 'Collection'} — Franchise Guide | MovieDB`,
      description: (d.overview || `Browse all movies in ${d.name || 'this franchise'} in chronological order with runtime and box office totals.`).slice(0, 155),
      image: d.backdrop_path
        ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}`
        : `${SITE}/og-default.png`,
      canonical: `${SITE}/collection/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Movies', `${SITE}/movies/`], [d.name || 'Collection', `${SITE}/collection/${id}`]]),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: d.name,
        description: d.overview || undefined,
        url: `${SITE}/collection/${id}`,
      },
    }),
  },
  {
    regex: /^\/company\/(\d+)\/?$/,
    shell: '/company/shell/',
    tmdb: (id) => `company/${id}?append_to_response=images,alternative_names`,
    meta: (d, id) => ({
      h1: d.name || 'Production Studio',
      overview: d.description || '',
      title: `${d.name || 'Production Studio'} — Movies | MovieDB`,
      description: `Discover top movies produced by ${d.name || 'this studio'}${d.origin_country ? ` (${d.origin_country})` : ''} on MovieDB.`,
      image: d.logo_path ? `https://image.tmdb.org/t/p/w500${d.logo_path}` : `${SITE}/og-default.png`,
      canonical: `${SITE}/company/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Movies', `${SITE}/movies/`], [d.name || 'Studio', `${SITE}/company/${id}`]]),
    }),
  },
  {
    regex: /^\/network\/(\d+)\/?$/,
    shell: '/network/shell/',
    tmdb: (id) => `network/${id}?append_to_response=images,alternative_names`,
    meta: (d, id) => ({
      h1: d.name || 'TV Network',
      title: `${d.name || 'TV Network'} — Original Series | MovieDB`,
      description: `Browse top TV shows and original series airing on ${d.name || 'this network'} on MovieDB.`,
      image: d.logo_path ? `https://image.tmdb.org/t/p/w500${d.logo_path}` : `${SITE}/og-default.png`,
      canonical: `${SITE}/network/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['TV Shows', `${SITE}/tv/`], [d.name || 'Network', `${SITE}/network/${id}`]]),
    }),
  },
  {
    regex: /^\/keyword\/(\d+)\/?$/,
    shell: '/keyword/shell/',
    tmdb: (id) => `keyword/${id}`,
    meta: (d, id) => ({
      h1: `#${d.name || 'Topic'}`,
      title: `#${d.name || 'Topic'} — Movies & TV Shows | MovieDB`,
      description: `Explore movies and TV series tagged with "${d.name || 'this topic'}" on MovieDB by FarkhanMaul.`,
      image: `${SITE}/og-default.png`,
      canonical: `${SITE}/keyword/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Movies', `${SITE}/movies/`], [`#${d.name || 'Topic'}`, `${SITE}/keyword/${id}`]]),
    }),
  },
  {
    regex: /^\/list\/(\d+)\/?$/,
    shell: '/list/shell/',
    tmdb: (id) => `list/${id}?language=en-US`,
    meta: (d, id) => ({
      h1: d.name || `List #${id}`,
      overview: d.description || '',
      title: `${d.name || 'Curated List'} — Community List | MovieDB`,
      description: (d.description || `Browse movies curated in ${d.name || 'this community list'} on MovieDB.`).slice(0, 155),
      image: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : `${SITE}/og-default.png`,
      canonical: `${SITE}/list/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Movies', `${SITE}/movies/`], [d.name || 'List', `${SITE}/list/${id}`]]),
    }),
  },
  {
    regex: /^\/credit\/([A-Za-z0-9]+)\/?$/,
    shell: '/credit/shell/',
    tmdb: (id) => `credit/${id}`,
    meta: (d, id) => ({
      h1: d.person?.name || 'Credit',
      title: `${d.person?.name || 'Credit'} in ${d.media?.title || d.media?.name || 'Title'} | MovieDB`,
      description: `${d.job || d.department || 'Credit'} details for ${d.person?.name || 'talent'} on MovieDB.`,
      image: d.person?.profile_path ? `https://image.tmdb.org/t/p/w500${d.person.profile_path}` : `${SITE}/og-default.png`,
      canonical: `${SITE}/credit/${id}`,
      breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['People', `${SITE}/people/`], [d.person?.name || 'Credit', `${SITE}/credit/${id}`]]),
    }),
  },
  {
    regex: /^\/genre\/(\d+)\/?$/,
    shell: '/genre/shell/',
    tmdb: () => `genre/movie/list?language=en-US`,
    meta: (d, id) => {
      const found = (d.genres || []).find((g) => String(g.id) === String(id));
      const name = found?.name || `Genre #${id}`;
      return {
        h1: name,
        title: `${name} Movies & TV Shows | MovieDB`,
        description: `Explore popular and top-rated ${name} movies and TV series with verified TMDB ratings on MovieDB.`,
        image: `${SITE}/og-default.png`,
        canonical: `${SITE}/genre/${id}`,
        breadcrumbs: breadcrumbJsonLd([['Home', `${SITE}/`], ['Genres', `${SITE}/genres/`], [name, `${SITE}/genre/${id}`]]),
      };
    },
  },
];

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

async function fetchTmdbCached(pathWithQuery, env, waitUntil) {
  const url = `${TMDB_BASE}/${pathWithQuery}`;
  const cache = caches.default;
  const key = new Request(url, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit.json();

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${env.TMDB_READ_TOKEN}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  const text = await res.text();
  waitUntil(
    cache.put(
      key,
      new Response(text, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      })
    )
  );
  return JSON.parse(text);
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function onRequest(context) {
  const { request, env, next, waitUntil } = context;
  const url = new URL(request.url);

  // Redirect legacy /cast/:id or /crew/:id to canonical /person/:id
  const legacyPerson = url.pathname.match(/^\/(?:cast|crew)\/(\d+)\/?$/);
  if (legacyPerson) {
    return Response.redirect(`${SITE}/person/${legacyPerson[1]}`, 301);
  }

  // Redirect legacy /tvshows or /toprated
  if (url.pathname === '/tvshows' || url.pathname === '/tvshows/') {
    return Response.redirect(`${SITE}/tv/`, 301);
  }
  if (url.pathname === '/toprated' || url.pathname === '/toprated/') {
    return Response.redirect(`${SITE}/top-rated/`, 301);
  }

  // Dynamic OpenGraph Card for /wrapped shared links (?u=&p=&a=petualang)
  if (url.pathname === '/wrapped' || url.pathname === '/wrapped/') {
    const owner = (url.searchParams.get('u') || '').trim().slice(0, 40);
    const period = (url.searchParams.get('p') || 'All-Time Recap').trim().slice(0, 32);
    const archKey = (url.searchParams.get('a') || 'petualang').toLowerCase();
    const archMap = {
      petualang: { name: 'THE ADVENTURER', img: `${SITE}/images/archetypes/petualang.webp` },
      visioner: { name: 'THE VISIONARY', img: `${SITE}/images/archetypes/visioner.webp` },
      adrenalin: { name: 'ADRENALINE CHASER', img: `${SITE}/images/archetypes/adrenalin.webp` },
      penyelam: { name: 'SOUL DIVER', img: `${SITE}/images/archetypes/penyelam.webp` },
      penghibur: { name: 'THE ENTERTAINER', img: `${SITE}/images/archetypes/penghibur.webp` },
      misteri: { name: 'MYSTERY HUNTER', img: `${SITE}/images/archetypes/misteri.webp` },
    };
    const arch = archMap[archKey] || archMap.petualang;
    const ogTitle = owner
      ? `${owner}'s Cinema Wrapped (${period}) · ${arch.name} | Movie DB`
      : `Cinema Wrapped — Discover Your Movie Archetype | Movie DB`;
    const ogDesc = owner
      ? `${owner} unlocked ${arch.name} on Cinema Wrapped! Check their Genre DNA, favorite era & build yours free with zero login.`
      : `Turn your watched movies & TV shows into a Collectible Archetype Card (The Adventurer, The Visionary & more). Free, zero login, 9:16 IG Story ready.`;

    const res = await next();
    return new HTMLRewriter()
      .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', ogTitle); } })
      .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', ogDesc); } })
      .on('meta[property="og:image"]', { element(el) { el.setAttribute('content', arch.img); } })
      .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', ogTitle); } })
      .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', ogDesc); } })
      .on('meta[name="twitter:image"]', { element(el) { el.setAttribute('content', arch.img); } })
      .transform(res);
  }

  // Stop infinite crawler spider traps on deep entity pages (/person, /company, /network, /keyword, /collection)
  // Real users still get full SSR/SPA pages; bots get lightweight noindex without burning TMDB subrequests.
  const ua = request.headers.get('user-agent') || '';
  const isDeepTrap = /^\/(?:person|cast|crew|company|network|keyword|collection)\/\d+\/?$/.test(url.pathname);
  const isCrawler = /Googlebot|bingbot|Yandex|Baiduspider|AhrefsBot|SemrushBot|Bytespider|GPTBot|ClaudeBot|PetalBot|MJ12bot|DotBot|nginx-ssl early hints/i.test(ua);
  if (isDeepTrap && isCrawler) {
    return new Response('<!doctype html><meta name="robots" content="noindex,nofollow"><title>Not Indexed</title>', {
      status: 410,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  }

  for (const spec of ROUTE_SPECS) {
    const match = url.pathname.match(spec.regex);
    if (!match) continue;
    const id = match[1];

    // Full-page Edge HTML cache for ultra-low TTFB
    const pageCache = caches.default;
    const pageCacheKey = new Request(`${SITE}${url.pathname}`, { method: 'GET' });
    const cachedPage = await pageCache.match(pageCacheKey);
    if (cachedPage) {
      const hit = new Response(cachedPage.body, cachedPage);
      hit.headers.set('X-Page-Cache', 'HIT');
      return hit;
    }

    let [assetRes, data] = await Promise.all([
      env.ASSETS.fetch(new Request(new URL(spec.shell, url.origin))),
      env.TMDB_READ_TOKEN ? fetchTmdbCached(spec.tmdb(id), env, waitUntil).catch(() => null) : Promise.resolve(null),
    ]);

    if (assetRes.status >= 300 && assetRes.status < 400) {
      const loc = assetRes.headers.get('location');
      if (loc) {
        assetRes = await env.ASSETS.fetch(new Request(new URL(loc, url.origin)));
      }
    }

    if (!data) {
      return new Response(assetRes.body, {
        status: 404,
        headers: assetRes.headers,
      });
    }

function trimSsrPayload(data) {
  if (!data || typeof data !== 'object') return data;
  const out = { ...data };
  if (out.credits) {
    const keyJobs = new Set(['Director', 'Writer', 'Screenplay', 'Story', 'Producer', 'Executive Producer', 'Original Music Composer', 'Director of Photography']);
    out.credits = {
      cast: (out.credits.cast || []).slice(0, 24),
      crew: (out.credits.crew || []).filter((c) => keyJobs.has(c.job)).slice(0, 24),
    };
  }
  if (out.aggregate_credits) {
    out.aggregate_credits = {
      cast: (out.aggregate_credits.cast || []).slice(0, 24),
      crew: (out.aggregate_credits.crew || []).slice(0, 24),
    };
  }
  if (out.videos?.results) {
    out.videos = { results: out.videos.results.slice(0, 12) };
  }
  if (out['watch/providers']?.results) {
    const wp = out['watch/providers'].results;
    const keep = {};
    if (wp.ID) keep.ID = wp.ID;
    if (wp.US) keep.US = wp.US;
    out['watch/providers'] = { results: keep };
  }
  if (out.release_dates?.results) {
    out.release_dates = {
      results: out.release_dates.results.filter((r) => r.iso_3166_1 === 'ID' || r.iso_3166_1 === 'US'),
    };
  }
  if (out.content_ratings?.results) {
    out.content_ratings = {
      results: out.content_ratings.results.filter((r) => r.iso_3166_1 === 'ID' || r.iso_3166_1 === 'US'),
    };
  }
  return out;
}

    const meta = spec.meta(data, id);
    const payload = safeJsonForScript({ id, data: trimSsrPayload(data) });

    const rewriter = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(meta.title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', meta.title);
        },
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        },
      })
      .on('meta[property="og:image"]', {
        element(el) {
          el.setAttribute('content', meta.image);
        },
      })
      .on('meta[property="og:url"]', {
        element(el) {
          el.setAttribute('content', meta.canonical);
        },
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', meta.title);
        },
      })
      .on('meta[name="twitter:description"]', {
        element(el) {
          el.setAttribute('content', meta.description);
        },
      })
      .on('meta[name="twitter:image"]', {
        element(el) {
          el.setAttribute('content', meta.image);
        },
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', meta.canonical);
        },
      })
      .on('head', {
        element(el) {
          if (meta.preloadPoster) {
            el.append(
              `<link rel="preload" as="image" href="${escHtml(meta.preloadPoster)}" fetchpriority="high">`,
              { html: true }
            );
          }
          if (meta.jsonLd) {
            el.append(
              `<script type="application/ld+json">${safeJsonForScript(meta.jsonLd)}</script>`,
              { html: true }
            );
          }
          if (meta.breadcrumbs) {
            el.append(
              `<script type="application/ld+json">${safeJsonForScript(meta.breadcrumbs)}</script>`,
              { html: true }
            );
          }
          el.append(
            `<script id="tmdb-initial" type="application/json">${payload}</script>`,
            { html: true }
          );
        },
      })
      .on('#detail-root', {
        element(el) {
          if (meta.h1) {
            const posterHtml = meta.preloadPoster
              ? `<img src="${escHtml(meta.preloadPoster)}" alt="${escHtml(meta.h1)}" width="342" height="513" fetchpriority="high" class="detail-poster">`
              : `<div class="skel skel-detail-poster"></div>`;
            el.setInnerContent(
              `<section class="detail-hero"><div class="container detail-grid">${posterHtml}<div><h1 class="detail-title">${escHtml(meta.h1)}</h1>${meta.overview ? `<p class="overview">${escHtml(meta.overview)}</p>` : ''}</div></div></section>`,
              { html: true }
            );
          }
        },
      });

    const out = rewriter.transform(assetRes);
    const htmlText = await out.text();
    const headers = new Headers(out.headers);
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400');
    headers.set('X-Page-Cache', 'MISS');
    const finalRes = new Response(htmlText, { status: 200, headers });
    waitUntil(pageCache.put(pageCacheKey, finalRes.clone()));
    return finalRes;
  }

  return next();
}
