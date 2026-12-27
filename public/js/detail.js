(() => {
  const M = window.MDB;
  const root = document.getElementById('detail-root');
  if (!M || !root) return;

  const kind = root.dataset.detailKind;

  function readInitial() {
    const el = document.getElementById('tmdb-initial');
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || '{}');
    } catch {
      return null;
    }
  }

  function extractId() {
    const match = window.location.pathname.match(/\/(\d+)\/?$/);
    return match ? match[1] : null;
  }

  function pickTrailer(videos) {
    const list = (videos?.results || []).filter((v) => v.site === 'YouTube');
    return (
      list.find((v) => v.type === 'Trailer' && v.official) ||
      list.find((v) => v.type === 'Trailer') ||
      list.find((v) => v.type === 'Teaser') ||
      list[0] ||
      null
    );
  }

  function movieCert(releaseDates) {
    const results = releaseDates?.results || [];
    for (const region of ['ID', 'US']) {
      const entry = results.find((r) => r.iso_3166_1 === region);
      const cert = entry?.release_dates?.find((x) => x.certification)?.certification;
      if (cert) return `${region}: ${cert}`;
    }
    return '';
  }

  function tvCert(contentRatings) {
    const results = contentRatings?.results || [];
    for (const region of ['ID', 'US']) {
      const entry = results.find((r) => r.iso_3166_1 === region);
      if (entry?.rating) return `${region}: ${entry.rating}`;
    }
    return '';
  }

  function renderProvidersHtml(providersObj, region) {
    const data = providersObj?.results?.[region];
    if (!data) {
      return `<p class="muted">No streaming provider listings reported for region ${M.esc(region)}.</p>`;
    }
    const sections = [
      ['Stream', data.flatrate],
      ['Free / Ads', data.free || data.ads],
      ['Rent', data.rent],
      ['Buy', data.buy],
    ].filter(([, list]) => Array.isArray(list) && list.length > 0);

    if (!sections.length) {
      return `<p class="muted">No streaming providers listed for ${M.esc(region)}.</p>`;
    }

    return sections
      .map(
        ([label, list]) => `
        <div class="mb-16">
          <div class="stat-label mb-16">${M.esc(label)}</div>
          <div class="provider-list">
            ${list
              .map(
                (p) => `
              <span class="provider-chip">
                ${p.logo_path ? `<img src="https://image.tmdb.org/t/p/w92${M.esc(p.logo_path)}" alt="" width="26" height="26" loading="lazy" />` : ''}
                <span>${M.esc(p.provider_name)}</span>
              </span>`
              )
              .join('')}
          </div>
        </div>`
      )
      .join('');
  }

  function bindWatchlistToggle(item) {
    const btn = document.getElementById('toggle-watchlist-btn');
    if (!btn || !M.watchlist) return;
    const sync = () => {
      const active = M.watchlist.has(item.media_type, item.id);
      btn.textContent = active ? '✓ On Watchlist' : '🔖 Watchlist';
      btn.classList.toggle('btn-wrapped-added', active);
    };
    sync();
    btn.addEventListener('click', () => {
      M.watchlist.toggle(item);
      sync();
    });
  }

  function bindSynopsisTranslate(mediaType, id, title, originalOverview) {
    const btn = document.getElementById('translate-synopsis-btn');
    const p = document.getElementById('detail-overview');
    if (!btn || !p || !originalOverview) return;
    let isId = false;
    let cachedId = null;

    btn.addEventListener('click', async () => {
      if (isId) {
        p.textContent = originalOverview;
        isId = false;
        btn.classList.remove('is-id');
        btn.textContent = '🌐 Translate to ID';
        return;
      }
      if (cachedId) {
        p.textContent = cachedId;
        isId = true;
        btn.classList.add('is-id');
        btn.textContent = '🌐 Original (EN)';
        return;
      }
      btn.disabled = true;
      btn.textContent = '⏳ Translating...';
      try {
        // 1. Try official TMDB Indonesian translation first (free & fast)
        const idData = await M.api(`${mediaType}/${id}`, { language: 'id-ID' }).catch(() => null);
        let translated = (idData?.overview || '').trim();
        // 2. Fallback to Groq AI translation if TMDB id-ID synopsis is missing or identical
        if (!translated || translated === originalOverview.trim()) {
          const res = await fetch('/api/ai-parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'translate', title, text: originalOverview }),
          });
          const data = await res.json();
          if (data.ok && data.translation) translated = data.translation;
        }
        if (translated) {
          cachedId = translated;
          p.textContent = cachedId;
          isId = true;
          btn.classList.add('is-id');
          btn.textContent = '🌐 Original (EN)';
        } else {
          btn.textContent = '🌐 Translate to ID';
        }
      } catch {
        btn.textContent = '🌐 Translate to ID';
      } finally {
        btn.disabled = false;
      }
    });
  }

  function bindWrappedToggle(item) {
    const btn = document.getElementById('toggle-wrapped-btn');
    if (!btn || !M.wrapped) return;
    const sync = () => {
      const active = M.wrapped.has(item.media_type, item.id);
      btn.textContent = active ? '✓ In My Wrapped' : '+ Add to Wrapped';
      btn.classList.toggle('btn-wrapped-added', active);
    };
    sync();
    btn.addEventListener('click', () => {
      M.wrapped.toggle(item);
      sync();
    });
  }

  function bindProviders(providersObj) {
    const box = document.getElementById('providers-box');
    if (!box) return;
    let region = providersObj?.results?.ID ? 'ID' : 'US';
    const render = () => {
      box.innerHTML = renderProvidersHtml(providersObj, region);
      document.querySelectorAll('[data-prov-region]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.provRegion === region);
      });
    };
    document.querySelectorAll('[data-prov-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        region = btn.dataset.provRegion;
        render();
      });
    });
    render();
  }

  function renderCastSection(cast) {
    const top = (cast || []).slice(0, 12);
    if (!top.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head"><h2 class="section-title">Top Cast</h2></div>
          <div class="cast-grid">
            ${top
              .map(
                (p) => `
              <a href="/person/${p.id}" class="person-card">
                <div class="poster-wrap">
                  <img src="${M.esc(M.profile(p.profile_path, 'w185'))}" alt="${M.esc(p.name)}" width="185" height="278" loading="lazy" class="poster-img" />
                </div>
                <div class="card-body">
                  <div class="card-title">${M.esc(p.name)}</div>
                  <div class="card-sub">${M.esc(p.character || '')}</div>
                </div>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderRelated(title, list, type) {
    const items = (list || []).slice(0, 12);
    if (!items.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head"><h2 class="section-title">${M.esc(title)}</h2></div>
          <div class="media-grid">
            ${items.map((x) => M.cardHtml(x, type, false)).join('')}
          </div>
        </div>
      </section>`;
  }

  async function renderMovie(id, initialData) {
    const d =
      initialData ||
      (await M.api(`movie/${id}`, {
        append_to_response: 'credits,videos,similar,recommendations,watch/providers,release_dates',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = movieCert(d.release_dates);
    const directors = (d.credits?.crew || []).filter((c) => c.job === 'Director');
    const providers = d['watch/providers'];

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w1280'))}" alt="" width="1280" height="720" fetchpriority="high" class="hero-bg" />
        <div class="container detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w500'))}" alt="${M.esc(d.title)}" width="500" height="750" class="detail-poster" />
          <div>
            <h1 class="detail-title">${M.esc(d.title)}</h1>
            ${d.tagline ? `<p class="tagline">"${M.esc(d.tagline)}"</p>` : ''}
            <div class="facts">
              ${cert ? `<span class="cert-badge">${M.esc(cert)}</span>` : ''}
              <span class="rating-inline">★ ${(d.vote_average || 0).toFixed(1)} (${Number(d.vote_count || 0).toLocaleString()} votes)</span>
              ${d.release_date ? `<span>${M.esc(d.release_date)}</span>` : ''}
              ${d.runtime ? `<span>${M.esc(M.formatRuntime(d.runtime))}</span>` : ''}
            </div>
            <div class="chip-list mb-16">
              ${(d.genres || []).map((g) => `<a href="/genre/${g.id}?type=movie" class="chip">${M.esc(g.name)}</a>`).join('')}
            </div>
            <div class="synopsis-head">
              <span class="stat-label">Synopsis</span>
              ${d.overview ? `<button type="button" class="translate-btn" id="translate-synopsis-btn">🌐 Translate to ID</button>` : ''}
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              <button type="button" class="btn btn-secondary" id="toggle-wrapped-btn">+ Add to Wrapped</button>
              <button type="button" class="btn btn-secondary" id="toggle-watchlist-btn">🔖 Watchlist</button>
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            <div class="stat-grid">
              <div class="stat-box"><div class="stat-label">Status</div><div class="stat-val">${M.esc(d.status || '—')}</div></div>
              <div class="stat-box"><div class="stat-label">Budget</div><div class="stat-val">${M.esc(M.formatMoney(d.budget))}</div></div>
              <div class="stat-box"><div class="stat-label">Revenue</div><div class="stat-val">${M.esc(M.formatMoney(d.revenue))}</div></div>
              ${
                directors.length
                  ? `<div class="stat-box"><div class="stat-label">Director</div><div class="stat-val">${directors
                      .map((dir) => `<a href="/person/${dir.id}" class="section-link">${M.esc(dir.name)}</a>`)
                      .join(', ')}</div></div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Where to Watch</h2>
            <div class="tabs" role="group" aria-label="Streaming region">
              <button type="button" class="tab-btn" data-prov-region="ID">Indonesia (ID)</button>
              <button type="button" class="tab-btn" data-prov-region="US">United States (US)</button>
            </div>
          </div>
          <div id="providers-box"></div>
        </div>
      </section>

      ${
        d.belongs_to_collection
          ? `<section class="section">
              <div class="container">
                <div class="collection-banner">
                  <div>
                    <span class="pill">Franchise Collection</span>
                    <h2 class="section-title mt-12">${M.esc(d.belongs_to_collection.name)}</h2>
                  </div>
                  <a href="/collection/${d.belongs_to_collection.id}" class="btn btn-primary">Explore Collection →</a>
                </div>
              </div>
            </section>`
          : ''
      }

      ${renderCastSection(d.credits?.cast)}

      ${
        (d.production_companies || []).length
          ? `<section class="section">
              <div class="container">
                <div class="section-head"><h2 class="section-title">Production Studios</h2></div>
                <div class="chip-list">
                  ${d.production_companies
                    .map((c) => `<a href="/company/${c.id}" class="chip">${M.esc(c.name)}</a>`)
                    .join('')}
                </div>
              </div>
            </section>`
          : ''
      }

      ${renderRelated('Recommended For You', d.recommendations?.results, 'movie')}
      ${renderRelated('Similar Movies', d.similar?.results, 'movie')}
      </div>
    `;

    if (trailer) {
      document.getElementById('play-trailer-btn')?.addEventListener('click', () => {
        M.openTrailer(trailer.key, `${d.title} — ${trailer.name}`);
      });
    }
    const itemMeta = {
      id: d.id,
      media_type: 'movie',
      title: d.title,
      year: parseInt((d.release_date || '2020').slice(0, 4), 10) || 2020,
      rating: Number(Number(d.vote_average || 0).toFixed(1)),
      runtime: Math.round(d.runtime || 115),
      genres: (d.genres || []).map((g) => g.name),
      poster_path: d.poster_path || null,
      watched2026: true,
    };
    bindWrappedToggle(itemMeta);
    bindWatchlistToggle(itemMeta);
    bindSynopsisTranslate('movie', d.id, d.title, d.overview || '');
    bindProviders(providers);
  }

  async function renderTV(id, initialData) {
    const d =
      initialData ||
      (await M.api(`tv/${id}`, {
        append_to_response: 'credits,videos,similar,recommendations,watch/providers,content_ratings',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = tvCert(d.content_ratings);
    const providers = d['watch/providers'];
    const seasons = (d.seasons || []).filter((s) => s.season_number >= 0);

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w1280'))}" alt="" width="1280" height="720" fetchpriority="high" class="hero-bg" />
        <div class="container detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w500'))}" alt="${M.esc(d.name)}" width="500" height="750" class="detail-poster" />
          <div>
            <h1 class="detail-title">${M.esc(d.name)}</h1>
            ${d.tagline ? `<p class="tagline">"${M.esc(d.tagline)}"</p>` : ''}
            <div class="facts">
              ${cert ? `<span class="cert-badge">${M.esc(cert)}</span>` : ''}
              <span class="rating-inline">★ ${(d.vote_average || 0).toFixed(1)} (${Number(d.vote_count || 0).toLocaleString()} votes)</span>
              ${d.first_air_date ? `<span>First aired ${M.esc(d.first_air_date)}</span>` : ''}
              <span>${M.esc(d.number_of_seasons || 0)} Seasons · ${M.esc(d.number_of_episodes || 0)} Episodes</span>
            </div>
            <div class="chip-list mb-16">
              ${(d.genres || []).map((g) => `<a href="/genre/${g.id}?type=tv" class="chip">${M.esc(g.name)}</a>`).join('')}
            </div>
            <div class="synopsis-head">
              <span class="stat-label">Synopsis</span>
              ${d.overview ? `<button type="button" class="translate-btn" id="translate-synopsis-btn">🌐 Translate to ID</button>` : ''}
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              <button type="button" class="btn btn-secondary" id="toggle-wrapped-btn">+ Add to Wrapped</button>
              <button type="button" class="btn btn-secondary" id="toggle-watchlist-btn">🔖 Watchlist</button>
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            <div class="stat-grid">
              <div class="stat-box"><div class="stat-label">Status</div><div class="stat-val">${M.esc(d.status || '—')}</div></div>
              <div class="stat-box"><div class="stat-label">Type</div><div class="stat-val">${M.esc(d.type || 'Series')}</div></div>
              <div class="stat-box"><div class="stat-label">Networks</div><div class="stat-val">${M.esc((d.networks || []).map((n) => n.name).join(', ') || '—')}</div></div>
              ${
                (d.created_by || []).length
                  ? `<div class="stat-box"><div class="stat-label">Created By</div><div class="stat-val">${d.created_by
                      .map((c) => `<a href="/person/${c.id}" class="section-link">${M.esc(c.name)}</a>`)
                      .join(', ')}</div></div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Where to Watch</h2>
            <div class="tabs" role="group" aria-label="Streaming region">
              <button type="button" class="tab-btn" data-prov-region="ID">Indonesia (ID)</button>
              <button type="button" class="tab-btn" data-prov-region="US">United States (US)</button>
            </div>
          </div>
          <div id="providers-box"></div>
        </div>
      </section>

      ${
        seasons.length
          ? `<section class="section">
              <div class="container">
                <div class="section-head"><h2 class="section-title">Seasons &amp; Episodes</h2></div>
                <div class="season-list">
                  ${seasons
                    .map(
                      (s) => `
                    <details class="season-item" data-season-num="${s.season_number}">
                      <summary class="season-summary">
                        <span>${M.esc(s.name)} <span class="muted">(${s.episode_count || 0} episodes${s.air_date ? ` · ${s.air_date.slice(0, 4)}` : ''})</span></span>
                        <span class="muted">Expand ▾</span>
                      </summary>
                      <div class="season-body"><p class="muted mt-12">Loading episodes...</p></div>
                    </details>`
                    )
                    .join('')}
                </div>
              </div>
            </section>`
          : ''
      }

      ${renderCastSection(d.credits?.cast)}
      ${renderRelated('Recommended Series', d.recommendations?.results, 'tv')}
      ${renderRelated('Similar TV Shows', d.similar?.results, 'tv')}
      </div>
    `;

    if (trailer) {
      document.getElementById('play-trailer-btn')?.addEventListener('click', () => {
        M.openTrailer(trailer.key, `${d.name} — ${trailer.name}`);
      });
    }
    const epRun = (d.episode_run_time && d.episode_run_time[0]) || 48;
    const tvMeta = {
      id: d.id,
      media_type: 'tv',
      title: d.name,
      year: parseInt((d.first_air_date || '2020').slice(0, 4), 10) || 2020,
      rating: Number(Number(d.vote_average || 0).toFixed(1)),
      runtime: Math.round(epRun * Math.min(d.number_of_episodes || 8, 16)),
      genres: (d.genres || []).map((g) => g.name),
      poster_path: d.poster_path || null,
      watched2026: true,
    };
    bindWrappedToggle(tvMeta);
    bindWatchlistToggle(tvMeta);
    bindSynopsisTranslate('tv', d.id, d.name, d.overview || '');
    bindProviders(providers);

    root.querySelectorAll('details[data-season-num]').forEach((details) => {
      details.addEventListener('toggle', async () => {
        if (!details.open || details.dataset.loaded === '1') return;
        const num = details.dataset.seasonNum;
        const body = details.querySelector('.season-body');
        try {
          const sd = await M.api(`tv/${id}/season/${num}`);
          details.dataset.loaded = '1';
          const eps = sd.episodes || [];
          if (!eps.length) {
            body.innerHTML = '<p class="muted mt-12">No episodes listed for this season.</p>';
            return;
          }
          body.innerHTML = eps
            .map(
              (ep) => `
            <div class="episode-row">
              <img src="${M.esc(ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : '/placeholder-backdrop.svg')}" alt="" width="300" height="169" loading="lazy" class="episode-still" />
              <div>
                <div class="fw-700">E${ep.episode_number} · ${M.esc(ep.name)}</div>
                <div class="card-sub">${M.esc(ep.air_date || 'TBA')}${ep.runtime ? ` · ${ep.runtime}m` : ''}${ep.vote_average ? ` · ★ ${ep.vote_average.toFixed(1)}` : ''}</div>
                <p class="muted mt-12">${M.esc(ep.overview || 'No episode description.')}</p>
              </div>
            </div>`
            )
            .join('');
        } catch {
          body.innerHTML = '<p class="muted mt-12">Could not load season episodes.</p>';
        }
      });
    });
  }

  async function renderPerson(id, initialData) {
    const d = initialData || (await M.api(`person/${id}`, { append_to_response: 'combined_credits' }));
    const castCredits = (d.combined_credits?.cast || [])
      .filter((x) => x.media_type === 'movie' || x.media_type === 'tv')
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    const crewCredits = (d.combined_credits?.crew || [])
      .filter((x) => x.media_type === 'movie' || x.media_type === 'tv')
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

    // Deduplicate by media_type + id
    const dedup = (arr) => {
      const seen = new Set();
      return arr.filter((x) => {
        const key = `${x.media_type}-${x.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };
    const castList = dedup(castCredits);
    const crewList = dedup(crewCredits);

    root.innerHTML = `
      <section class="detail-hero">
        <div class="container detail-grid">
          <img src="${M.esc(M.profile(d.profile_path, 'w500'))}" alt="${M.esc(d.name)}" width="500" height="750" class="detail-poster" />
          <div>
            <span class="pill">${M.esc(d.known_for_department || 'Talent')}</span>
            <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
            <div class="facts">
              ${d.birthday ? `<span>Born: ${M.esc(d.birthday)}</span>` : ''}
              ${d.deathday ? `<span>Died: ${M.esc(d.deathday)}</span>` : ''}
              ${d.place_of_birth ? `<span>${M.esc(d.place_of_birth)}</span>` : ''}
            </div>
            <p class="overview">${M.esc(d.biography || 'No biography available on TMDB.')}</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Filmography</h2>
            <div class="tabs" role="group" aria-label="Credit department">
              <button type="button" class="tab-btn active" data-p-tab="cast">Acting (${castList.length})</button>
              <button type="button" class="tab-btn" data-p-tab="crew">Crew (${crewList.length})</button>
            </div>
          </div>
          <div class="media-grid" id="person-credits-grid">
            ${(castList.length ? castList : crewList).slice(0, 30).map((x) => M.cardHtml(x, x.media_type, true)).join('')}
          </div>
        </div>
      </section>
    `;

    const grid = document.getElementById('person-credits-grid');
    root.querySelectorAll('[data-p-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('[data-p-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        const list = btn.dataset.pTab === 'crew' ? crewList : castList;
        grid.innerHTML = list.length
          ? list.slice(0, 30).map((x) => M.cardHtml(x, x.media_type, true)).join('')
          : '<div class="status-box">No credits in this category.</div>';
      });
    });
  }

  async function renderCollection(id, initialData) {
    const d = initialData || (await M.api(`collection/${id}`));
    const parts = (d.parts || []).slice().sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
    root.innerHTML = `
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w1280'))}" alt="" width="1280" height="720" class="hero-bg" />
        <div class="container detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w500'))}" alt="${M.esc(d.name)}" width="500" height="750" class="detail-poster" />
          <div>
            <span class="pill">Franchise Collection · ${parts.length} Movies</span>
            <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
            <p class="overview">${M.esc(d.overview || 'Explore all films in this collection in chronological order.')}</p>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head"><h2 class="section-title">Movies in Chronological Order</h2></div>
          <div class="media-grid">
            ${parts.map((x) => M.cardHtml(x, 'movie', false)).join('')}
          </div>
        </div>
      </section>
    `;
  }

  async function renderCompany(id, initialData) {
    const [d, moviesRes] = await Promise.all([
      initialData ? Promise.resolve(initialData) : M.api(`company/${id}`),
      M.api('discover/movie', { with_companies: id, sort_by: 'popularity.desc', page: 1 }),
    ]);

    root.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">Production Studio</span>
              <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
              <div class="facts">
                ${d.headquarters ? `<span>HQ: ${M.esc(d.headquarters)}</span>` : ''}
                ${d.origin_country ? `<span>Country: ${M.esc(d.origin_country)}</span>` : ''}
              </div>
              ${d.description ? `<p class="overview">${M.esc(d.description)}</p>` : ''}
            </div>
            ${d.logo_path ? `<img src="https://image.tmdb.org/t/p/w300${M.esc(d.logo_path)}" alt="${M.esc(d.name)}" class="company-logo" />` : ''}
          </div>
          <div class="section-head"><h2 class="section-title">Popular Movies by ${M.esc(d.name)}</h2></div>
          <div class="media-grid">
            ${(moviesRes.results || []).map((x) => M.cardHtml(x, 'movie', false)).join('')}
          </div>
        </div>
      </section>
    `;
  }

  async function renderGenre(id, initialData) {
    const urlType = new URLSearchParams(window.location.search).get('type');
    let type = urlType === 'tv' ? 'tv' : 'movie';
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    const genres = initialData?.genres || (await M.api('genre/movie/list')).genres || [];
    const tvGenres = (await M.api('genre/tv/list').catch(() => ({ genres: [] }))).genres || [];
    const found = [...genres, ...tvGenres].find((g) => String(g.id) === String(id));
    const genreName = found?.name || `Genre #${id}`;

    root.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h1 class="section-title">${M.esc(genreName)}</h1>
            <div class="tabs" role="group" aria-label="Genre media type">
              <button type="button" class="tab-btn ${type === 'movie' ? 'active' : ''}" data-g-type="movie">Movies</button>
              <button type="button" class="tab-btn ${type === 'tv' ? 'active' : ''}" data-g-type="tv">TV Shows</button>
            </div>
          </div>
          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="genre-grid"><div class="status-box">Loading titles...</div></div>
              <div class="pagination">
                <button type="button" class="btn btn-secondary" id="g-prev" disabled>← Previous</button>
                <span class="page-info" id="g-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="g-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar" aria-label="Genre filters">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Filters</strong></div>
                <div class="field">
                  <label for="genre-sort">Sort By</label>
                  <select id="genre-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated (1,000+ votes)</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;

    const grid = document.getElementById('genre-grid');
    const sortEl = document.getElementById('genre-sort');
    const prevBtn = document.getElementById('g-prev');
    const nextBtn = document.getElementById('g-next');
    const pageInfo = document.getElementById('g-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_genres: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = type === 'tv' ? 500 : 1000;
      const data = await M.api(`discover/${type}`, params);
      const items = data.results || [];
      totalPages = Math.min(data.total_pages || 1, 500);
      grid.innerHTML = items.length
        ? items.map((x) => M.cardHtml(x, type, false)).join('')
        : '<div class="status-box">No titles found for this genre.</div>';
      pageInfo.textContent = `Page ${page} of ${totalPages}`;
      prevBtn.disabled = page <= 1;
      nextBtn.disabled = page >= totalPages;
    }

    root.querySelectorAll('[data-g-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.gType;
        page = 1;
        root.querySelectorAll('[data-g-type]').forEach((b) => b.classList.toggle('active', b === btn));
        load();
      });
    });
    sortEl?.addEventListener('change', () => {
      sort = sortEl.value;
      page = 1;
      load();
    });
    prevBtn?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        load();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) {
        page++;
        load();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    await load();
  }

  (async () => {
    const initial = readInitial();
    const id = initial?.id || extractId();
    if (!id) {
      root.innerHTML = '<section class="section"><div class="container"><div class="status-box">Invalid ID. <a href="/" class="section-link">Return home</a></div></div></section>';
      return;
    }
    try {
      if (kind === 'movie') await renderMovie(id, initial?.data);
      else if (kind === 'tv') await renderTV(id, initial?.data);
      else if (kind === 'person') await renderPerson(id, initial?.data);
      else if (kind === 'collection') await renderCollection(id, initial?.data);
      else if (kind === 'company') await renderCompany(id, initial?.data);
      else if (kind === 'genre') await renderGenre(id, initial?.data);
    } catch {
      root.innerHTML = '<section class="section"><div class="container"><div class="status-box">Failed to load details from TMDB. Please try again.</div></div></section>';
    }
  })();
})();
