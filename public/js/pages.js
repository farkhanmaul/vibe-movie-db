(() => {
  const M = window.MDB;
  if (!M) return;

  function syncPager(pagerEl, prevBtn, nextBtn, pageInfo, page, rawTotalPages, itemCount, clientFiltered = false) {
    const safeTotal = itemCount === 0 ? page : Math.min(Math.max(rawTotalPages || 1, 1), 500);
    const hasMore = itemCount > 0 && page < safeTotal && (clientFiltered || itemCount >= 18);
    if (pagerEl) {
      pagerEl.hidden = (itemCount === 0 && page === 1) || (page === 1 && !hasMore);
    }
    if (pageInfo) pageInfo.textContent = itemCount === 0 ? `Page ${page}` : `Page ${page} of ${safeTotal}`;
    if (prevBtn) prevBtn.disabled = page <= 1;
    if (nextBtn) nextBtn.disabled = !hasMore;
    return safeTotal;
  }

  // 1. HOME: Trending Today / This Week toggle + Horizontal Poster Rail arrows
  const homeSec = document.querySelector('[data-page="home"]');
  if (homeSec) {
    const grid = document.getElementById('trending-grid');
    homeSec.querySelectorAll('[data-trending-window]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const win = btn.dataset.trendingWindow;
        homeSec.querySelectorAll('[data-trending-window]').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        if (!grid) return;
        grid.innerHTML = M.skeletonCards(12);
        try {
          const data = await M.api(`trending/all/${win}`);
          const list = (data.results || []).filter((x) => x.media_type !== 'person').slice(0, 12);
          grid.innerHTML = list.map((item) => M.cardHtml(item, 'movie', true)).join('');
        } catch {
          grid.innerHTML = '<div class="status-box"><p>Failed to load trending titles.</p><button type="button" class="btn btn-secondary btn-sm mt-12" data-retry-reload="1">Retry</button></div>';
        }
      });
    });

    document.querySelectorAll('[data-rail-prev], [data-rail-next]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.railPrev || btn.dataset.railNext;
        const rail = document.getElementById(id);
        if (!rail) return;
        const dir = btn.dataset.railPrev ? -1 : 1;
        rail.scrollBy({ left: dir * Math.max(320, Math.round(rail.clientWidth * 0.78)), behavior: 'smooth' });
      });
    });
  }

  // 2. DISCOVER: /movies & /tv (Right-hand sticky sidebar + tactile decade/slider filters)
  const discoverSec = document.querySelector('[data-page="discover"]');
  if (discoverSec) {
    const mediaType = discoverSec.dataset.mediaType || 'movie';
    const grid = document.getElementById('discover-grid');
    const formEl = document.getElementById('discover-form');
    const searchEl = document.getElementById('filter-search');
    const langEl = document.getElementById('filter-lang');
    const runtimeEl = document.getElementById('filter-runtime');
    const providerEl = document.getElementById('filter-provider');
    const monetizeEl = document.getElementById('filter-monetize');
    const certEl = document.getElementById('filter-cert');
    const genreEl = document.getElementById('filter-genre');
    const exclGenreEl = document.getElementById('filter-exclude-genre');
    const yearFromEl = document.getElementById('filter-year-from');
    const yearToEl = document.getElementById('filter-year-to');
    const ratingEl = document.getElementById('filter-rating');
    const ratingValEl = document.getElementById('filter-rating-val');
    const sortEl = document.getElementById('filter-sort');
    const resetBtn = document.getElementById('filter-reset');
    const countEl = document.getElementById('discover-count');
    const chipsEl = document.getElementById('discover-chips');
    const pagerEl = document.getElementById('discover-pagination');
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    const urlParams = new URLSearchParams(window.location.search);
    let activeCat = urlParams.get('tab') || 'popular';
    const urlProvider = urlParams.get('provider') || '';
    const urlRegion = urlParams.get('region') || 'ID';
    if (urlProvider && providerEl) {
      if (![...providerEl.options].some((o) => o.value === urlProvider)) {
        const opt = document.createElement('option');
        opt.value = urlProvider;
        opt.textContent = `Provider #${urlProvider}`;
        providerEl.appendChild(opt);
      }
      providerEl.value = urlProvider;
    }

    let page = 1;
    let totalPages = 500;

    const getMinRating = () => Number(ratingEl?.value || 0);
    const syncRatingUi = () => {
      const v = getMinRating();
      if (ratingValEl) ratingValEl.textContent = v > 0 ? `★ ${v.toFixed(1)}+` : 'Any';
      discoverSec.querySelectorAll('[data-rate]').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.rate) === v);
      });
    };

    const syncDecadeUi = () => {
      const f = yearFromEl?.value.trim() || '';
      const t = yearToEl?.value.trim() || '';
      const combo = f && t ? `${f}-${t}` : '';
      discoverSec.querySelectorAll('[data-decade]').forEach((b) => {
        b.classList.toggle('active', b.dataset.decade === combo);
      });
    };

    const hasFilters = () =>
      Boolean(
        langEl?.value ||
          runtimeEl?.value ||
          providerEl?.value ||
          monetizeEl?.value ||
          certEl?.value ||
          genreEl?.value ||
          exclGenreEl?.value ||
          yearFromEl?.value.trim() ||
          yearToEl?.value.trim() ||
          getMinRating() > 0 ||
          (sortEl?.value && sortEl.value !== 'popularity.desc')
      );

    function renderDiscoverChips() {
      if (!chipsEl) return;
      const chips = [];
      if (searchEl?.value.trim()) chips.push(['search', `Search: "${searchEl.value.trim()}"`]);
      if (langEl?.value) chips.push(['lang', `Lang: ${langEl.options[langEl.selectedIndex]?.text || ''}`]);
      if (runtimeEl?.value) chips.push(['runtime', `Duration: ${runtimeEl.options[runtimeEl.selectedIndex]?.text || ''}`]);
      if (providerEl?.value) chips.push(['provider', `Streaming (${urlRegion}): ${providerEl.options[providerEl.selectedIndex]?.text || ''}`]);
      if (monetizeEl?.value) chips.push(['monetize', `Access: ${monetizeEl.options[monetizeEl.selectedIndex]?.text || ''}`]);
      if (certEl?.value) chips.push(['cert', `Age: ${certEl.options[certEl.selectedIndex]?.text || ''}`]);
      if (genreEl?.value) chips.push(['genre', `Genre: ${genreEl.options[genreEl.selectedIndex]?.text || ''}`]);
      if (exclGenreEl?.value) chips.push(['excl', `Exclude: ${exclGenreEl.options[exclGenreEl.selectedIndex]?.text.replace(/^Without /, '') || ''}`]);
      if (yearFromEl?.value.trim() || yearToEl?.value.trim()) {
        chips.push(['years', `Years: ${yearFromEl?.value.trim() || '...'}–${yearToEl?.value.trim() || '...'}`]);
      }
      if (getMinRating() > 0) chips.push(['rating', `Rating: ★ ${getMinRating().toFixed(1)}+`]);
      if (sortEl?.value && sortEl.value !== 'popularity.desc') {
        chips.push(['sort', `Sort: ${sortEl.options[sortEl.selectedIndex]?.text || ''}`]);
      }
      chipsEl.innerHTML = chips
        .map(([k, lbl]) => `<button type="button" class="active-chip" data-clear-filter="${k}">${M.esc(lbl)} ×</button>`)
        .join('');
      chipsEl.querySelectorAll('[data-clear-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.clearFilter;
          if (k === 'search' && searchEl) searchEl.value = '';
          if (k === 'lang' && langEl) langEl.value = '';
          if (k === 'runtime' && runtimeEl) runtimeEl.value = '';
          if (k === 'provider' && providerEl) providerEl.value = '';
          if (k === 'monetize' && monetizeEl) monetizeEl.value = '';
          if (k === 'cert' && certEl) certEl.value = '';
          if (k === 'genre' && genreEl) genreEl.value = '';
          if (k === 'excl' && exclGenreEl) exclGenreEl.value = '';
          if (k === 'years') {
            if (yearFromEl) yearFromEl.value = '';
            if (yearToEl) yearToEl.value = '';
            syncDecadeUi();
          }
          if (k === 'rating' && ratingEl) {
            ratingEl.value = '0';
            syncRatingUi();
          }
          if (k === 'sort' && sortEl) sortEl.value = 'popularity.desc';
          page = 1;
          loadDiscover();
        });
      });
    }

    async function loadDiscover() {
      if (!grid) return;
      renderDiscoverChips();
      grid.innerHTML = M.skeletonCards(12);
      try {
        let data;
        const q = searchEl?.value.trim() || '';
        const yFrom = yearFromEl?.value.trim() || '';
        const yTo = yearToEl?.value.trim() || '';
        const minR = getMinRating();
        let clientFiltered = false;

        if (q.length >= 2) {
          const params = { query: q, page };
          if (yFrom && (!yTo || yFrom === yTo)) {
            params[mediaType === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yFrom;
          }
          data = await M.api(`search/${mediaType}`, params);
        } else if (hasFilters()) {
          const minVotes = mediaType === 'tv' ? 500 : 1000;
          const params = {
            page,
            sort_by: sortEl?.value || 'popularity.desc',
            with_genres: genreEl?.value || '',
            without_genres: exclGenreEl?.value || '',
            with_original_language: langEl?.value || '',
            'vote_average.gte': minR > 0 ? minR : '',
            'vote_count.gte': sortEl?.value === 'vote_average.desc' || minR >= 7 ? minVotes : '',
          };
          if (runtimeEl?.value === 'short') params['with_runtime.lte'] = 90;
          if (runtimeEl?.value === 'medium') {
            params['with_runtime.gte'] = 90;
            params['with_runtime.lte'] = 130;
          }
          if (runtimeEl?.value === 'long') params['with_runtime.gte'] = 150;
          if (providerEl?.value) {
            params.with_watch_providers = providerEl.value;
            params.watch_region = urlRegion;
          }
          if (monetizeEl?.value) {
            params.with_watch_monetization_types = monetizeEl.value;
            params.watch_region = urlRegion;
          }
          if (certEl?.value && mediaType === 'movie') {
            const [cc, cert] = certEl.value.includes(':') ? certEl.value.split(':') : ['US', certEl.value];
            params.certification_country = cc;
            params['certification.lte'] = cert;
          }
          const dateField = mediaType === 'tv' ? 'first_air_date' : 'primary_release_date';
          if (yFrom && /^\d{4}$/.test(yFrom)) params[`${dateField}.gte`] = `${yFrom}-01-01`;
          if (yTo && /^\d{4}$/.test(yTo)) params[`${dateField}.lte`] = `${yTo}-12-31`;
          data = await M.api(`discover/${mediaType}`, params);
        } else if (activeCat === 'top_rated') {
          data = await M.api(`discover/${mediaType}`, {
            page,
            sort_by: 'vote_average.desc',
            'vote_count.gte': mediaType === 'tv' ? 2000 : 5000,
          });
        } else {
          data = await M.api(`${mediaType}/${activeCat}`, { page });
        }

        let items = data.results || [];
        if (q.length >= 2) {
          if (minR > 0) {
            items = items.filter((x) => Number(x.vote_average || 0) >= minR);
            clientFiltered = true;
          }
          if (genreEl?.value) {
            const gid = Number(genreEl.value);
            items = items.filter((x) => Array.isArray(x.genre_ids) && x.genre_ids.includes(gid));
            clientFiltered = true;
          }
          if (exclGenreEl?.value) {
            const eid = Number(exclGenreEl.value);
            items = items.filter((x) => !Array.isArray(x.genre_ids) || !x.genre_ids.includes(eid));
            clientFiltered = true;
          }
          if (yFrom || yTo) {
            items = items.filter((x) => {
              const yr = parseInt((x.release_date || x.first_air_date || '0').slice(0, 4), 10);
              if (yFrom && yr < Number(yFrom)) return false;
              if (yTo && yr > Number(yTo)) return false;
              return true;
            });
            clientFiltered = true;
          }
        }

        const totalRes = items.length === 0 ? 0 : Number(data.total_results || items.length);
        if (countEl) {
          countEl.textContent =
            items.length === 0
              ? `No ${mediaType === 'tv' ? 'TV shows' : 'movies'} matched`
              : `Showing ${items.length} of ${totalRes.toLocaleString()} ${mediaType === 'tv' ? 'TV shows' : 'movies'}`;
        }
        grid.innerHTML = items.length
          ? items.map((x) => M.cardHtml(x, mediaType, false)).join('')
          : '<div class="status-box">No titles match your search or filters. Try widening the year range or resetting filters.</div>';
        totalPages = syncPager(pagerEl, prevBtn, nextBtn, pageInfo, page, data.total_pages, items.length, clientFiltered);
      } catch {
        grid.innerHTML = '<div class="status-box">Could not load results. Please retry.</div>';
        syncPager(pagerEl, prevBtn, nextBtn, pageInfo, 1, 1, 0);
      }
    }

    function resetAllFilters() {
      if (searchEl) searchEl.value = '';
      if (langEl) langEl.value = '';
      if (runtimeEl) runtimeEl.value = '';
      if (providerEl) providerEl.value = '';
      if (monetizeEl) monetizeEl.value = '';
      if (certEl) certEl.value = '';
      if (genreEl) genreEl.value = '';
      if (exclGenreEl) exclGenreEl.value = '';
      if (yearFromEl) yearFromEl.value = '';
      if (yearToEl) yearToEl.value = '';
      if (ratingEl) ratingEl.value = '0';
      if (sortEl) sortEl.value = 'popularity.desc';
      syncRatingUi();
      syncDecadeUi();
    }

    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      page = 1;
      loadDiscover();
    });

    let searchDebounce;
    searchEl?.addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => { page = 1; loadDiscover(); }, 280);
    });

    discoverSec.querySelectorAll('[data-decade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.decade || '';
        const [f, t] = val ? val.split('-') : ['', ''];
        if (yearFromEl) yearFromEl.value = f;
        if (yearToEl) yearToEl.value = t;
        syncDecadeUi();
        page = 1;
        loadDiscover();
      });
    });

    let yrTimer;
    [yearFromEl, yearToEl].forEach((el) => {
      el?.addEventListener('input', () => {
        syncDecadeUi();
        clearTimeout(yrTimer);
        yrTimer = setTimeout(() => { page = 1; loadDiscover(); }, 350);
      });
    });

    ratingEl?.addEventListener('input', syncRatingUi);
    ratingEl?.addEventListener('change', () => { page = 1; loadDiscover(); });
    discoverSec.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (ratingEl) ratingEl.value = btn.dataset.rate || '0';
        syncRatingUi();
        page = 1;
        loadDiscover();
      });
    });

    discoverSec.querySelectorAll('[data-cat]').forEach((btn) => {
      if (btn.dataset.cat === activeCat) {
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        page = 1;
        resetAllFilters();
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        loadDiscover();
      });
    });

    [langEl, runtimeEl, providerEl, monetizeEl, certEl, genreEl, exclGenreEl, sortEl].forEach((el) => {
      el?.addEventListener('change', () => { page = 1; loadDiscover(); });
    });

    resetBtn?.addEventListener('click', () => {
      resetAllFilters();
      page = 1;
      loadDiscover();
    });

    prevBtn?.addEventListener('click', () => {
      if (page > 1) { page--; loadDiscover(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) { page++; loadDiscover(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });

    syncRatingUi();
    syncDecadeUi();
    if ((urlParams.get('tab') && urlParams.get('tab') !== 'popular') || urlProvider) {
      loadDiscover();
    }
  }

  // 3. TOP RATED LEADERBOARD: /top-rated (Ranked List + Decade Pills + Exclude Genre)
  const trSec = document.querySelector('[data-page="top-rated"]');
  if (trSec) {
    const listEl = document.getElementById('tr-list');
    const minVotesEl = document.getElementById('tr-min-votes');
    const genreEl = document.getElementById('tr-genre');
    const exclGenreEl = document.getElementById('tr-exclude-genre');
    const yearFromEl = document.getElementById('tr-year-from');
    const yearToEl = document.getElementById('tr-year-to');
    const resetBtn = document.getElementById('tr-reset');
    const countEl = document.getElementById('tr-count');
    const chipsEl = document.getElementById('tr-chips');
    const pagerEl = trSec.querySelector('.pagination');
    const prevBtn = document.getElementById('tr-prev');
    const nextBtn = document.getElementById('tr-next');
    const pageInfo = document.getElementById('tr-page-info');
    let type = 'movie';
    let page = 1;
    let totalPages = 500;
    const genreCache = {};

    const syncTrDecades = () => {
      const f = yearFromEl?.value.trim() || '';
      const t = yearToEl?.value.trim() || '';
      const combo = f && t ? `${f}-${t}` : '';
      trSec.querySelectorAll('[data-tr-decade]').forEach((b) => {
        b.classList.toggle('active', b.dataset.trDecade === combo);
      });
    };

    function renderTrChips() {
      if (!chipsEl) return;
      const defVotes = type === 'tv' ? '2000' : '5000';
      const chips = [];
      if (minVotesEl?.value && minVotesEl.value !== defVotes) {
        chips.push(['votes', `Min Votes: ${Number(minVotesEl.value).toLocaleString()}+`]);
      }
      if (genreEl?.value) chips.push(['genre', `Genre: ${genreEl.options[genreEl.selectedIndex]?.text || ''}`]);
      if (exclGenreEl?.value) chips.push(['excl', `Exclude: ${exclGenreEl.options[exclGenreEl.selectedIndex]?.text.replace(/^Without /, '') || ''}`]);
      if (yearFromEl?.value.trim() || yearToEl?.value.trim()) {
        chips.push(['years', `Years: ${yearFromEl?.value.trim() || '...'}–${yearToEl?.value.trim() || '...'}`]);
      }
      chipsEl.innerHTML = chips
        .map(([k, lbl]) => `<button type="button" class="active-chip" data-clear-tr="${k}">${M.esc(lbl)} ×</button>`)
        .join('');
      chipsEl.querySelectorAll('[data-clear-tr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.clearTr;
          if (k === 'votes' && minVotesEl) minVotesEl.value = defVotes;
          if (k === 'genre' && genreEl) genreEl.value = '';
          if (k === 'excl' && exclGenreEl) exclGenreEl.value = '';
          if (k === 'years') {
            if (yearFromEl) yearFromEl.value = '';
            if (yearToEl) yearToEl.value = '';
            syncTrDecades();
          }
          page = 1;
          loadTopRated();
        });
      });
    }

    async function getGenreMap(t) {
      if (genreCache[t]) return genreCache[t];
      try {
        const d = await M.api(`genre/${t}/list`);
        genreCache[t] = new Map((d.genres || []).map((g) => [g.id, g.name]));
      } catch {
        genreCache[t] = new Map();
      }
      return genreCache[t];
    }

    function renderRankRow(item, rank, t, gMap) {
      const title = item.title || item.name || 'Untitled';
      const year = (item.release_date || item.first_air_date || '').slice(0, 4) || 'TBA';
      const score = Number(item.vote_average || 0);
      const pct = Math.min(100, Math.round(score * 10));
      const votes = Number(item.vote_count || 0).toLocaleString();
      const genres = (item.genre_ids || []).slice(0, 3).map((id) => gMap.get(id)).filter(Boolean).join(' · ');
      const topCls = rank <= 3 ? ` rank-top-${rank}` : '';
      return `
        <a href="/${t}/${item.id}" class="rank-row">
          <div class="rank-num${topCls}">#${rank}</div>
          <img src="${M.esc(M.poster(item.poster_path, 'w154'))}" alt="${M.esc(title)}" width="54" height="81" loading="lazy" decoding="async" class="rank-thumb" />
          <div class="rank-info">
            <div class="rank-title">${M.esc(title)}</div>
            <div class="rank-meta">
              <span>${M.esc(year)}</span>
              ${genres ? `<span>· ${M.esc(genres)}</span>` : ''}
            </div>
            ${item.overview ? `<p class="rank-overview">${M.esc(item.overview)}</p>` : ''}
          </div>
          <div class="rank-score-col">
            <div class="rank-score">★ ${score.toFixed(2)}</div>
            <div class="rank-votes">${votes} votes</div>
            <progress class="rank-bar" value="${pct}" max="100"></progress>
          </div>
        </a>`;
    }

    async function loadTopRated() {
      if (!listEl) return;
      renderTrChips();
      listEl.innerHTML = M.skeletonRanks(8);
      try {
        const minVotes = Number(minVotesEl?.value || (type === 'tv' ? 2000 : 5000));
        const params = {
          page,
          sort_by: 'vote_average.desc',
          'vote_count.gte': minVotes,
          with_genres: genreEl?.value || '',
          without_genres: exclGenreEl?.value || '',
        };
        const dateField = type === 'tv' ? 'first_air_date' : 'primary_release_date';
        const yFrom = yearFromEl?.value.trim() || '';
        const yTo = yearToEl?.value.trim() || '';
        if (yFrom && /^\d{4}$/.test(yFrom)) params[`${dateField}.gte`] = `${yFrom}-01-01`;
        if (yTo && /^\d{4}$/.test(yTo)) params[`${dateField}.lte`] = `${yTo}-12-31`;

        const [data, gMap] = await Promise.all([M.api(`discover/${type}`, params), getGenreMap(type)]);
        const items = data.results || [];
        const offset = (page - 1) * 20;
        const totalRes = items.length === 0 ? 0 : Number(data.total_results || items.length);
        if (countEl) {
          countEl.textContent =
            items.length === 0
              ? 'No titles matched — try lowering Min Votes'
              : `Ranked #${offset + 1}–${offset + items.length} of ${totalRes.toLocaleString()} (${minVotes.toLocaleString()}+ votes)`;
        }
        listEl.innerHTML = items.length
          ? items.map((x, idx) => renderRankRow(x, offset + idx + 1, type, gMap)).join('')
          : '<div class="status-box">No titles match these criteria. Try lowering the minimum votes threshold.</div>';
        totalPages = syncPager(pagerEl, prevBtn, nextBtn, pageInfo, page, data.total_pages, items.length);
      } catch {
        listEl.innerHTML = '<div class="status-box"><p>Failed to load top rated titles.</p><button type="button" class="btn btn-secondary btn-sm mt-12" data-retry-reload="1">Retry</button></div>';
        syncPager(pagerEl, prevBtn, nextBtn, pageInfo, 1, 1, 0);
      }
    }

    trSec.querySelectorAll('[data-tr-type]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        type = btn.dataset.trType;
        page = 1;
        trSec.querySelectorAll('[data-tr-type]').forEach((b) => b.classList.toggle('active', b === btn));
        if (minVotesEl) minVotesEl.value = type === 'tv' ? '2000' : '5000';
        const gMap = await getGenreMap(type);
        const opts = [...gMap.entries()].map(([id, name]) => `<option value="${id}">${M.esc(name)}</option>`).join('');
        if (genreEl) genreEl.innerHTML = `<option value="">All Genres</option>${opts}`;
        if (exclGenreEl) {
          exclGenreEl.innerHTML =
            '<option value="">None Excluded</option>' +
            [...gMap.entries()].map(([id, name]) => `<option value="${id}">Without ${M.esc(name)}</option>`).join('');
        }
        loadTopRated();
      });
    });

    trSec.querySelectorAll('[data-tr-decade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.trDecade || '';
        const [f, t] = val ? val.split('-') : ['', ''];
        if (yearFromEl) yearFromEl.value = f;
        if (yearToEl) yearToEl.value = t;
        syncTrDecades();
        page = 1;
        loadTopRated();
      });
    });

    let trYrTimer;
    [yearFromEl, yearToEl].forEach((el) => {
      el?.addEventListener('input', () => {
        syncTrDecades();
        clearTimeout(trYrTimer);
        trYrTimer = setTimeout(() => { page = 1; loadTopRated(); }, 350);
      });
    });

    [minVotesEl, genreEl, exclGenreEl].forEach((el) => {
      el?.addEventListener('change', () => { page = 1; loadTopRated(); });
    });

    resetBtn?.addEventListener('click', () => {
      if (minVotesEl) minVotesEl.value = type === 'tv' ? '2000' : '5000';
      if (genreEl) genreEl.value = '';
      if (exclGenreEl) exclGenreEl.value = '';
      if (yearFromEl) yearFromEl.value = '';
      if (yearToEl) yearToEl.value = '';
      syncTrDecades();
      page = 1;
      loadTopRated();
    });

    prevBtn?.addEventListener('click', () => {
      if (page > 1) { page--; loadTopRated(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) { page++; loadTopRated(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
  }

  // 4. DEDICATED SEARCH PAGE: /search (All, Movies, TV, People, Collections, Studios, Keywords + IMDb ID)
  const searchSec = document.querySelector('[data-page="search"]');
  if (searchSec) {
    const form = document.getElementById('search-page-form');
    const input = document.getElementById('search-page-input');
    const resultsEl = document.getElementById('search-page-results');
    const pager = document.getElementById('search-pagination');
    const prevBtn = document.getElementById('sp-prev');
    const nextBtn = document.getElementById('sp-next');
    const pageInfo = document.getElementById('sp-page-info');

    let scope = 'multi';
    let page = 1;
    let totalPages = 1;

    async function runSearch() {
      const q = input?.value.trim() || '';
      if (q.length < 2) {
        if (resultsEl) resultsEl.innerHTML = '<div class="status-box">Enter at least 2 characters (or an IMDb ID like tt1160419) to search.</div>';
        if (pager) pager.hidden = true;
        return;
      }
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('q', q);
      window.history.replaceState({}, '', nextUrl);

      if (resultsEl) resultsEl.innerHTML = `<div class="media-grid">${M.skeletonCards(10)}</div>`;
      try {
        if (/^tt\d{6,}$/i.test(q)) {
          const found = await M.api(`find/${q.toLowerCase()}`, { external_source: 'imdb_id' });
          const hits = [
            ...(found.movie_results || []).map((x) => ({ ...x, media_type: 'movie' })),
            ...(found.tv_results || []).map((x) => ({ ...x, media_type: 'tv' })),
            ...(found.person_results || []).map((x) => ({ ...x, media_type: 'person' })),
          ];
          if (hits.length) {
            resultsEl.innerHTML = `<div class="media-grid">${hits
              .map((item) =>
                item.media_type === 'person'
                  ? `<a href="/person/${item.id}" class="person-card"><div class="poster-wrap"><img src="${M.esc(M.profile(item.profile_path, 'w300'))}" alt="${M.esc(item.name)}" width="300" height="450" class="poster-img" /><span class="card-type">IMDb Match</span></div><div class="card-body"><h3 class="card-title">${M.esc(item.name)}</h3></div></a>`
                  : M.cardHtml(item, item.media_type, true)
              )
              .join('')}</div>`;
            if (pager) pager.hidden = true;
            return;
          }
        }

        const data = await M.api(`search/${scope}`, { query: q, page });
        const items = data.results || [];
        if (!items.length) {
          resultsEl.innerHTML = `<div class="status-box">No results found for "${M.esc(q)}".</div>`;
          syncPager(pager, prevBtn, nextBtn, pageInfo, page, 1, 0);
          return;
        }

        if (scope === 'keyword') {
          resultsEl.innerHTML = `<div class="genre-grid">${items
            .map(
              (k) => `
              <a href="/keyword/${k.id}" class="genre-card">
                <span class="genre-icon" aria-hidden="true">#</span>
                <div><div class="genre-card-name">${M.esc(k.name)}</div><span class="card-sub">Explore Topic →</span></div>
              </a>`
            )
            .join('')}</div>`;
        } else if (scope === 'company') {
          resultsEl.innerHTML = `<div class="genre-grid">${items
            .map(
              (c) => `
              <a href="/company/${c.id}" class="genre-card">
                ${c.logo_path ? `<img src="https://image.tmdb.org/t/p/w92${M.esc(c.logo_path)}" alt="" width="44" height="44" class="provider-logo-sq" />` : '<span class="genre-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M2 10h20"/></svg></span>'}
                <div><div class="fw-700">${M.esc(c.name)}</div><span class="card-sub">${M.esc(c.origin_country || 'Studio')} →</span></div>
              </a>`
            )
            .join('')}</div>`;
        } else {
          const cards = items
            .map((item) => {
              const type = scope === 'multi' ? item.media_type : scope;
              if (type === 'collection') {
                return `
                  <a href="/collection/${item.id}" class="media-card">
                    <div class="poster-wrap">
                      <img src="${M.esc(M.poster(item.poster_path))}" alt="${M.esc(item.name)}" width="342" height="513" loading="lazy" class="poster-img" />
                      <span class="card-type">Franchise</span>
                    </div>
                    <div class="card-body">
                      <h3 class="card-title">${M.esc(item.name)}</h3>
                      <span class="card-sub">Movie Collection</span>
                    </div>
                  </a>`;
              }
              if (type === 'person') {
                return `
                  <a href="/person/${item.id}" class="person-card">
                    <div class="poster-wrap">
                      <img src="${M.esc(M.profile(item.profile_path, 'w300'))}" alt="${M.esc(item.name)}" width="300" height="450" loading="lazy" class="poster-img" />
                      <span class="card-type">Person</span>
                    </div>
                    <div class="card-body">
                      <h3 class="card-title">${M.esc(item.name)}</h3>
                      <span class="card-sub">${M.esc(item.known_for_department || 'Talent')}</span>
                    </div>
                  </a>`;
              }
              return M.cardHtml(item, type === 'tv' ? 'tv' : 'movie', scope === 'multi');
            })
            .join('');
          resultsEl.innerHTML = `<div class="media-grid">${cards}</div>`;
        }

        totalPages = syncPager(pager, prevBtn, nextBtn, pageInfo, page, data.total_pages, items.length);
      } catch {
        resultsEl.innerHTML = '<div class="status-box">Search failed. Please try again.</div>';
        syncPager(pager, prevBtn, nextBtn, pageInfo, 1, 1, 0);
      }
    }

    searchSec.querySelectorAll('[data-search-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        scope = btn.dataset.searchType;
        page = 1;
        searchSec.querySelectorAll('[data-search-type]').forEach((b) => b.classList.toggle('active', b === btn));
        runSearch();
      });
    });

    form?.addEventListener('submit', (e) => { e.preventDefault(); page = 1; runSearch(); });
    let debounce;
    input?.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => { page = 1; runSearch(); }, 300);
    });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; runSearch(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; runSearch(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });

    const initQ = new URLSearchParams(window.location.search).get('q');
    if (initQ && input) {
      input.value = initQ;
      runSearch();
    }
  }

  // 5. GENRES HUB: /genres
  const genresSec = document.querySelector('[data-page="genres"]');
  if (genresSec) {
    const movieGrid = document.getElementById('genre-grid-movie');
    const tvGrid = document.getElementById('genre-grid-tv');
    const filterInput = document.getElementById('genre-filter-input');

    genresSec.querySelectorAll('[data-genre-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isTv = btn.dataset.genreTab === 'tv';
        genresSec.querySelectorAll('[data-genre-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        if (movieGrid) movieGrid.hidden = isTv;
        if (tvGrid) tvGrid.hidden = !isTv;
      });
    });

    filterInput?.addEventListener('input', () => {
      const q = filterInput.value.trim().toLowerCase();
      genresSec.querySelectorAll('[data-genre-name]').forEach((card) => {
        const name = card.dataset.genreName || '';
        card.hidden = Boolean(q && !name.includes(q));
      });
    });
  }

  // 6. PEOPLE HUB: /people (Fixed pagination on department filter!)
  const pplSec = document.querySelector('[data-page="people"]');
  if (pplSec) {
    const grid = document.getElementById('people-grid');
    const countEl = document.getElementById('people-count');
    const searchEl = document.getElementById('ppl-search');
    const deptEl = document.getElementById('ppl-dept');
    const resetBtn = document.getElementById('ppl-reset');
    const pagerEl = pplSec.querySelector('.pagination');
    const prevBtn = document.getElementById('ppl-prev');
    const nextBtn = document.getElementById('ppl-next');
    const pageInfo = document.getElementById('ppl-page-info');
    let tab = 'trending';
    let page = 1;
    let totalPages = 500;

    async function loadPeople() {
      if (!grid) return;
      grid.innerHTML = M.skeletonCards(10);
      try {
        const q = searchEl?.value.trim() || '';
        const data =
          q.length >= 2
            ? await M.api('search/person', { query: q, page })
            : await M.api(tab === 'popular' ? 'person/popular' : 'trending/person/week', { page });
        let list = data.results || [];
        const hasDept = Boolean(deptEl?.value);
        if (hasDept) list = list.filter((p) => p.known_for_department === deptEl.value);
        if (countEl) countEl.textContent = list.length ? `Showing ${list.length} people (page ${page})` : 'No people matched';
        grid.innerHTML = list.length
          ? list
              .map((p) => {
                const kf = (p.known_for || []).map((x) => x.title || x.name).filter(Boolean).slice(0, 2).join(', ');
                return `
                  <a href="/person/${p.id}" class="person-card">
                    <div class="poster-wrap">
                      <img src="${M.esc(M.profile(p.profile_path, 'w300'))}" alt="${M.esc(p.name)}" width="300" height="450" loading="lazy" class="poster-img" />
                      ${p.known_for_department ? `<span class="card-type">${M.esc(p.known_for_department)}</span>` : ''}
                    </div>
                    <div class="card-body">
                      <h3 class="card-title">${M.esc(p.name)}</h3>
                      <span class="card-sub">${M.esc(kf || p.known_for_department || 'Talent')}</span>
                    </div>
                  </a>`;
              })
              .join('')
          : '<div class="status-box">No people matched your filter.</div>';
        totalPages = syncPager(pagerEl, prevBtn, nextBtn, pageInfo, page, data.total_pages, list.length, hasDept);
      } catch {
        grid.innerHTML = '<div class="status-box"><p>Failed to load people.</p><button type="button" class="btn btn-secondary btn-sm mt-12" data-retry-reload="1">Retry</button></div>';
        syncPager(pagerEl, prevBtn, nextBtn, pageInfo, 1, 1, 0);
      }
    }

    pplSec.querySelectorAll('[data-people-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tab = btn.dataset.peopleTab;
        page = 1;
        pplSec.querySelectorAll('[data-people-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        loadPeople();
      });
    });

    let pplTimer;
    searchEl?.addEventListener('input', () => {
      clearTimeout(pplTimer);
      pplTimer = setTimeout(() => { page = 1; loadPeople(); }, 280);
    });
    deptEl?.addEventListener('change', () => { page = 1; loadPeople(); });
    resetBtn?.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      if (deptEl) deptEl.value = '';
      page = 1;
      loadPeople();
    });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; loadPeople(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; loadPeople(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }

  // 7. PROVIDERS DIRECTORY & TMDB LIVE METADATA: /providers (Region Switcher + Certifications!)
  const provSec = document.querySelector('[data-page="providers"]');
  if (provSec) {
    const mGrid = document.getElementById('prov-grid-movie');
    const tGrid = document.getElementById('prov-grid-tv');
    const regionSel = document.getElementById('prov-region-select');
    const titleEl = document.getElementById('prov-page-title');
    const metaBox = document.getElementById('tmdb-meta-box');
    let provTab = 'movie';

    async function loadProvidersForRegion(region) {
      const label = regionSel?.options[regionSel.selectedIndex]?.text || region;
      if (titleEl) titleEl.textContent = `Streaming Platforms (${label})`;
      const targetGrid = provTab === 'tv' ? tGrid : mGrid;
      if (!targetGrid) return;
      targetGrid.innerHTML = '<div class="status-box">Loading platforms...</div>';
      try {
        const d = await M.api(`watch/providers/${provTab}`, { watch_region: region });
        const list = (d.results || [])
          .slice()
          .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
          .slice(0, 36);
        const dest = provTab === 'tv' ? '/tv' : '/movies';
        targetGrid.innerHTML = list.length
          ? list
              .map(
                (p) => `
              <a href="${dest}?provider=${p.provider_id}&region=${encodeURIComponent(region)}" class="genre-card">
                ${p.logo_path ? `<img src="https://image.tmdb.org/t/p/w92${M.esc(p.logo_path)}" alt="" width="44" height="44" loading="lazy" class="provider-logo-sq" />` : ''}
                <div>
                  <div class="fw-700">${M.esc(p.provider_name)}</div>
                  <span class="card-sub">Browse in ${M.esc(region)} →</span>
                </div>
              </a>`
              )
              .join('')
          : `<div class="status-box">No providers listed for region ${M.esc(region)}.</div>`;
      } catch {
        targetGrid.innerHTML = '<div class="status-box"><p>Failed to load streaming providers.</p><button type="button" class="btn btn-secondary btn-sm mt-12" data-retry-reload="1">Retry</button></div>';
      }
    }

    // Populate additional available watch provider regions from TMDB API
    M.api('watch/providers/regions')
      .then((d) => {
        if (!regionSel || !Array.isArray(d?.results)) return;
        const existing = new Set([...regionSel.options].map((o) => o.value));
        d.results
          .slice()
          .sort((a, b) => (a.english_name || '').localeCompare(b.english_name || ''))
          .forEach((r) => {
            if (!existing.has(r.iso_3166_1)) {
              const opt = document.createElement('option');
              opt.value = r.iso_3166_1;
              opt.textContent = `${r.english_name} (${r.iso_3166_1})`;
              regionSel.appendChild(opt);
            }
          });
      })
      .catch(() => {});

    regionSel?.addEventListener('change', () => loadProvidersForRegion(regionSel.value));

    provSec.querySelectorAll('[data-prov-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        provTab = btn.dataset.provTab;
        provSec.querySelectorAll('[data-prov-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        if (mGrid) mGrid.hidden = provTab === 'tv';
        if (tGrid) tGrid.hidden = provTab !== 'tv';
        if (regionSel && regionSel.value !== 'ID') loadProvidersForRegion(regionSel.value);
      });
    });

    async function loadMeta(tab) {
      if (!metaBox) return;
      metaBox.innerHTML = '<div class="muted">Loading live TMDB metadata...</div>';
      try {
        if (tab === 'changes') {
          const [mc, tc] = await Promise.all([M.api('movie/changes', { page: 1 }), M.api('tv/changes', { page: 1 })]);
          const mIds = (mc.results || []).filter((x) => !x.adult).slice(0, 20);
          const tIds = (tc.results || []).filter((x) => !x.adult).slice(0, 20);
          metaBox.innerHTML = `
            <div class="stat-label mb-16">Recently Updated Movies (24h · ${(mc.total_results || 0).toLocaleString()} total)</div>
            <div class="chip-list mb-16">${mIds.map((x) => `<a href="/movie/${x.id}" class="chip">Movie #${x.id}</a>`).join('')}</div>
            <div class="stat-label mb-16">Recently Updated TV Shows (24h · ${(tc.total_results || 0).toLocaleString()} total)</div>
            <div class="chip-list">${tIds.map((x) => `<a href="/tv/${x.id}" class="chip">TV #${x.id}</a>`).join('')}</div>`;
        } else if (tab === 'certs') {
          const [mc, tc] = await Promise.all([M.api('certification/movie/list'), M.api('certification/tv/list')]);
          const renderCountry = (label, arr) =>
            arr?.length
              ? `<div class="crew-dept-box"><div class="stat-label mb-16">${M.esc(label)}</div>${arr
                  .map((c) => `<div class="crew-line"><strong>${M.esc(c.certification)}</strong> — <span class="muted">${M.esc(c.meaning || 'Official rating')}</span></div>`)
                  .join('')}</div>`
              : '';
          metaBox.innerHTML = `<div class="crew-dept-grid">
            ${renderCountry('Indonesia Movies (LSF)', mc.certifications?.ID)}
            ${renderCountry('United States Movies (MPAA)', mc.certifications?.US)}
            ${renderCountry('Indonesia TV', tc.certifications?.ID)}
            ${renderCountry('United States TV', tc.certifications?.US)}
          </div>`;
        } else if (tab === 'countries') {
          const list = await M.api('configuration/countries');
          metaBox.innerHTML = `<div class="chip-list">${(list || []).slice(0, 80).map((c) => `<span class="chip">${M.esc(c.iso_3166_1)} · ${M.esc(c.english_name)}</span>`).join('')}</div>`;
        } else if (tab === 'languages') {
          const list = await M.api('configuration/languages');
          metaBox.innerHTML = `<div class="chip-list">${(list || []).slice(0, 80).map((l) => `<span class="chip">${M.esc(l.iso_639_1)} · ${M.esc(l.english_name)}</span>`).join('')}</div>`;
        } else if (tab === 'locales') {
          const list = await M.api('configuration/primary_translations');
          metaBox.innerHTML = `<div class="stat-label mb-16">TMDB Supported Primary Locales (${(list || []).length})</div><div class="chip-list">${(list || []).slice(0, 90).map((loc) => `<span class="chip">${M.esc(loc)}</span>`).join('')}</div>`;
        } else if (tab === 'timezones') {
          const list = await M.api('configuration/timezones');
          metaBox.innerHTML = `<div class="crew-dept-grid">${(list || [])
            .slice(0, 36)
            .map(
              (tz) => `
            <div class="crew-dept-box">
              <div class="stat-label mb-16">${M.esc(tz.iso_3166_1)}</div>
              <div class="card-sub">${M.esc((tz.zones || []).slice(0, 4).join(', '))}</div>
            </div>`
            )
            .join('')}</div>`;
        } else if (tab === 'jobs') {
          const list = await M.api('configuration/jobs');
          metaBox.innerHTML = `<div class="crew-dept-grid">${(list || [])
            .map(
              (d) => `
            <div class="crew-dept-box">
              <div class="stat-label mb-16">${M.esc(d.department)} (${(d.jobs || []).length})</div>
              <div class="card-sub">${M.esc((d.jobs || []).slice(0, 8).join(', '))}</div>
            </div>`
            )
            .join('')}</div>`;
        }
      } catch {
        metaBox.innerHTML = '<div class="muted">Could not load metadata right now.</div>';
      }
    }

    provSec.querySelectorAll('[data-meta-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        provSec.querySelectorAll('[data-meta-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        loadMeta(btn.dataset.metaTab);
      });
    });
    loadMeta('changes');
  }
})();
