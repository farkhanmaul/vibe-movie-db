const TMDB_BASE = 'https://api.themoviedb.org/3';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function callLlm(env, systemPrompt, userPrompt) {
  const attempts = [];
  if (env.GROQ_API_KEY) {
    attempts.push(
      { url: GROQ_URL, key: env.GROQ_API_KEY, model: 'openai/gpt-oss-20b' },
      { url: GROQ_URL, key: env.GROQ_API_KEY, model: 'qwen/qwen3.8-27b' }
    );
  }
  if (env.OPENROUTER_API_KEY) {
    attempts.push({
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: env.OPENROUTER_API_KEY,
      model: 'openrouter/free',
    });
  }

  let lastErr = 'No AI provider configured';
  for (const a of attempts) {
    try {
      const res = await fetch(a.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${a.key}`,
          'Content-Type': 'application/json',
          'User-Agent': 'MovieDB-Wrapped/1.0',
        },
        body: JSON.stringify({
          model: a.model,
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        lastErr = `${a.model} HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '';
      const cleaned = content.replace(/^```json\s*|\s*```$/g, '').trim();
      return { json: JSON.parse(cleaned), model: a.model };
    } catch (e) {
      lastErr = String(e?.message || e);
    }
  }
  throw new Error(lastErr);
}

async function resolveTmdbTitle(token, item) {
  const hdr = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
  const title = String(item.title || '').trim();
  if (!title) return null;
  const preferredType = item.media_type === 'tv' ? 'tv' : item.media_type === 'movie' ? 'movie' : 'multi';

  const searchUrl = new URL(`${TMDB_BASE}/search/${preferredType}`);
  searchUrl.searchParams.set('query', title);
  searchUrl.searchParams.set('language', 'en-US');
  searchUrl.searchParams.set('include_adult', 'false');
  if (item.year && preferredType === 'movie') searchUrl.searchParams.set('year', String(item.year));
  if (item.year && preferredType === 'tv') searchUrl.searchParams.set('first_air_date_year', String(item.year));

  let res = await fetch(searchUrl.toString(), { headers: hdr });
  let data = await res.json().catch(() => ({}));
  let hit = (data.results || []).find((x) => x.media_type !== 'person');

  if (!hit && preferredType !== 'multi') {
    const fb = new URL(`${TMDB_BASE}/search/multi`);
    fb.searchParams.set('query', title);
    fb.searchParams.set('language', 'en-US');
    res = await fetch(fb.toString(), { headers: hdr });
    data = await res.json().catch(() => ({}));
    hit = (data.results || []).find((x) => x.media_type === 'movie' || x.media_type === 'tv');
  }
  if (!hit) return null;

  const mtype = hit.media_type === 'tv' || preferredType === 'tv' ? 'tv' : 'movie';
  const detRes = await fetch(`${TMDB_BASE}/${mtype}/${hit.id}?language=en-US`, { headers: hdr });
  const det = await detRes.json().catch(() => hit);

  const epRun = (det.episode_run_time && det.episode_run_time[0]) || 48;
  const runtime =
    det.runtime || (mtype === 'tv' ? epRun * Math.min(det.number_of_episodes || 8, 16) : 115);
  const yearStr = (det.release_date || det.first_air_date || '2020').slice(0, 4);

  return {
    id: det.id,
    media_type: mtype,
    title: det.title || det.name || title,
    year: parseInt(yearStr, 10) || 2020,
    rating: Number(Number(det.vote_average || 0).toFixed(1)),
    runtime: Math.round(runtime || 115),
    genres: (det.genres || []).map((g) => g.name),
    poster_path: det.poster_path || null,
  };
}

function fallbackSplit(text) {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 20)
    .map((title) => ({ title, media_type: 'multi' }));
}

const ipBuckets = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQ = 25;

function checkRateLimit(ip) {
  const now = Date.now();
  const prev = ipBuckets.get(ip) || [];
  const recent = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQ) {
    ipBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  if (ipBuckets.size > 500) {
    for (const [k, v] of ipBuckets.entries()) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) ipBuckets.delete(k);
    }
  }
  return true;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
  if (!checkRateLimit(ip)) {
    return Response.json(
      { ok: false, error: 'Too many AI requests. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': '120' } }
    );
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return Response.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const mode = body.mode || 'parse';

  if (mode === 'parse') {
    const rawText = String(body.text || '').trim().slice(0, 1200);
    if (rawText.length < 2) {
      return Response.json({ ok: false, error: 'Enter at least 1 movie or TV title.' }, { status: 400 });
    }
    if (!env.TMDB_READ_TOKEN) {
      return Response.json({ ok: false, error: 'TMDB token not configured on server.' }, { status: 500 });
    }

    let parsedItems = [];
    let usedAi = false;
    if (env.GROQ_API_KEY || env.OPENROUTER_API_KEY) {
      try {
        const { json: aiOut } = await callLlm(
          env,
          'You extract movie and TV show titles from messy user text (often Indonesian/English mixed with typos). Fix typos, expand shorthand like "dune 1 2" into separate titles ("Dune" 2021, "Dune: Part Two" 2024), ignore filler words like "dll", "nanti nyusul". Return ONLY JSON: {"items":[{"title":"Exact English TMDB Title","media_type":"movie"|"tv","year":2021}]}. Max 20 items.',
          rawText
        );
        if (Array.isArray(aiOut.items) && aiOut.items.length) {
          parsedItems = aiOut.items.slice(0, 20);
          usedAi = true;
        }
      } catch {
        parsedItems = fallbackSplit(rawText);
      }
    } else {
      parsedItems = fallbackSplit(rawText);
    }

    const resolvedRaw = await Promise.all(
      parsedItems.map((it) => resolveTmdbTitle(env.TMDB_READ_TOKEN, it).catch(() => null))
    );
    const seen = new Set();
    const items = [];
    for (const r of resolvedRaw) {
      if (!r) continue;
      const key = `${r.media_type}:${r.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(r);
    }

    return Response.json(
      { ok: true, usedAi, requestedCount: parsedItems.length, items },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (mode === 'analyze') {
    const stats = body.stats || {};
    const titles = Array.isArray(body.titles) ? body.titles.slice(0, 30) : [];
    if (!titles.length) {
      return Response.json({ ok: false, error: 'Daftar tontonan kosong.' }, { status: 400 });
    }
    if (!env.GROQ_API_KEY && !env.OPENROUTER_API_KEY) {
      return Response.json({ ok: false, error: 'AI key belum terkonfigurasi.' }, { status: 500 });
    }

    try {
      const { json: ai, model } = await callLlm(
        env,
        'You are a sharp, warm, Spotify Wrapped-style film critic writing in crisp English. Return ONLY valid JSON: {"persona":"2-3 word cool archetype title","tagline":"1 punchy sentence","analysis":"2-3 insightful sentences analyzing their genre DNA, era preference, and rating standards","recommendations":[{"title":"Movie or Series Title","year":2020,"reason":"1 concise sentence explaining why it fits their taste"}]}. Give exactly 3 recommendations NOT already in the user list.',
        JSON.stringify({ period: body.period || 'All-Time', owner: body.owner || 'You', stats, titles })
      );
      return Response.json({ ok: true, model, ai }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: `AI analysis failed: ${String(err?.message || err)}` }, { status: 502 });
    }
  }

  if (mode === 'translate') {
    const text = String(body.text || '').trim().slice(0, 2000);
    const title = String(body.title || '').trim().slice(0, 120);
    if (text.length < 4) {
      return Response.json({ ok: false, error: 'Nothing to translate.' }, { status: 400 });
    }
    if (!env.GROQ_API_KEY && !env.OPENROUTER_API_KEY) {
      return Response.json({ ok: false, error: 'AI key not configured.' }, { status: 500 });
    }
    try {
      const { json: out, model } = await callLlm(
        env,
        'You are a natural Indonesian film subtitle & synopsis translator. Translate the given English movie/TV synopsis into natural, fluent, engaging Bahasa Indonesia (do not translate proper character/place names awkwardly). Return ONLY JSON: {"translation":"..."}',
        `Title: ${title}\nSynopsis: ${text}`
      );
      return Response.json(
        { ok: true, model, translation: String(out.translation || '').trim() },
        { headers: { 'Cache-Control': 'public, max-age=3600' } }
      );
    } catch (err) {
      return Response.json({ ok: false, error: `Translation failed: ${String(err?.message || err)}` }, { status: 502 });
    }
  }

  return Response.json({ ok: false, error: 'Mode tidak dikenali.' }, { status: 400 });
}
