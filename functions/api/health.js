export async function onRequestGet({ env }) {
  if (!env.TMDB_READ_TOKEN) {
    return Response.json({ ok: false, error: 'TMDB_READ_TOKEN missing' }, { status: 500 });
  }
  const res = await fetch('https://api.themoviedb.org/3/authentication', {
    headers: {
      Authorization: `Bearer ${env.TMDB_READ_TOKEN}`,
      Accept: 'application/json',
    },
  });
  const data = await res.json().catch(() => ({}));
  return Response.json(
    {
      ok: res.ok && Boolean(data.success),
      tmdbStatus: res.status,
      tmdbAuthenticated: Boolean(data.success),
    },
    {
      status: res.ok ? 200 : 502,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
