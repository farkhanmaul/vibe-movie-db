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
    const match = window.location.pathname.match(/\/([A-Za-z0-9]+)\/?$/);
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

  function renderExternalLinks(ext, isPerson = false) {
    if (!ext) return '';
    const links = [];
    if (ext.imdb_id) {
      links.push([`https://www.imdb.com/${isPerson ? 'name' : 'title'}/${encodeURIComponent(ext.imdb_id)}/`, 'IMDb ↗']);
    }
    if (ext.instagram_id) links.push([`https://www.instagram.com/${encodeURIComponent(ext.instagram_id)}/`, 'Instagram ↗']);
    if (ext.twitter_id) links.push([`https://x.com/${encodeURIComponent(ext.twitter_id)}`, 'X ↗']);
    if (ext.wikidata_id) links.push([`https://www.wikidata.org/wiki/${encodeURIComponent(ext.wikidata_id)}`, 'Wikidata ↗']);
    if (!links.length) return '';
    return `<div class="ext-links">${links
      .map(([href, label]) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="ext-pill">${label}</a>`)
      .join('')}</div>`;
  }

  function renderKeywordsHtml(keywordsObj, isTv = false) {
    const list = (isTv ? keywordsObj?.results : keywordsObj?.keywords) || [];
    if (!list.length) return '';
    return `
      <div class="kw-row">
        <span class="stat-label">Topics</span>
        <div class="chip-list">
          ${list
            .slice(0, 14)
            .map((k) => `<a href="/keyword/${k.id}" class="kw-chip">#${M.esc(k.name)}</a>`)
            .join('')}
        </div>
      </div>`;
  }

  function renderVideosSection(videos) {
    const list = (videos?.results || []).filter((v) => v.site === 'YouTube').slice(0, 10);
    if (list.length <= 1) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Videos, Trailers &amp; Clips (${list.length})</h2>
          </div>
          <div class="video-rail">
            ${list
              .map(
                (v) => `
              <button type="button" class="video-card" data-yt-key="${M.esc(v.key)}" data-yt-title="${M.esc(v.name)}">
                <div class="video-thumb-wrap">
                  <img src="https://i.ytimg.com/vi/${encodeURIComponent(v.key)}/mqdefault.jpg" alt="${M.esc(v.name)}" width="320" height="180" loading="lazy" class="video-thumb" />
                  <span class="video-play-icon">▶</span>
                  <span class="card-type">${M.esc(v.type || 'Clip')}</span>
                </div>
                <div class="video-card-title">${M.esc(v.name)}</div>
              </button>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderGallerySection(images) {
    const backdrops = (images?.backdrops || []).slice(0, 12);
    const posters = (images?.posters || []).slice(0, 12);
    const logos = (images?.logos || []).slice(0, 8);
    if (!backdrops.length && !posters.length && !logos.length) return '';

    return `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Images &amp; HD Wallpapers</h2>
            <div class="tabs" role="group" aria-label="Gallery category">
              ${backdrops.length ? `<button type="button" class="tab-btn active" data-gal-tab="backdrops">Backdrops (${backdrops.length})</button>` : ''}
              ${posters.length ? `<button type="button" class="tab-btn ${!backdrops.length ? 'active' : ''}" data-gal-tab="posters">Posters (${posters.length})</button>` : ''}
              ${logos.length ? `<button type="button" class="tab-btn" data-gal-tab="logos">Logos (${logos.length})</button>` : ''}
            </div>
          </div>

          <div class="gallery-grid" id="gal-backdrops" ${!backdrops.length ? 'hidden' : ''}>
            ${backdrops
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                <img src="https://image.tmdb.org/t/p/w780${M.esc(img.file_path)}" alt="Backdrop wallpaper" width="780" height="439" loading="lazy" class="gallery-img" />
                <span class="gallery-dl">HD ${img.width || ''}×${img.height || ''} ↗</span>
              </a>`
              )
              .join('')}
          </div>

          <div class="gallery-grid gallery-posters" id="gal-posters" ${backdrops.length ? 'hidden' : ''}>
            ${posters
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                <img src="https://image.tmdb.org/t/p/w342${M.esc(img.file_path)}" alt="Alternative poster" width="342" height="513" loading="lazy" class="gallery-img" />
                <span class="gallery-dl">Original ↗</span>
              </a>`
              )
              .join('')}
          </div>

          <div class="gallery-grid gallery-logos" id="gal-logos" hidden>
            ${logos
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item gallery-logo-box">
                <img src="https://image.tmdb.org/t/p/w500${M.esc(img.file_path)}" alt="Official title logo" loading="lazy" class="gallery-logo-img" />
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderReviewsSection(reviewsObj, title) {
    const list = (reviewsObj?.results || []).slice(0, 4);
    if (!list.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Community Reviews (${reviewsObj.total_results || list.length})</h2>
          </div>
          <div class="review-list">
            ${list
              .map((r, idx) => {
                const rating = r.author_details?.rating;
                const full = r.content || '';
                const isLong = full.length > 420;
                const excerpt = isLong ? `${full.slice(0, 420)}...` : full;
                return `
                <article class="review-card">
                  <div class="review-head">
                    <div>
                      <strong>${M.esc(r.author || 'TMDB User')}</strong>
                      <span class="card-sub"> · ${M.esc((r.created_at || '').slice(0, 10))}</span>
                    </div>
                    <div class="review-head-right">
                      ${rating ? `<span class="rating-inline">★ ${rating}/10</span>` : ''}
                      <button type="button" class="translate-btn" data-rev-translate="${idx}" data-rev-title="${M.esc(title)}">🌐 ID</button>
                    </div>
                  </div>
                  <p class="review-text" id="rev-body-${idx}" data-full="${M.esc(full)}" data-short="${M.esc(excerpt)}">${M.esc(excerpt)}</p>
                  ${isLong ? `<button type="button" class="rev-toggle-btn" data-rev-expand="${idx}">Read full review ▾</button>` : ''}
                </article>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderCuratedListsSection(listsObj) {
    const list = (listsObj?.results || []).filter((x) => (x.item_count || 0) >= 3).slice(0, 6);
    if (!list.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Featured in Community Lists</h2>
          </div>
          <div class="curated-lists-grid">
            ${list
              .map(
                (l) => `
              <a href="/list/${l.id}" class="curated-list-card">
                <strong>${M.esc(l.name)}</strong>
                <span class="card-sub">${l.item_count || 0} titles · ♥ ${l.favorite_count || 0}</span>
                ${l.description ? `<p class="rank-overview">${M.esc(l.description)}</p>` : ''}
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderCrewAccordion(crew) {
    if (!Array.isArray(crew) || !crew.length) return '';
    const byDept = new Map();
    for (const c of crew) {
      const dept = c.department || 'Other';
      if (!byDept.has(dept)) byDept.set(dept, []);
      const arr = byDept.get(dept);
      if (arr.length < 10 && !arr.some((x) => x.id === c.id && x.job === c.job)) {
        arr.push(c);
      }
    }
    const ordered = ['Directing', 'Writing', 'Camera', 'Sound', 'Editing', 'Production', 'Art']
      .filter((k) => byDept.has(k))
      .map((k) => [k, byDept.get(k)]);
    if (!ordered.length) return '';
    return `
      <details class="season-item">
        <summary class="season-summary">
          <span>Full Crew Breakdown <span class="muted">(${crew.length} credits across ${ordered.length} departments)</span></span>
          <span class="muted">Expand ▾</span>
        </summary>
        <div class="season-body">
          <div class="crew-dept-grid mt-12">
            ${ordered
              .map(
                ([dept, members]) => `
              <div class="crew-dept-box">
                <div class="stat-label mb-16">${M.esc(dept)}</div>
                ${members
                  .map(
                    (m) => `
                  <div class="crew-line">
                    <a href="/person/${m.id}" class="section-link">${M.esc(m.name)}</a>
                    <span class="muted"> · ${m.credit_id ? `<a href="/credit/${M.esc(m.credit_id)}">${M.esc(m.job)}</a>` : M.esc(m.job)}</span>
                  </div>`
                  )
                  .join('')}
              </div>`
              )
              .join('')}
          </div>
        </div>
      </details>`;
  }

  function renderDeepMetadataAccordion(d, isTv = false) {
    const blocks = [];

    // 1. Release Dates by Country (#11)
    if (!isTv && d.release_dates?.results?.length) {
      const types = { 1: 'Premiere', 2: 'Limited', 3: 'Theatrical', 4: 'Digital', 5: 'Physical', 6: 'TV' };
      const picks = ['ID', 'US', 'GB', 'JP', 'KR']
        .map((cc) => d.release_dates.results.find((r) => r.iso_3166_1 === cc))
        .filter(Boolean);
      if (picks.length) {
        blocks.push(`
          <details class="season-item">
            <summary class="season-summary">
              <span>Release Dates by Country <span class="muted">(Indonesia, US, Digital &amp; Theatrical)</span></span>
              <span class="muted">Expand ▾</span>
            </summary>
            <div class="season-body">
              <div class="meta-table mt-12">
                ${picks
                  .map((r) =>
                    (r.release_dates || [])
                      .slice(0, 3)
                      .map(
                        (rd) => `
                      <div class="meta-row">
                        <strong>${M.esc(r.iso_3166_1)}</strong>
                        <span>${M.esc((rd.release_date || '').slice(0, 10))}</span>
                        <span class="pill">${M.esc(types[rd.type] || 'Release')}</span>
                        ${rd.certification ? `<span class="cert-badge">${M.esc(rd.certification)}</span>` : ''}
                      </div>`
                      )
                      .join('')
                  )
                  .join('')}
              </div>
            </div>
          </details>`);
      }
    }

    // 2. TV Episode Groups (#20) & Screened Theatrically
    if (isTv && d.screened_theatrically?.results?.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Episodes Screened Theatrically <span class="muted">(${d.screened_theatrically.results.length} episodes)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${d.screened_theatrically.results
                .slice(0, 20)
                .map((e) => `<span class="chip">Season ${e.season_number} · Ep ${e.episode_number}</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    if (isTv && d.episode_groups?.results?.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Alternative Episode Orders <span class="muted">(${d.episode_groups.results.length} episode groups)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="meta-table mt-12">
              ${d.episode_groups.results
                .slice(0, 8)
                .map(
                  (g) => `
                <div class="meta-row">
                  <strong>${M.esc(g.name)}</strong>
                  <span class="muted">${g.group_count || 0} groups · ${g.episode_count || 0} episodes</span>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </details>`);
    }

    // 3. Alternative Titles (#17)
    const alts = (isTv ? d.alternative_titles?.results : d.alternative_titles?.titles) || [];
    if (alts.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Alternative &amp; Regional Titles <span class="muted">(${alts.length} titles)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${alts
                .slice(0, 20)
                .map((a) => `<span class="chip">${M.esc(a.iso_3166_1)}: ${M.esc(a.title)}</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    // 4. Available Translations (#21)
    const trans = d.translations?.translations || [];
    if (trans.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Available TMDB Translations <span class="muted">(${trans.length} languages)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${trans
                .slice(0, 36)
                .map((t) => `<span class="chip">${M.esc(t.english_name || t.name)} (${M.esc(t.iso_639_1)})</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    const crewBlock = renderCrewAccordion(d.credits?.crew);
    if (crewBlock) blocks.unshift(crewBlock);

    if (!blocks.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head"><h2 class="section-title">Deep Metadata, Crew &amp; Releases</h2></div>
          <div class="season-list">${blocks.join('')}</div>
        </div>
      </section>`;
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
              <a href="/movies?provider=${p.provider_id}" class="provider-chip">
                ${p.logo_path ? `<img src="https://image.tmdb.org/t/p/w92${M.esc(p.logo_path)}" alt="" width="26" height="26" loading="lazy" />` : ''}
                <span>${M.esc(p.provider_name)}</span>
              </a>`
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
      btn.textContent = active ? '✓ On Watchlist' : '+ Watchlist';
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
        const idData = await M.api(`${mediaType}/${id}`, { language: 'id-ID' }).catch(() => null);
        let translated = (idData?.overview || '').trim();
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

  function bindInteractiveMediaSections() {
    // Video clip cards -> open YouTube lightbox
    root.querySelectorAll('[data-yt-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        M.openTrailer(btn.dataset.ytKey, btn.dataset.ytTitle || 'Video Clip');
      });
    });

    // Gallery category tabs
    root.querySelectorAll('[data-gal-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.galTab;
        root.querySelectorAll('[data-gal-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        ['backdrops', 'posters', 'logos'].forEach((k) => {
          const el = document.getElementById(`gal-${k}`);
          if (el) el.hidden = k !== t;
        });
      });
    });

    // Community Review Expand & Translate buttons
    root.querySelectorAll('[data-rev-expand]').forEach((btn) => {
      const idx = btn.dataset.revExpand;
      const p = document.getElementById(`rev-body-${idx}`);
      if (!p) return;
      let expanded = false;
      btn.addEventListener('click', () => {
        expanded = !expanded;
        p.textContent = expanded ? p.dataset.full : p.dataset.short;
        btn.textContent = expanded ? 'Show less ▴' : 'Read full review ▾';
      });
    });

    root.querySelectorAll('[data-rev-translate]').forEach((btn) => {
      const idx = btn.dataset.revTranslate;
      const p = document.getElementById(`rev-body-${idx}`);
      if (!p) return;
      let cached = null;
      let isId = false;
      btn.addEventListener('click', async () => {
        const orig = p.dataset.full || p.textContent || '';
        if (isId) {
          p.textContent = p.dataset.short || orig;
          isId = false;
          btn.classList.remove('is-id');
          btn.textContent = '🌐 ID';
          return;
        }
        if (cached) {
          p.textContent = cached;
          isId = true;
          btn.classList.add('is-id');
          btn.textContent = '🌐 EN';
          return;
        }
        btn.disabled = true;
        btn.textContent = '⏳';
        try {
          const res = await fetch('/api/ai-parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'translate', title: btn.dataset.revTitle || 'Review', text: orig.slice(0, 1800) }),
          });
          const data = await res.json();
          if (data.ok && data.translation) {
            cached = data.translation;
            p.textContent = cached;
            isId = true;
            btn.classList.add('is-id');
            btn.textContent = '🌐 EN';
          } else {
            btn.textContent = '🌐 ID';
          }
        } catch {
          btn.textContent = '🌐 ID';
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  function bindProviders(providersObj, mediaType = 'movie') {
    const box = document.getElementById('providers-box');
    const sel = document.getElementById('prov-region-picker');
    if (!box) return;
    const avail = Object.keys(providersObj?.results || {});
    let region = avail.includes('ID') ? 'ID' : avail.includes('US') ? 'US' : avail[0] || 'ID';
    if (sel) {
      const preferred = ['ID', 'US', 'SG', 'MY', 'JP', 'KR', 'GB', 'AU'];
      const sorted = [...new Set([...preferred.filter((c) => avail.includes(c)), ...avail.sort()])];
      sel.innerHTML = (sorted.length ? sorted : ['ID', 'US'])
        .map((c) => `<option value="${M.esc(c)}" ${c === region ? 'selected' : ''}>Region: ${M.esc(c)}</option>`)
        .join('');
      sel.addEventListener('change', () => {
        region = sel.value;
        render();
      });
    }
    const render = () => {
      box.innerHTML = renderProvidersHtml(providersObj, region).replaceAll('/movies?provider=', `/${mediaType === 'tv' ? 'tv' : 'movies'}?region=${encodeURIComponent(region)}&provider=`);
    };
    render();
  }

  function renderCastSection(cast, isAggregate = false) {
    const top = (cast || []).slice(0, 12);
    if (!top.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head"><h2 class="section-title">Top Cast</h2></div>
          <div class="cast-grid">
            ${top
              .map((p) => {
                const role = isAggregate
                  ? `${p.roles?.[0]?.character || ''}${p.total_episode_count ? ` (${p.total_episode_count} eps)` : ''}`
                  : p.character || '';
                return `
              <a href="/person/${p.id}" class="person-card">
                <div class="poster-wrap">
                  <img src="${M.esc(M.profile(p.profile_path, 'w185'))}" alt="${M.esc(p.name)}" width="185" height="278" loading="lazy" class="poster-img" />
                </div>
                <div class="card-body">
                  <div class="card-title">${M.esc(p.name)}</div>
                  <div class="card-sub">${M.esc(role)}</div>
                </div>
              </a>`;
              })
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

  async function hydrateSecondaryMedia(mediaType, id, d) {
    const extraEl = document.getElementById('detail-extra');
    const kwSlot = document.getElementById('detail-keywords-slot');
    if (!extraEl) return;
    try {
      const extraAppend =
        mediaType === 'tv'
          ? 'keywords,reviews,images,alternative_titles,translations,lists,episode_groups,screened_theatrically,recommendations,similar'
          : 'keywords,reviews,images,alternative_titles,translations,lists,recommendations,similar';
      const ex = await M.api(`${mediaType}/${id}`, {
        include_image_language: 'en,null',
        append_to_response: extraAppend,
      });
      const merged = { ...d, ...ex };
      if (kwSlot) kwSlot.innerHTML = renderKeywordsHtml(merged.keywords, mediaType === 'tv');
      const title = mediaType === 'tv' ? d.name : d.title;
      extraEl.innerHTML = `
        ${renderGallerySection(merged.images)}
        ${renderReviewsSection(merged.reviews, title)}
        ${renderCuratedListsSection(merged.lists)}
        ${renderDeepMetadataAccordion(merged, mediaType === 'tv')}
        ${renderRelated(mediaType === 'tv' ? 'Recommended Series' : 'Recommended For You', merged.recommendations?.results, mediaType)}
        ${renderRelated(mediaType === 'tv' ? 'Similar TV Shows' : 'Similar Movies', merged.similar?.results, mediaType)}
      `;
      bindInteractiveMediaSections();
    } catch {}
  }

  async function renderMovie(id, initialData) {
    const d =
      initialData ||
      (await M.api(`movie/${id}`, {
        append_to_response: 'credits,videos,watch/providers,release_dates,external_ids',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = movieCert(d.release_dates);
    const directors = (d.credits?.crew || []).filter((c) => c.job === 'Director');
    const providers = d['watch/providers'];

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w780'))}" alt="" width="780" height="439" fetchpriority="high" class="hero-bg" />
        <div class="container detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w342'))}" alt="${M.esc(d.title)}" width="342" height="513" fetchpriority="high" class="detail-poster" />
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
              ${d.overview ? `<button type="button" class="translate-btn" id="translate-synopsis-btn">Translate to ID</button>` : ''}
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              <button type="button" class="btn btn-secondary" id="toggle-wrapped-btn">+ Add to Wrapped</button>
              <button type="button" class="btn btn-secondary" id="toggle-watchlist-btn">+ Watchlist</button>
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            ${renderExternalLinks(d.external_ids, false)}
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
            <div id="detail-keywords-slot"></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Where to Watch</h2>
            <select id="prov-region-picker" class="select region-select-sm" aria-label="Streaming country"></select>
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
      ${renderVideosSection(d.videos)}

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

      <div id="detail-extra"></div>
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
    bindInteractiveMediaSections();
    bindProviders(providers, 'movie');
    hydrateSecondaryMedia('movie', id, d);
  }

  async function renderTV(id, initialData) {
    const d =
      initialData ||
      (await M.api(`tv/${id}`, {
        append_to_response: 'credits,aggregate_credits,videos,watch/providers,content_ratings,external_ids',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = tvCert(d.content_ratings);
    const providers = d['watch/providers'];
    const seasons = (d.seasons || []).filter((s) => s.season_number >= 0);

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w780'))}" alt="" width="780" height="439" fetchpriority="high" class="hero-bg" />
        <div class="container detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w342'))}" alt="${M.esc(d.name)}" width="342" height="513" fetchpriority="high" class="detail-poster" />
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
              ${d.overview ? `<button type="button" class="translate-btn" id="translate-synopsis-btn">Translate to ID</button>` : ''}
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              <button type="button" class="btn btn-secondary" id="toggle-wrapped-btn">+ Add to Wrapped</button>
              <button type="button" class="btn btn-secondary" id="toggle-watchlist-btn">+ Watchlist</button>
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            ${renderExternalLinks(d.external_ids, false)}
            <div class="stat-grid">
              <div class="stat-box"><div class="stat-label">Status</div><div class="stat-val">${M.esc(d.status || '—')}</div></div>
              <div class="stat-box"><div class="stat-label">Type</div><div class="stat-val">${M.esc(d.type || 'Series')}</div></div>
              <div class="stat-box"><div class="stat-label">Networks</div><div class="stat-val">${
                (d.networks || []).length
                  ? d.networks.map((n) => `<a href="/network/${n.id}" class="section-link">${M.esc(n.name)}</a>`).join(', ')
                  : '—'
              }</div></div>
              ${
                (d.created_by || []).length
                  ? `<div class="stat-box"><div class="stat-label">Created By</div><div class="stat-val">${d.created_by
                      .map((c) => `<a href="/person/${c.id}" class="section-link">${M.esc(c.name)}</a>`)
                      .join(', ')}</div></div>`
                  : ''
              }
            </div>
            <div id="detail-keywords-slot"></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Where to Watch</h2>
            <select id="prov-region-picker" class="select region-select-sm" aria-label="Streaming country"></select>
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

      ${renderCastSection(d.aggregate_credits?.cast?.length ? d.aggregate_credits.cast : d.credits?.cast, Boolean(d.aggregate_credits?.cast?.length))}
      ${renderVideosSection(d.videos)}
      <div id="detail-extra"></div>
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
    bindInteractiveMediaSections();
    bindProviders(providers, 'tv');
    hydrateSecondaryMedia('tv', id, d);

    root.querySelectorAll('details[data-season-num]').forEach((details) => {
      details.addEventListener('toggle', async () => {
        if (!details.open || details.dataset.loaded === '1') return;
        const num = details.dataset.seasonNum;
        const body = details.querySelector('.season-body');
        try {
          const sd = await M.api(`tv/${id}/season/${num}`, { append_to_response: 'videos,images' });
          details.dataset.loaded = '1';
          const eps = sd.episodes || [];
          const sVids = (sd.videos?.results || []).filter((v) => v.site === 'YouTube').slice(0, 3);
          const sHeader = sVids.length
            ? `<div class="btn-row mt-12 mb-16">${sVids
                .map((v) => `<button type="button" class="btn btn-secondary btn-sm" data-yt-key="${M.esc(v.key)}" data-yt-title="${M.esc(v.name)}">▶ ${M.esc(v.type || 'Season Trailer')}: ${M.esc(v.name.slice(0, 36))}</button>`)
                .join('')}</div>`
            : '';
          if (!eps.length) {
            body.innerHTML = `${sHeader}<p class="muted mt-12">No episodes listed for this season.</p>`;
            return;
          }
          body.innerHTML =
            sHeader +
            eps
              .map(
                (ep) => `
              <div class="episode-row">
                <img src="${M.esc(ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : '/placeholder-backdrop.svg')}" alt="" width="300" height="169" loading="lazy" class="episode-still" />
                <div>
                  <div class="fw-700">E${ep.episode_number} · ${M.esc(ep.name)}</div>
                  <div class="card-sub">${M.esc(ep.air_date || 'TBA')}${ep.runtime ? ` · ${ep.runtime}m` : ''}${ep.vote_average ? ` · ★ ${ep.vote_average.toFixed(1)}` : ''}</div>
                  <p class="muted mt-12">${M.esc(ep.overview || 'No episode description.')}</p>
                  <details class="ep-extra" data-ep-season="${num}" data-ep-num="${ep.episode_number}">
                    <summary class="ep-extra-sum">Guest Stars, Stills &amp; Clips ▾</summary>
                    <div class="ep-extra-body muted">Loading episode details...</div>
                  </details>
                </div>
              </div>`
              )
              .join('');

          body.querySelectorAll('[data-yt-key]').forEach((b) => {
            b.addEventListener('click', () => M.openTrailer(b.dataset.ytKey, b.dataset.ytTitle));
          });

          body.querySelectorAll('details[data-ep-num]').forEach((epDet) => {
            epDet.addEventListener('toggle', async () => {
              if (!epDet.open || epDet.dataset.loaded === '1') return;
              const sNum = epDet.dataset.epSeason;
              const eNum = epDet.dataset.epNum;
              const target = epDet.querySelector('.ep-extra-body');
              try {
                const ed = await M.api(`tv/${id}/season/${sNum}/episode/${eNum}`, { append_to_response: 'credits,videos,images' });
                epDet.dataset.loaded = '1';
                const guests = (ed.guest_stars || ed.credits?.guest_stars || []).slice(0, 8);
                const dirs = (ed.crew || ed.credits?.crew || []).filter((c) => c.job === 'Director');
                const clip = (ed.videos?.results || []).find((v) => v.site === 'YouTube');
                const stills = (ed.images?.stills || []).slice(0, 4);
                target.innerHTML = `
                  ${dirs.length ? `<div class="mt-12"><strong>Directed by:</strong> ${dirs.map((x) => `<a href="/person/${x.id}" class="section-link">${M.esc(x.name)}</a>`).join(', ')}</div>` : ''}
                  ${guests.length ? `<div class="mt-12"><strong>Guest Stars:</strong> ${guests.map((g) => `<a href="/person/${g.id}" class="section-link">${M.esc(g.name)}</a>`).join(', ')}</div>` : '<div class="mt-12 muted">No guest stars listed.</div>'}
                  ${clip ? `<div class="mt-12"><button type="button" class="btn btn-secondary btn-sm" data-yt-key="${M.esc(clip.key)}" data-yt-title="${M.esc(clip.name)}">▶ Play Episode Clip</button></div>` : ''}
                  ${stills.length ? `<div class="gallery-grid mt-12">${stills.map((st) => `<a href="https://image.tmdb.org/t/p/original${M.esc(st.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item"><img src="https://image.tmdb.org/t/p/w300${M.esc(st.file_path)}" alt="Episode still" loading="lazy" class="gallery-img" /></a>`).join('')}</div>` : ''}`;
                target.querySelectorAll('[data-yt-key]').forEach((b) => {
                  b.addEventListener('click', () => M.openTrailer(b.dataset.ytKey, b.dataset.ytTitle));
                });
              } catch {
                target.textContent = 'Could not load episode credits.';
              }
            });
          });
        } catch {
          body.innerHTML = '<p class="muted mt-12">Could not load season episodes.</p>';
        }
      });
    });
  }

  async function renderPerson(id, initialData) {
    const d =
      initialData ||
      (await M.api(`person/${id}`, { append_to_response: 'combined_credits,images,tagged_images,external_ids' }));

    const dedup = (arr) => {
      const seen = new Set();
      return (arr || [])
        .filter((x) => x.media_type === 'movie' || x.media_type === 'tv')
        .filter((x) => {
          const key = `${x.media_type}-${x.id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    };
    const castList = dedup(d.combined_credits?.cast);
    const crewList = dedup(d.combined_credits?.crew);
    const portraits = (d.images?.profiles || []).slice(0, 10);
    const tagged = (d.tagged_images?.results || []).slice(0, 8);
    const bioTrans = d.translations?.translations || [];

    let activeTab = castList.length ? 'cast' : 'crew';
    let activeSort = 'newest';

    function sortCredits(arr, mode) {
      const copy = arr.slice();
      if (mode === 'popular') return copy.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      if (mode === 'rating') return copy.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      // Default: Newest release date first (items without a date go last)
      return copy.sort((a, b) => {
        const da = a.release_date || a.first_air_date || '';
        const db = b.release_date || b.first_air_date || '';
        if (!da && !db) return (b.popularity || 0) - (a.popularity || 0);
        if (!da) return 1;
        if (!db) return -1;
        return db.localeCompare(da);
      });
    }

    root.innerHTML = `
      <div class="detail-reveal">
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
            ${renderExternalLinks(d.external_ids, true)}
            <p class="overview mt-16">${M.esc(d.biography || 'No biography available on TMDB.')}</p>
          </div>
        </div>
      </section>

      ${
        portraits.length || tagged.length
          ? `<section class="section">
              <div class="container">
                <div class="section-head"><h2 class="section-title">Photos &amp; Scene Stills</h2></div>
                <div class="gallery-grid gallery-posters">
                  ${portraits
                    .map(
                      (img) => `
                    <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                      <img src="https://image.tmdb.org/t/p/w342${M.esc(img.file_path)}" alt="${M.esc(d.name)} portrait" width="342" height="513" loading="lazy" class="gallery-img" />
                    </a>`
                    )
                    .join('')}
                  ${tagged
                    .map(
                      (img) => `
                    <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                      <img src="https://image.tmdb.org/t/p/w500${M.esc(img.file_path)}" alt="${M.esc(img.media?.title || img.media?.name || d.name)}" loading="lazy" class="gallery-img" />
                    </a>`
                    )
                    .join('')}
                </div>
              </div>
            </section>`
          : ''
      }

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Filmography</h2>
            <div class="person-controls">
              <div class="tabs" role="group" aria-label="Credit department">
                <button type="button" class="tab-btn ${activeTab === 'cast' ? 'active' : ''}" data-p-tab="cast">Acting (${castList.length})</button>
                <button type="button" class="tab-btn ${activeTab === 'crew' ? 'active' : ''}" data-p-tab="crew">Crew (${crewList.length})</button>
              </div>
              <select id="person-sort" class="select region-select-sm" aria-label="Sort filmography">
                <option value="newest" selected>Newest First</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
          <div class="media-grid" id="person-credits-grid"></div>
        </div>
      </section>

      ${
        bioTrans.length
          ? `<section class="section">
              <div class="container">
                <details class="season-item">
                  <summary class="season-summary">
                    <span>Available Biography Translations <span class="muted">(${bioTrans.length} languages)</span></span>
                    <span class="muted">Expand ▾</span>
                  </summary>
                  <div class="season-body">
                    <div class="chip-list mt-12">
                      ${bioTrans
                        .slice(0, 40)
                        .map((t) => `<span class="chip">${M.esc(t.english_name || t.name)} (${M.esc(t.iso_639_1)})</span>`)
                        .join('')}
                    </div>
                  </div>
                </details>
              </div>
            </section>`
          : ''
      }
      </div>
    `;

    const grid = document.getElementById('person-credits-grid');
    const sortSel = document.getElementById('person-sort');
    const renderCredits = () => {
      const list = sortCredits(activeTab === 'crew' ? crewList : castList, activeSort);
      grid.innerHTML = list.length
        ? list.slice(0, 40).map((x) => M.cardHtml(x, x.media_type, true)).join('')
        : '<div class="status-box">No credits in this category.</div>';
    };
    renderCredits();

    root.querySelectorAll('[data-p-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.pTab;
        root.querySelectorAll('[data-p-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCredits();
      });
    });
    sortSel?.addEventListener('change', () => {
      activeSort = sortSel.value;
      renderCredits();
    });
  }

  async function renderCollection(id, initialData) {
    const d = initialData || (await M.api(`collection/${id}`, { include_image_language: 'en,null', append_to_response: 'images' }));
    const parts = (d.parts || []).slice().sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
    root.innerHTML = `
      <div class="detail-reveal">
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
      ${renderGallerySection(d.images)}
      </div>
    `;
    bindInteractiveMediaSections();
  }

  async function renderCompany(id, initialData) {
    const [d, moviesRes] = await Promise.all([
      initialData ? Promise.resolve(initialData) : M.api(`company/${id}`, { append_to_response: 'images,alternative_names' }),
      M.api('discover/movie', { with_companies: id, sort_by: 'popularity.desc', page: 1 }),
    ]);
    const altNames = (d.alternative_names?.results || []).map((a) => a.name).filter(Boolean);
    const logos = (d.images?.logos || []).slice(0, 6);

    root.innerHTML = `
      <div class="detail-reveal">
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
              ${altNames.length ? `<div class="card-sub">Also known as: ${M.esc(altNames.slice(0, 6).join(', '))}</div>` : ''}
            </div>
            ${d.logo_path ? `<img src="https://image.tmdb.org/t/p/w300${M.esc(d.logo_path)}" alt="${M.esc(d.name)}" class="company-logo" />` : ''}
          </div>
          ${
            logos.length > 1
              ? `<div class="gallery-grid gallery-logos mb-16">${logos
                  .map(
                    (l) =>
                      `<a href="https://image.tmdb.org/t/p/original${M.esc(l.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item gallery-logo-box"><img src="https://image.tmdb.org/t/p/w300${M.esc(l.file_path)}" alt="${M.esc(d.name)} logo" loading="lazy" class="gallery-logo-img" /></a>`
                  )
                  .join('')}</div>`
              : ''
          }
          <div class="section-head"><h2 class="section-title">Popular Movies by ${M.esc(d.name)}</h2></div>
          <div class="media-grid">
            ${(moviesRes.results || []).map((x) => M.cardHtml(x, 'movie', false)).join('')}
          </div>
        </div>
      </section>
      </div>
    `;
  }

  async function renderCredit(id, initialData) {
    const d = initialData || (await M.api(`credit/${id}`));
    const person = d.person || {};
    const media = d.media || {};
    const mtype = d.media_type === 'tv' ? 'tv' : 'movie';
    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <div class="container detail-grid">
          <img src="${M.esc(M.profile(person.profile_path, 'w500'))}" alt="${M.esc(person.name || 'Credit')}" width="500" height="750" class="detail-poster" />
          <div>
            <span class="pill">${M.esc(d.credit_type || 'Credit')} · ${M.esc(d.department || 'Film')}</span>
            <h1 class="detail-title mt-12">${M.esc(person.name || 'Talent')}</h1>
            <p class="tagline">${M.esc(d.job || media.character || 'Contributor')} in ${M.esc(media.title || media.name || 'Title')}</p>
            <div class="btn-row mt-16">
              ${person.id ? `<a href="/person/${person.id}" class="btn btn-primary">View Person Profile →</a>` : ''}
              ${media.id ? `<a href="/${mtype}/${media.id}" class="btn btn-secondary">Open ${mtype === 'tv' ? 'TV Series' : 'Movie'} →</a>` : ''}
            </div>
          </div>
        </div>
      </section>
      </div>
    `;
  }

  async function renderList(id, initialData) {
    const d = initialData || (await M.api(`list/${id}`));
    const items = d.items || [];
    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">Community Curated List · ${items.length} Titles</span>
              <h1 class="detail-title mt-12">${M.esc(d.name || `List #${id}`)}</h1>
              <div class="facts">
                ${d.created_by ? `<span>Curated by ${M.esc(d.created_by)}</span>` : ''}
                <span>♥ ${Number(d.favorite_count || 0).toLocaleString()} favorites</span>
              </div>
              ${d.description ? `<p class="overview">${M.esc(d.description)}</p>` : ''}
            </div>
          </div>
          <div class="media-grid">
            ${items.length ? items.map((x) => M.cardHtml(x, x.media_type || 'movie', true)).join('') : '<div class="status-box">No items in this list.</div>'}
          </div>
        </div>
      </section>
      </div>
    `;
  }

  function syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, rawTotal, count) {
    const total = count === 0 ? page : Math.min(Math.max(rawTotal || 1, 1), 500);
    const hasMore = count > 0 && page < total && count >= 18;
    if (pager) pager.hidden = (count === 0 && page === 1) || (page === 1 && !hasMore);
    if (pageInfo) pageInfo.textContent = count === 0 ? `Page ${page}` : `Page ${page} of ${total}`;
    if (prevBtn) prevBtn.disabled = page <= 1;
    if (nextBtn) nextBtn.disabled = !hasMore;
    return total;
  }

  async function renderNetwork(id, initialData) {
    const d = initialData || (await M.api(`network/${id}`, { append_to_response: 'images,alternative_names' }));
    const altNames = (d.alternative_names?.results || []).map((a) => a.name).filter(Boolean);
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">TV Network</span>
              <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
              <div class="facts">
                ${d.headquarters ? `<span>HQ: ${M.esc(d.headquarters)}</span>` : ''}
                ${d.origin_country ? `<span>Country: ${M.esc(d.origin_country)}</span>` : ''}
              </div>
              ${altNames.length ? `<div class="card-sub">Also known as: ${M.esc(altNames.slice(0, 6).join(', '))}</div>` : ''}
            </div>
            ${d.logo_path ? `<img src="https://image.tmdb.org/t/p/w300${M.esc(d.logo_path)}" alt="${M.esc(d.name)}" class="company-logo" />` : ''}
          </div>

          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="net-grid">${M.skeletonCards(10)}</div>
              <div class="pagination" id="net-pager">
                <button type="button" class="btn btn-secondary" id="net-prev" disabled>← Previous</button>
                <span class="page-info" id="net-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="net-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Network Filters</strong></div>
                <div class="field">
                  <label for="net-sort">Sort By</label>
                  <select id="net-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated (500+ votes)</option>
                    <option value="first_air_date.desc">Newest Air Date</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
      </div>
    `;

    const grid = document.getElementById('net-grid');
    const pager = document.getElementById('net-pager');
    const sortEl = document.getElementById('net-sort');
    const prevBtn = document.getElementById('net-prev');
    const nextBtn = document.getElementById('net-next');
    const pageInfo = document.getElementById('net-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_networks: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = 500;
      const res = await M.api('discover/tv', params);
      const items = res.results || [];
      grid.innerHTML = items.length ? items.map((x) => M.cardHtml(x, 'tv', false)).join('') : '<div class="status-box">No shows found.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, res.total_pages, items.length);
    }

    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    await load();
  }

  async function renderKeyword(id, initialData) {
    const d = initialData || (await M.api(`keyword/${id}`));
    let type = 'movie';
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="pill">Topic Keyword</span>
              <h1 class="section-title mt-12">#${M.esc(d.name || `Topic #${id}`)}</h1>
            </div>
            <div class="tabs" role="group" aria-label="Keyword media type">
              <button type="button" class="tab-btn active" data-kw-type="movie">Movies</button>
              <button type="button" class="tab-btn" data-kw-type="tv">TV Shows</button>
            </div>
          </div>

          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="kw-grid">${M.skeletonCards(10)}</div>
              <div class="pagination" id="kw-pager">
                <button type="button" class="btn btn-secondary" id="kw-prev" disabled>← Previous</button>
                <span class="page-info" id="kw-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="kw-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Topic Filters</strong></div>
                <div class="field">
                  <label for="kw-sort">Sort By</label>
                  <select id="kw-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
      </div>
    `;

    const grid = document.getElementById('kw-grid');
    const pager = document.getElementById('kw-pager');
    const sortEl = document.getElementById('kw-sort');
    const prevBtn = document.getElementById('kw-prev');
    const nextBtn = document.getElementById('kw-next');
    const pageInfo = document.getElementById('kw-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_keywords: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = type === 'tv' ? 200 : 500;
      const res = await M.api(`discover/${type}`, params);
      const items = res.results || [];
      grid.innerHTML = items.length ? items.map((x) => M.cardHtml(x, type, false)).join('') : '<div class="status-box">No titles tagged with this keyword.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, res.total_pages, items.length);
    }

    root.querySelectorAll('[data-kw-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.kwType;
        page = 1;
        root.querySelectorAll('[data-kw-type]').forEach((b) => b.classList.toggle('active', b === btn));
        load();
      });
    });
    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    await load();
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
              <div class="pagination" id="g-pager">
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
    const pager = document.getElementById('g-pager');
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
      grid.innerHTML = items.length
        ? items.map((x) => M.cardHtml(x, type, false)).join('')
        : '<div class="status-box">No titles found for this genre.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, data.total_pages, items.length);
    }

    root.querySelectorAll('[data-g-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.gType;
        page = 1;
        root.querySelectorAll('[data-g-type]').forEach((b) => b.classList.toggle('active', b === btn));
        load();
      });
    });
    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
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
      else if (kind === 'network') await renderNetwork(id, initial?.data);
      else if (kind === 'keyword') await renderKeyword(id, initial?.data);
      else if (kind === 'list') await renderList(id, initial?.data);
      else if (kind === 'credit') await renderCredit(id, initial?.data);
      else if (kind === 'genre') await renderGenre(id, initial?.data);
    } catch {
      root.innerHTML = '<section class="section"><div class="container"><div class="status-box">Failed to load details from TMDB. Please try again.</div></div></section>';
    }
  })();
})();
