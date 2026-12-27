// Cloudflare Pages Function: /api/fx
// Cached USD -> IDR live exchange rate (ECB / Frankfurter) + US CPI-U inflation table (FRED-backed)

const FALLBACK_RATE = 16500;

// Historical US CPI-U Annual Averages (BLS / FRED CPIAUCSL) for inflation-adjusted box office
const US_CPI_BASE = {
  1930: 16.7, 1935: 13.7, 1940: 14.0, 1945: 18.0, 1950: 24.1, 1955: 26.8,
  1960: 29.6, 1965: 31.5, 1970: 38.8, 1972: 41.8, 1975: 53.8, 1977: 60.6,
  1980: 82.4, 1982: 96.5, 1985: 107.6, 1988: 118.3, 1990: 130.7, 1992: 140.3,
  1994: 148.2, 1995: 152.4, 1997: 160.5, 1999: 166.6, 2000: 172.2, 2001: 177.1,
  2002: 179.9, 2003: 184.0, 2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.3,
  2008: 215.3, 2009: 214.5, 2010: 218.1, 2011: 224.9, 2012: 229.6, 2013: 233.0,
  2014: 236.7, 2015: 237.0, 2016: 240.0, 2017: 245.1, 2018: 251.1, 2019: 255.7,
  2020: 258.8, 2021: 271.0, 2022: 292.7, 2023: 304.7, 2024: 313.7, 2025: 321.5,
  2026: 328.0,
};

export async function onRequestGet(context) {
  const { request, env, waitUntil } = context;
  const cache = caches.default;
  const cacheKey = new Request('https://movie.farkhanmaul.id/api/fx?v=1', { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hit = new Response(cached.body, cached);
    hit.headers.set('X-FX-Cache', 'HIT');
    return hit;
  }

  let rate = FALLBACK_RATE;
  let rateDate = new Date().toISOString().slice(0, 10);
  let rateSource = 'Fallback';

  try {
    const fxRes = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR', {
      headers: { Accept: 'application/json', 'User-Agent': 'MovieDB-FX/1.0' },
    });
    if (fxRes.ok) {
      const fx = await fxRes.json();
      if (fx?.rates?.IDR && Number(fx.rates.IDR) > 1000) {
        rate = Math.round(Number(fx.rates.IDR));
        rateDate = fx.date || rateDate;
        rateSource = 'ECB / Frankfurter';
      }
    }
  } catch {
    // keep fallback
  }

  const cpi = { ...US_CPI_BASE };
  let cpiLatestYear = 2026;
  let cpiLatest = cpi[2026];
  let cpiSource = 'BLS CPI-U';

  if (env.FRED_API_KEY) {
    try {
      const fredUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=CPIAUCSL&sort_order=desc&limit=1&file_type=json&api_key=${encodeURIComponent(env.FRED_API_KEY)}`;
      const fredRes = await fetch(fredUrl, { headers: { Accept: 'application/json' } });
      if (fredRes.ok) {
        const fd = await fredRes.json();
        const obs = fd?.observations?.[0];
        const val = parseFloat(obs?.value);
        const yr = parseInt(String(obs?.date || '').slice(0, 4), 10);
        if (Number.isFinite(val) && val > 200 && Number.isFinite(yr) && yr >= 2024) {
          cpi[yr] = Math.round(val * 10) / 10;
          cpiLatestYear = yr;
          cpiLatest = cpi[yr];
          cpiSource = 'FRED CPIAUCSL';
        }
      }
    } catch {
      // keep base table
    }
  }

  const body = JSON.stringify({
    ok: true,
    base: 'USD',
    target: 'IDR',
    rate,
    date: rateDate,
    source: rateSource,
    cpiLatestYear,
    cpiLatest,
    cpiSource,
    cpi,
  });

  const res = new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=21600, s-maxage=43200, stale-while-revalidate=86400',
      'X-FX-Cache': 'MISS',
    },
  });

  waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
